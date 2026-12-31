import { Router } from 'express';
import Booking from '../models/Booking.js';
import User from '../models/User.js';
import TutorProfile from '../models/TutorProfile.js';
import Message from '../models/Message.js';
import mongoose from 'mongoose';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { freshSessions } from '../config/sessions.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

// GET /api/admin/bookings?status=confirmed  - every booking
router.get('/bookings', freshSessions, async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const bookings = await Booking.find(filter)
    .populate('learner', 'name phone')
    .populate('tutor', 'name phone')
    .sort({ scheduledAt: -1 })
    .limit(500);
  res.json({ bookings });
});

// GET /api/admin/users?role=tutor  - every user
router.get('/users', async (req, res) => {
  const filter = req.query.role ? { role: req.query.role } : {};
  const users = await User.find(filter).sort({ createdAt: -1 }).limit(1000);
  const profiles = await TutorProfile.find({ user: { $in: users.map((u) => u._id) } }, 'user verified ratingAvg ratingCount');
  const counts = await Booking.aggregate([
    { $group: { _id: { $cond: [{ $eq: ['$status', 'cancelled'] }, null, '$learner'] }, n: { $sum: 1 } } },
  ]);
  res.json({
    users: users.map((u) => {
      const p = profiles.find((x) => String(x.user) === String(u._id));
      const c = counts.find((x) => String(x._id) === String(u._id));
      return { ...u.toPublic(), createdAt: u.createdAt, tutor: p ? { verified: p.verified, ratingAvg: p.ratingAvg, ratingCount: p.ratingCount } : null, bookings: c?.n || 0 };
    }),
  });
});

// DELETE /api/admin/users/:id  - remove a learner or tutor for good
router.delete('/users/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'User not found.' });
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found.' });
  if (user.role === 'admin') return res.status(400).json({ message: 'Admin accounts cannot be removed here.' });

  // Don't leave people with half-finished sessions or money in limbo.
  const active = await Booking.countDocuments({
    $or: [{ learner: user._id }, { tutor: user._id }],
    status: { $in: ['pending_payment', 'awaiting_confirmation', 'confirmed'] },
  });
  if (active) return res.status(400).json({ message: `${user.name} has ${active} active booking${active === 1 ? '' : 's'}. Cancel or finish ${active === 1 ? 'it' : 'them'} first.` });

  const bucket = (name) => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: name });
  const drop = (name, id) => mongoose.isValidObjectId(id) && bucket(name).delete(new mongoose.Types.ObjectId(String(id))).catch(() => {});

  const profile = await TutorProfile.findOne({ user: user._id }).select('+transcript');
  if (profile?.transcript?.file) drop('transcripts', profile.transcript.file);
  if (user.photo) drop('photos', user.photo.split('/').pop());
  await Promise.all([
    TutorProfile.deleteOne({ user: user._id }),
    Message.deleteMany({ $or: [{ from: user._id }, { to: user._id }] }),
    User.deleteOne({ _id: user._id }),
  ]);
  // Past bookings, reviews and payouts stay for PTP's records; they show the person as removed.
  res.json({ message: `${user.name} was removed.` });
});

export default router;
