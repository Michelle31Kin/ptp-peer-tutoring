import { Router } from 'express';
import PushSub from '../models/PushSub.js';
import { requireAuth } from '../middleware/auth.js';
import { publicKey, notify } from '../config/push.js';

const router = Router();

// GET /api/push/key  - the public key the browser needs to subscribe
router.get('/key', (req, res) => res.json({ key: publicKey }));

// POST /api/push/subscribe  - this device wants notifications
router.post('/subscribe', requireAuth, async (req, res) => {
  const { endpoint, keys } = req.body || {};
  if (!endpoint || !keys?.p256dh || !keys?.auth || !/^https:\/\//.test(endpoint)) return res.status(400).json({ message: 'Invalid subscription.' });
  await PushSub.findOneAndUpdate({ endpoint }, { user: req.user._id, endpoint, keys }, { upsert: true });
  res.status(201).json({ ok: true });
});

// DELETE /api/push/subscribe  - turn notifications off on this device
router.delete('/subscribe', requireAuth, async (req, res) => {
  if (req.body?.endpoint) await PushSub.deleteOne({ endpoint: req.body.endpoint, user: req.user._id });
  res.json({ ok: true });
});

// POST /api/push/test  - send a test notification to yourself
router.post('/test', requireAuth, async (req, res) => {
  await notify(req.user._id, { title: 'PTP Learn', body: 'Notifications are on. You’ll get alerts for your sessions.', url: '/' });
  res.json({ ok: true });
});

export default router;
