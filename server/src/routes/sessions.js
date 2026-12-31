import { Router } from 'express';
import Booking from '../models/Booking.js';
import { requireAuth } from '../middleware/auth.js';
import { round2 } from '../config/payouts.js';
import { freshSessions, endOf, ANSWER_MIN } from '../config/sessions.js';

const router = Router();
router.use(requireAuth, freshSessions);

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
  // Starts and ends by itself at the booked time.
  startsAt: b.scheduledAt,
  endsAt: endOf(b),
  answerMinutes: ANSWER_MIN,
  now: new Date(),
});

const live = (b, now = new Date()) => b.status === 'confirmed' && now >= b.scheduledAt && now < new Date(endOf(b).getTime() + ANSWER_MIN * 60000);

// GET /api/sessions/:id  - the session room (sessions start and end by themselves; see config/sessions.js)
router.get('/:id', async (req, res) => {
  const b = await findMine(req, res);
  if (b) res.json({ session: view(b) });
});

// POST /api/sessions/:id/end  - learner or tutor ends the session now (early, or instead of extra time)
router.post('/:id/end', async (req, res) => {
  const b = await findMine(req, res);
  if (!b) return;
  if (!live(b)) return res.status(400).json({ message: 'This session is not running.' });
  const now = new Date();
  b.status = 'completed';
  b.startedAt = b.startedAt || b.scheduledAt;
  b.endedAt = now < endOf(b) ? now : endOf(b);
  b.minutesUsed = Math.max(1, Math.round((b.endedAt - b.scheduledAt) / 60000));
  b.chargedAmount = b.chargedAmount ?? b.amount; // the price agreed when booking
  await b.save();
  res.json({ session: view(b) });
});

// POST /api/sessions/:id/extend { minutes: 15 | 30 }  - learner adds extra time when the time runs out
router.post('/:id/extend', async (req, res) => {
  const b = await findMine(req, res);
  if (!b) return;
  if (String(b.learner._id) !== String(req.user._id)) return res.status(403).json({ message: 'Only the learner can add extra time.' });
  const minutes = Number(req.body.minutes);
  if (![15, 30].includes(minutes)) return res.status(400).json({ message: 'Choose 15 or 30 extra minutes.' });
  const now = new Date(), end = endOf(b);
  if (!live(b) || now < new Date(end.getTime() - 2 * 60000)) {
    return res.status(400).json({ message: 'You can add extra time when the session time is up.' });
  }
  if ((b.extendedMinutes || 0) + minutes > 120) return res.status(400).json({ message: 'A session can have at most 2 hours of extra time.' });

  const price = round2((b.amount / b.sessionMinutes) * minutes); // same rate per minute as the session
  const startsAt = now > end ? now : end; // waiting time while deciding isn't charged
  const extra = await Booking.create({
    learner: b.learner._id, tutor: b.tutor._id, tutorProfile: b.tutorProfile, course: b.course,
    scheduledAt: startsAt, sessionMinutes: minutes, amount: price, amountDue: price, creditUsed: 0,
    mode: b.mode, meetPlace: b.meetPlace, isExtra: true, parent: b._id,
    note: `Extra time: ${minutes} min`, status: 'pending_payment',
  });
  // Push the main session's end so the timer keeps going.
  b.alertedTimeUpAt = undefined; // alert again when the extra time runs out
  b.extendedMinutes = (b.extendedMinutes || 0) + minutes + Math.max(0, Math.round((startsAt - end) / 60000));
  await b.save();
  res.status(201).json({ session: view(b), extra: { _id: extra._id, minutes, price } });
});

export default router;
