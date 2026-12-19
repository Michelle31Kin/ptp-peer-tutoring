import { Router } from 'express';
import Booking from '../models/booking.js';
import TutorProfile from '../models/TutorProfile.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth); // every booking route needs a login

// POST /api/bookings  - learner books a session
router.post('/', requireRole('learner'), async (req, res) => {
  const { tutorProfileId, course, scheduledAt, note } = req.body;

  const profile = await TutorProfile.findOne({ _id: tutorProfileId, verified: true });
  if (!profile) return res.status(404).json({ message: 'Tutor not found.' });

  const code = String(course || '').toUpperCase().replace(/\s+/g, '');
  if (!profile.courses.some((c) => c.code === code)) {
    return res.status(400).json({ message: 'This tutor does not teach that course.' });
  }

  const when = new Date(scheduledAt);
  if (isNaN(when) || when < new Date()) {
    return res.status(400).json({ message: 'Choose a date and time in the future.' });
  }

  const booking = await Booking.create({
    learner: req.user._id,
    tutor: profile.user,
    tutorProfile: profile._id,
    course: code,
    scheduledAt: when,
    sessionMinutes: profile.sessionMinutes,
    amount: profile.sessionPrice,
    note,
  });
  res.status(201).json({ booking });
});

// GET /api/bookings/mine  - my bookings (as learner or as tutor)
router.get('/mine', async (req, res) => {
  const field = req.user.role === 'tutor' ? 'tutor' : 'learner';
  const bookings = await Booking.find({ [field]: req.user._id })
    .populate('learner', 'name phone')
    .populate('tutor', 'name phone')
    .sort({ scheduledAt: -1 });
  res.json({ bookings });
});

// PATCH /api/bookings/:id/cancel  - learner or tutor cancels before the session
router.patch('/:id/cancel', async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });

  const mine = [String(booking.learner), String(booking.tutor)].includes(String(req.user._id));
  if (!mine) return res.status(403).json({ message: 'Not your booking.' });
  if (['completed', 'cancelled'].includes(booking.status)) {
    return res.status(400).json({ message: 'This booking can no longer be cancelled.' });
  }

  booking.status = 'cancelled';
  await booking.save();
  res.json({ booking });
});

// PATCH /api/bookings/:id/complete  - tutor marks a confirmed session as done
router.patch('/:id/complete', requireRole('tutor'), async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, tutor: req.user._id });
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });
  if (booking.status !== 'confirmed') {
    return res.status(400).json({ message: 'Only confirmed sessions can be completed.' });
  }

  booking.status = 'completed';
  await booking.save();
  res.json({ booking });
});

// GET /api/bookings/:id/pay-info  - what the learner needs to pay the tutor
router.get('/:id/pay-info', requireRole('learner'), async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, learner: req.user._id })
    .populate('tutor', 'name phone')
    .populate('tutorProfile', 'momoNetwork');
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });

  res.json({
    amount: booking.amount,
    tutorName: booking.tutor.name,
    momoNumber: booking.tutor.phone,
    network: booking.tutorProfile.momoNetwork,
    reference: 'PTP-' + String(booking._id).slice(-6).toUpperCase(),
    status: booking.status,
  });
});

// PATCH /api/bookings/:id/pay  - learner enters the MoMo transaction ID after sending money
router.patch('/:id/pay', requireRole('learner'), async (req, res) => {
  const { transactionId, senderNumber } = req.body;
  const txn = String(transactionId || '').replace(/\s+/g, '');
  if (!/^\d{10,12}$/.test(txn)) {
    return res.status(400).json({ message: 'Enter the 10–12 digit transaction ID from your MoMo SMS.' });
  }

  const booking = await Booking.findOne({ _id: req.params.id, learner: req.user._id });
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });
  if (booking.status !== 'pending_payment') {
    return res.status(400).json({ message: 'This booking is not waiting for payment.' });
  }

  // the same transaction ID can't be used for two bookings
  const used = await Booking.findOne({ 'momo.transactionId': txn });
  if (used) return res.status(409).json({ message: 'That transaction ID has already been used.' });

  booking.momo = { transactionId: txn, senderNumber, submittedAt: new Date() };
  booking.status = 'awaiting_confirmation';
  await booking.save();
  res.json({ booking });
});

// PATCH /api/bookings/:id/confirm-payment  - tutor confirms the money arrived
router.patch('/:id/confirm-payment', requireRole('tutor'), async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, tutor: req.user._id });
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });
  if (booking.status !== 'awaiting_confirmation') {
    return res.status(400).json({ message: 'There is no payment to confirm on this booking.' });
  }

  booking.status = 'confirmed';
  booking.momo.confirmedAt = new Date();
  await booking.save();
  res.json({ booking });
});

// PATCH /api/bookings/:id/reject-payment  - tutor says the money did not arrive
router.patch('/:id/reject-payment', requireRole('tutor'), async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, tutor: req.user._id });
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });
  if (booking.status !== 'awaiting_confirmation') {
    return res.status(400).json({ message: 'There is no payment to reject on this booking.' });
  }

  booking.status = 'pending_payment';
  booking.momo = undefined;
  await booking.save();
  res.json({ booking });
});
export default router;