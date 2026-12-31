import webpush from 'web-push';
import PushSub from '../models/PushSub.js';

// Phone notifications (Web Push). Needs VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT in .env
// (and on Render). Without them, notifications are simply switched off.
const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
export const pushReady = Boolean(VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY);
if (pushReady) webpush.setVapidDetails(VAPID_SUBJECT || 'mailto:admin@ptplearn.app', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
export const publicKey = VAPID_PUBLIC_KEY || null;

// Send a notification to every device a person has turned notifications on for.
export async function notify(userId, payload) {
  if (!pushReady || !userId) return;
  const subs = await PushSub.find({ user: userId });
  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify(payload), { TTL: 600, urgency: 'high' });
    } catch (err) {
      if (err.statusCode === 404 || err.statusCode === 410) await PushSub.deleteOne({ _id: s._id }); // phone unsubscribed
      else console.error('Push failed:', err.statusCode || err.message);
    }
  }));
}
