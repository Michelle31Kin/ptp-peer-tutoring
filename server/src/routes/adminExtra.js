import { Router } from 'express';
import Booking from '../models/Booking.js';
import User from '../models/User.js';
import TutorProfile from '../models/TutorProfile.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

// GET /api/admin/bookings?status=confirmed  - every booking
router.get('/bookings', async (req, res) => {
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

export default router;
