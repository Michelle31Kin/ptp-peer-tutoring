import { Router } from 'express';
import Booking from '../models/Booking.js';
import TutorProfile from '../models/TutorProfile.js';
import User from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { round2 } from '../config/payouts.js';
import { freshSessions } from '../config/sessions.js';

const router = Router();
router.use(requireAuth); // every booking route needs a login

const due = (b) => b.amountDue ?? b.amount;
export const CANCEL_LIMIT = 3; // cancellations allowed per person...
export const CANCEL_DAYS = 30; // ...in this many days
export const REFUND_HOURS = 24; // learners get money back only if they cancel within this long of booking

// POST /api/bookings  - learner books a session (PTP credit is used first)
router.post('/', requireRole('learner'), async (req, res) => {
  const { tutorProfileId, course, scheduledAt, note } = req.body;

  const profile = await TutorProfile.findOne({ _id: tutorProfileId, verified: true });
  if (!profile) return res.status(404).json({ message: 'Tutor not found.' });

  const code = String(course || '').toUpperCase().replace(/\s+/g, '');
  if (!profile.courses.some((c) => c.code === code)) {
    return res.status(400).json({ message: 'This tutor does not teach that course.' });
  }

  const offered = profile.meetModes?.length ? profile.meetModes : ['online'];
  const mode = req.body.mode || offered[0];
  if (!offered.includes(mode)) {
    return res.status(400).json({ message: mode === 'campus' ? 'This tutor only meets online.' : 'This tutor only meets on campus.' });
  }

  const when = new Date(scheduledAt);
  if (isNaN(when) || when < new Date()) {
    return res.status(400).json({ message: 'Choose a date and time in the future.' });
  }

  // That tutor is already booked at that time (stops double clicks making two bookings too).
  const clash = await Booking.findOne({
    tutor: profile.user,
    scheduledAt: when,
    status: { $in: ['pending_payment', 'awaiting_confirmation', 'confirmed'] },
  });
  if (clash) return res.status(409).json({ message: 'That time is already booked. Choose another time.' });

  const price = profile.sessionPrice;
  // Take the credit in one step, so two bookings at once can't both spend the same credit.
  const before = await User.findById(req.user._id).select('credit');
  let creditUsed = round2(Math.min(before?.credit || 0, price));
  let learner = before;
  if (creditUsed > 0) {
    learner = await User.findOneAndUpdate(
      { _id: req.user._id, credit: { $gte: creditUsed } },
      { $inc: { credit: -creditUsed } },
      { new: true }
    ).select('credit');
    if (!learner) { creditUsed = 0; learner = before; } // credit was spent elsewhere a moment ago
  }
  const amountDue = round2(price - creditUsed);

  let booking;
  try {
    booking = await Booking.create({
      learner: req.user._id,
      tutor: profile.user,
      tutorProfile: profile._id,
      course: code,
      scheduledAt: when,
      sessionMinutes: profile.sessionMinutes,
      mode,
      meetPlace: mode === 'campus' ? profile.campusSpot : undefined,
      amount: price,
      creditUsed,
      amountDue,
      note,
      status: amountDue === 0 ? 'confirmed' : 'pending_payment', // fully covered by credit
    });
  } catch (err) {
    if (creditUsed > 0) await User.findByIdAndUpdate(req.user._id, { $inc: { credit: creditUsed } }); // give it back
    throw err;
  }
  res.status(201).json({ booking, credit: learner.credit });
});

// GET /api/bookings/mine  - my bookings (as learner or as tutor)
router.get('/mine', freshSessions, async (req, res) => {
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
  if (booking.isExtra || ['completed', 'cancelled'].includes(booking.status) || booking.startedAt || new Date(booking.scheduledAt) <= new Date()) {
    return res.status(400).json({ message: 'This booking can no longer be cancelled.' });
  }

  // Limit: 3 cancellations in 30 days, for learners and tutors alike.
  const since = new Date(Date.now() - CANCEL_DAYS * 24 * 60 * 60 * 1000);
  const recent = await Booking.find({ cancelledBy: req.user._id, cancelledAt: { $gte: since } }).sort({ cancelledAt: 1 }).select('cancelledAt').limit(CANCEL_LIMIT);
  if (recent.length >= CANCEL_LIMIT) {
    const free = new Date(recent[0].cancelledAt.getTime() + CANCEL_DAYS * 24 * 60 * 60 * 1000);
    return res.status(429).json({ message: `You can only cancel ${CANCEL_LIMIT} sessions in ${CANCEL_DAYS} days. You can cancel again from ${free.toDateString()}.` });
  }

  // Money back as PTP credit (credit used + any confirmed MoMo payment) when:
  //  - the tutor cancels (not the learner's fault), or
  //  - the learner cancels within 24 hours of making the booking.
  // After that, a learner who cancels gets nothing back.
  const byTutor = String(booking.tutor) === String(req.user._id);
  const early = Date.now() - new Date(booking.createdAt) <= REFUND_HOURS * 60 * 60 * 1000;
  const paid = round2((booking.creditUsed || 0) + (booking.status === 'confirmed' ? due(booking) : 0));
  const refund = byTutor || early ? paid : 0;
  booking.status = 'cancelled';
  booking.cancelledBy = req.user._id;
  booking.cancelledAt = new Date();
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
