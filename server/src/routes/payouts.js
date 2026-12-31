import { Router } from 'express';
import Booking from '../models/Booking.js';
import Payout from '../models/Payout.js';
import TutorProfile from '../models/TutorProfile.js';
import Message from '../models/Message.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { payoutFor, sessionValue, RULES } from '../config/payouts.js';
import { freshSessions } from '../config/sessions.js';

const router = Router();
router.use(requireAuth);

const unpaid = (filter = {}) => Booking.find({ status: 'completed', payout: null, ...filter });

// GET /api/payouts/mine  - tutor: what PTP owes me and what I've been paid
router.get('/mine', requireRole('tutor'), freshSessions, async (req, res) => {
  const [profile, bookings, history] = await Promise.all([
    TutorProfile.findOne({ user: req.user._id }),
    unpaid({ tutor: req.user._id }).populate('learner', 'name').sort({ scheduledAt: -1 }),
    Payout.find({ tutor: req.user._id }).sort({ createdAt: -1 }),
  ]);
  const owed = payoutFor(bookings, profile?.ratingAvg, profile?.ratingCount);
  res.json({
    rules: RULES,
    owed,
    unpaidSessions: bookings.map((b) => ({ _id: b._id, course: b.course, learner: b.learner, scheduledAt: b.scheduledAt, minutesUsed: b.minutesUsed, sessionMinutes: b.sessionMinutes, value: sessionValue(b) })),
    history,
    paidTotal: history.reduce((s, p) => s + (p.total || 0), 0),
  });
});

// GET /api/payouts/latest  - tutor: newest payout only (for the "you've been paid" alert)
router.get('/latest', requireRole('tutor'), async (req, res) => {
  const payout = await Payout.findOne({ tutor: req.user._id }).sort({ createdAt: -1 }).select('total sessions createdAt');
  res.json({ payout });
});

// GET /api/payouts/summary  - admin: what PTP owes each tutor right now
router.get('/summary', requireRole('admin'), freshSessions, async (req, res) => {
  const bookings = await unpaid().populate('tutor', 'name phone photo');
  const groups = new Map();
  for (const b of bookings) {
    const k = String(b.tutor._id);
    if (!groups.has(k)) groups.set(k, { tutor: b.tutor, bookings: [] });
    groups.get(k).bookings.push(b);
  }
  const profiles = await TutorProfile.find({ user: { $in: [...groups.keys()] } });
  const rows = [...groups.values()].map((g) => {
    const p = profiles.find((x) => String(x.user) === String(g.tutor._id));
    return { tutor: g.tutor, momoNetwork: p?.momoNetwork, ratingAvg: p?.ratingAvg || 0, ratingCount: p?.ratingCount || 0, ...payoutFor(g.bookings, p?.ratingAvg, p?.ratingCount) };
  }).sort((a, b) => b.total - a.total);
  res.json({ rules: RULES, rows });
});

// POST /api/payouts  - admin: record that PTP sent a tutor their money
router.post('/', requireRole('admin'), async (req, res) => {
  const { tutorId, transactionId } = req.body;
  const bookings = await unpaid({ tutor: tutorId });
  if (!bookings.length) return res.status(400).json({ message: 'Nothing to pay this tutor right now.' });
  const profile = await TutorProfile.findOne({ user: tutorId }).populate('user', 'phone');
  const calc = payoutFor(bookings, profile?.ratingAvg, profile?.ratingCount);
  const payout = await Payout.create({
    tutor: tutorId,
    bookings: bookings.map((b) => b._id),
    ...calc,
    ratingAvg: profile?.ratingAvg || 0,
    momoNumber: profile?.user?.phone,
    momoNetwork: profile?.momoNetwork,
    transactionId: String(transactionId || '').trim() || undefined,
    paidBy: req.user._id,
  });
  await Booking.updateMany({ _id: { $in: payout.bookings } }, { payout: payout._id });
  // Tell the tutor in Messages too, so they have a record of it.
  await Message.create({
    from: req.user._id,
    to: tutorId,
    text: `PTP has paid you GHS ${payout.total.toFixed(2)} on ${payout.momoNetwork || 'MoMo'} for ${payout.sessions} session${payout.sessions === 1 ? '' : 's'}.${payout.transactionId ? ` Transaction ID: ${payout.transactionId}.` : ''}`,
  });
  res.status(201).json({ payout });
});

// GET /api/payouts/history  - admin: every payout made
router.get('/history', requireRole('admin'), async (req, res) => {
  const payouts = await Payout.find().populate('tutor', 'name').sort({ createdAt: -1 }).limit(200);
  res.json({ payouts });
});

export default router;
