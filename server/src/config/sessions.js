import Booking from '../models/Booking.js';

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

// Runs on its own every minute, and also before pages that show session status.
export function startSessionClock() {
  const run = () => completeFinishedSessions().catch((err) => console.error('Session clock:', err.message));
  run();
  return setInterval(run, 60 * 1000);
}

// Express middleware: bring statuses up to date before answering.
export const freshSessions = (req, res, next) => completeFinishedSessions().then(() => next(), next);
