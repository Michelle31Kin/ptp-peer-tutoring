import { Router } from 'express';
import Booking from '../models/Booking.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { round2 } from '../config/payouts.js';

const router = Router();
router.use(requireAuth);

// Can start the session this many minutes before the booked time (15).
// For testing only, SESSION_EARLY_START_MIN in .env can raise it. Remove it before going live.
const EARLY_START_MIN = Number(process.env.SESSION_EARLY_START_MIN) || 15;

async function findMine(req, res) {
  const booking = await Booking.findById(req.params.id)
    .populate('learner', 'name photo')
    .populate('tutor', 'name photo');
  if (!booking) {
    res.status(404).json({ message: 'Session not found.' });
    return null;
  }
  const me = String(req.user._id);
  const allowed = req.user.role === 'admin' || [String(booking.learner._id), String(booking.tutor._id)].includes(me);
  if (!allowed) {
    res.status(403).json({ message: 'This is not your session.' });
    return null;
  }
  return booking;
}

const view = (b) => ({
  ...b.toObject(),
  meetingLink: `https://meet.jit.si/PTPLearn-${b._id}`,
  mode: b.mode || 'online',
  meetPlace: b.meetPlace,
  ratePerMinute: round2(b.amount / b.sessionMinutes),
});

// GET /api/sessions/:id  - the session room
router.get('/:id', async (req, res) => {
  const b = await findMine(req, res);
  if (b) res.json({ session: view(b) });
});

// POST /api/sessions/:id/start  - learner or tutor starts the timer
router.post('/:id/start', async (req, res) => {
  const b = await findMine(req, res);
  if (!b) return;
  if (b.status !== 'confirmed') return res.status(400).json({ message: 'Only confirmed sessions can be started.' });
  if (b.startedAt) return res.json({ session: view(b) }); // already running
  const opens = new Date(b.scheduledAt.getTime() - EARLY_START_MIN * 60 * 1000);
  if (new Date() < opens) {
    return res.status(400).json({ message: `You can start ${EARLY_START_MIN} minutes before the session time.` });
  }
  b.startedAt = new Date();
  await b.save();
  res.json({ session: view(b) });
});

// POST /api/sessions/:id/end  - stops the timer and works out the cost
router.post('/:id/end', async (req, res) => {
  const b = await findMine(req, res);
  if (!b) return;
  if (!b.startedAt) return res.status(400).json({ message: 'This session has not started.' });
  if (b.endedAt) return res.json({ session: view(b) }); // already ended

  b.endedAt = new Date();
  const minutes = Math.max(1, Math.ceil((b.endedAt - b.startedAt) / 60000));
  b.minutesUsed = Math.min(minutes, b.sessionMinutes); // never charge more than booked
  b.chargedAmount = round2((b.amount * b.minutesUsed) / b.sessionMinutes);
  b.creditReturned = round2(b.amount - b.chargedAmount);
  b.status = 'completed';
  await b.save();
  if (b.creditReturned > 0) await User.findByIdAndUpdate(b.learner._id, { $inc: { credit: b.creditReturned } });
  res.json({ session: view(b) });
});

export default router;
