import { Router } from 'express';
import mongoose from 'mongoose';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// Learners and tutors can message each other. The admin can message anyone, and tutors can message the admin.
// Learners can't start or send messages to the admin: they use Complaints instead.
const canChat = (a, b) => {
  if (a.role === 'admin') return true;
  if (b.role === 'admin') return a.role === 'tutor';
  return a.role !== b.role;
};

// GET /api/messages  - my conversations, newest first
router.get('/', async (req, res) => {
  const me = req.user._id;
  const msgs = await Message.find({ $or: [{ from: me }, { to: me }] }).sort({ createdAt: -1 }).limit(1000);
  const byUser = new Map();
  for (const m of msgs) {
    const other = String(m.from) === String(me) ? String(m.to) : String(m.from);
    if (!byUser.has(other)) byUser.set(other, { last: m, unread: 0 });
    if (String(m.to) === String(me) && !m.readAt) byUser.get(other).unread += 1;
  }
  const users = await User.find({ _id: { $in: [...byUser.keys()] } }, 'name photo role');
  const conversations = users
    .map((u) => ({ user: u, last: byUser.get(String(u._id)).last, unread: byUser.get(String(u._id)).unread }))
    .sort((a, b) => b.last.createdAt - a.last.createdAt);
  res.json({ conversations });
});

// GET /api/messages/unread  - number for the navbar badge
router.get('/unread', async (req, res) => {
  const count = await Message.countDocuments({ to: req.user._id, readAt: null });
  res.json({ count });
});

// GET /api/messages/:userId  - the chat with one person (marks their messages read)
router.get('/:userId', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.userId)) return res.status(404).json({ message: 'User not found.' });
  const other = await User.findById(req.params.userId, 'name photo role');
  if (!other) return res.status(404).json({ message: 'User not found.' });
  const me = req.user._id;
  const messages = await Message.find({
    $or: [{ from: me, to: other._id }, { from: other._id, to: me }],
  }).sort({ createdAt: 1 }).limit(500);
  await Message.updateMany({ from: other._id, to: me, readAt: null }, { readAt: new Date() });
  res.json({ with: other, messages, canSend: canChat(req.user, other) });
});

// POST /api/messages/:userId  - send a message
router.post('/:userId', async (req, res) => {
  const text = String(req.body.text || '').trim();
  if (!text) return res.status(400).json({ message: 'Type a message first.' });
  if (text.length > 2000) return res.status(400).json({ message: 'Messages can be up to 2000 characters.' });
  if (!mongoose.isValidObjectId(req.params.userId)) return res.status(404).json({ message: 'User not found.' });
  const other = await User.findById(req.params.userId, 'role');
  if (!other || String(other._id) === String(req.user._id)) return res.status(404).json({ message: 'User not found.' });
  if (!canChat(req.user, other)) return res.status(403).json({ message: req.user.role === 'learner' && other.role === 'admin' ? 'To reach PTP, use Complaints in the menu.' : 'You can only message tutors or learners.' });
  const message = await Message.create({ from: req.user._id, to: other._id, text });
  res.status(201).json({ message });
});

export default router;
