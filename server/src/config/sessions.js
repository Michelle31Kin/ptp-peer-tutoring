import Booking from '../models/Booking.js';
import { notify } from './push.js';

// Sessions run by the clock: a confirmed session starts at its booked time and ends after its booked
// length (plus any extra time). Either person can end it early. When the time runs out, the learner
// has ANSWER_MIN minutes to choose extra time; if nobody does, the session ends by itself.
export const ANSWER_MIN = 5;
export const endOf = (b) => new Date(new Date(b.scheduledAt).getTime() + (b.sessionMinutes + (b.extendedMinutes || 0)) * 60000);
//
// For testing only: SESSION_TEST_AUTOCOMPLETE=1 in .env marks every confirmed session as finished
// straight away, so you can try reviews and payouts. Remove it before going live.
export async function completeFinishedSessions() {
  const now = new Date();
  const filter = process.env.SESSION_TEST_AUTOCOMPLETE === '1'
    ? { status: 'confirmed' }
    : { status: 'confirmed', $expr: { $lte: [{ $add: ['$scheduledAt', { $multiply: [{ $add: ['$sessionMinutes', { $ifNull: ['$extendedMinutes', 0] }, ANSWER_MIN] }, 60000] }] }, now] } };
  const due = await Booking.find(filter).select('scheduledAt sessionMinutes extendedMinutes amount startedAt endedAt minutesUsed chargedAmount').lean();
  if (!due.length) return;
  await Booking.bulkWrite(due.map((b) => ({
    updateOne: {
      filter: { _id: b._id, status: 'confirmed' },
      update: { $set: {
        status: 'completed',
        startedAt: b.startedAt || b.scheduledAt,
        endedAt: b.endedAt || endOf(b),
        minutesUsed: b.minutesUsed ?? b.sessionMinutes,
        chargedAmount: b.chargedAmount ?? b.amount, // the full price agreed when booking
      } },
    },
  })));
}

// Phone alerts: 10 minutes before a session starts, and when its time is up.
const first = (u) => (u?.name || '').split(' ')[0];
export async function sendSessionAlerts() {
  const now = new Date();
  const soon = await Booking.find({ status: 'confirmed', isExtra: { $ne: true }, alertedSoonAt: null, scheduledAt: { $gt: now, $lte: new Date(now.getTime() + 10 * 60000) } })
    .populate('learner', 'name').populate('tutor', 'name');
  for (const b of soon) {
    b.alertedSoonAt = now;
    await b.save();
    const where = b.mode === 'campus' ? `at ${b.meetPlace || 'your campus spot'}` : 'online (open the room for the video link)';
    const mins = Math.max(1, Math.round((b.scheduledAt - now) / 60000));
    notify(b.learner._id, { title: `${b.course} starts in ${mins} min`, body: `With ${first(b.tutor)}, ${where}.`, url: `/room/${b._id}`, tag: `s-${b._id}` });
    notify(b.tutor._id, { title: `${b.course} starts in ${mins} min`, body: `With ${first(b.learner)}, ${where}.`, url: `/room/${b._id}`, tag: `s-${b._id}` });
  }

  const ending = await Booking.find({ status: 'confirmed', isExtra: { $ne: true }, alertedTimeUpAt: null, scheduledAt: { $lte: now } })
    .populate('learner', 'name').populate('tutor', 'name');
  for (const b of ending) {
    if (endOf(b) > now) continue;
    b.alertedTimeUpAt = now;
    await b.save();
    notify(b.learner._id, { title: 'Time has been used up', body: 'Should the session go into extra time? Tap to choose.', url: `/room/${b._id}`, tag: `s-${b._id}`, urgent: true });
    notify(b.tutor._id, { title: 'Time has been used up', body: `${first(b.learner)} can choose extra time now. Tap to open the session.`, url: `/room/${b._id}`, tag: `s-${b._id}`, urgent: true });
  }
}

// Runs on its own every minute, and also before pages that show session status.
export function startSessionClock() {
  const run = () => sendSessionAlerts().then(completeFinishedSessions).catch((err) => console.error('Session clock:', err.message));
  run();
  return setInterval(run, 30 * 1000); // every 30 seconds, so alerts arrive on time
}

// Express middleware: bring statuses up to date before answering.
export const freshSessions = (req, res, next) => completeFinishedSessions().then(() => next(), next);
