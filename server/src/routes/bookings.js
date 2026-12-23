import { Router } from 'express';
import Booking from '../models/Booking.js';
import TutorProfile from '../models/TutorProfile.js';
import User from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { round2 } from '../config/payouts.js';

const router = Router();
router.use(requireAuth); // every booking route needs a login

const due = (b) => b.amountDue ?? b.amount;

// POST /api/bookings  - learner books a session (PTP credit is used first)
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

  const learner = await User.findById(req.user._id);
  const price = profile.sessionPrice;
  const creditUsed = round2(Math.min(learner.credit || 0, price));
  const amountDue = round2(price - creditUsed);

  const booking = await Booking.create({
    learner: learner._id,
    tutor: profile.user,
    tutorProfile: profile._id,
    course: code,
    scheduledAt: when,
    sessionMinutes: profile.sessionMinutes,
    amount: price,
    creditUsed,
    amountDue,
    note,
    status: amountDue === 0 ? 'confirmed' : 'pending_payment', // fully covered by credit
  });
  if (creditUsed > 0) {
    learner.credit = round2((learner.credit || 0) - creditUsed);
    await learner.save();
  }
  res.status(201).json({ booking, credit: learner.credit });
});

// GET /api/bookings/mine  - my bookings (as learner or as tutor)
router.get('/mine', async (req, res) => {
  const field = req.user.role === 'tutor' ? 'tutor' : 'learner';
  const bookings = await Booking.find({ [field]: req.user._id })
    .populate('learner', 'name phone photo')
    .populate('tutor', 'name phone photo')
    .sort({ scheduledAt: -1 });
  res.json({ bookings });
});

// GET /api/bookings/:id/pay-info  - what the learner needs to pay PTP
router.get('/:id/pay-info', requireRole('learner'), async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, learner: req.user._id }).populate('tutor', 'name');
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });

  res.json({
    amount: due(booking),
    price: booking.amount,
    creditUsed: booking.creditUsed || 0,
    payTo: process.env.PTP_MOMO_NAME || 'Peer to Peer Learn',
    momoNumber: process.env.PTP_MOMO_NUMBER,
    network: process.env.PTP_MOMO_NETWORK || 'MTN MoMo',
    reference: 'PTP-' + String(booking._id).slice(-6).toUpperCase(),
    tutorName: booking.tutor.name,
    status: booking.status,
  });
});

// PATCH /api/bookings/:id/pay  - learner enters the MoMo transaction ID after sending money
router.patch('/:id/pay', requireRole('learner'), async (req, res) => {
  const { transactionId, senderNumber } = req.body;
  const txn = String(transactionId || '').replace(/\s+/g, '');
  if (!/^\d{10,12}$/.test(txn)) {
    return res.status(400).json({ message: 'Enter the 10 to 12 digit transaction ID from your MoMo SMS.' });
  }

  const booking = await Booking.findOne({ _id: req.params.id, learner: req.user._id });
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });
  if (booking.status !== 'pending_payment') {
    return res.status(400).json({ message: 'This booking is not waiting for payment.' });
  }

  const used = await Booking.findOne({ 'momo.transactionId': txn });
  if (used) return res.status(409).json({ message: 'That transaction ID has already been used.' });

  booking.momo = { transactionId: txn, senderNumber, submittedAt: new Date() };
  booking.status = 'awaiting_confirmation';
  await booking.save();
  res.json({ booking });
});

// PATCH /api/bookings/:id/cancel  - learner or tutor cancels before the session
router.patch('/:id/cancel', async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });

  const mine = [String(booking.learner), String(booking.tutor)].includes(String(req.user._id));
  if (!mine) return res.status(403).json({ message: 'Not your booking.' });
  if (['completed', 'cancelled'].includes(booking.status) || booking.startedAt) {
    return res.status(400).json({ message: 'This booking can no longer be cancelled.' });
  }

  // Give back credit that was used, plus any confirmed MoMo payment, as PTP credit.
  const refund = round2((booking.creditUsed || 0) + (booking.status === 'confirmed' ? due(booking) : 0));
  booking.status = 'cancelled';
  await booking.save();
  if (refund > 0) await User.findByIdAndUpdate(booking.learner, { $inc: { credit: refund } });
  res.json({ booking, refundedAsCredit: refund });
});

// PATCH /api/bookings/:id/complete  - tutor marks a confirmed session as done (no timer: full price)
router.patch('/:id/complete', requireRole('tutor'), async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, tutor: req.user._id });
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });
  if (booking.status !== 'confirmed') {
    return res.status(400).json({ message: 'Only confirmed sessions can be completed.' });
  }

  booking.status = 'completed';
  booking.chargedAmount = booking.chargedAmount ?? booking.amount;
  await booking.save();
  res.json({ booking });
});

export default router;
