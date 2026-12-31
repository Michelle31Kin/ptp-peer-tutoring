import { Router } from 'express';
import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import TutorProfile from '../models/TutorProfile.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { freshSessions } from '../config/sessions.js';

const router = Router();

// POST /api/reviews  - learner rates a completed session
router.post('/', requireAuth, requireRole('learner'), async (req, res) => {
  const { bookingId, rating, comment } = req.body;
  const stars = Number(rating);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return res.status(400).json({ message: 'Rating must be a whole number from 1 to 5.' });
  }

  const booking = await Booking.findOne({ _id: bookingId, learner: req.user._id });
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });
  if (booking.status !== 'completed') {
    return res.status(400).json({ message: 'You can only rate a completed session.' });
  }
  if (await Review.findOne({ booking: booking._id })) {
    return res.status(409).json({ message: 'You have already rated this session.' });
  }

  const review = await Review.create({
    booking: booking._id,
    tutorProfile: booking.tutorProfile,
    learner: req.user._id,
    rating: stars,
    comment,
  });

  // recalculate the tutor's average rating
  const [stats] = await Review.aggregate([
    { $match: { tutorProfile: booking.tutorProfile } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await TutorProfile.findByIdAndUpdate(booking.tutorProfile, {
    ratingAvg: Math.round(stats.avg * 10) / 10,
    ratingCount: stats.count,
  });

  res.status(201).json({ review });
});

// GET /api/reviews/can/:tutorProfileId  - learner: completed sessions with this tutor not reviewed yet
router.get('/can/:tutorProfileId', requireAuth, requireRole('learner'), freshSessions, async (req, res) => {
  const done = await Booking.find({ learner: req.user._id, tutorProfile: req.params.tutorProfileId, status: 'completed' })
    .select('course scheduledAt').sort({ scheduledAt: -1 });
  const reviewed = new Set((await Review.find({ booking: { $in: done.map((b) => b._id) } }).select('booking')).map((r) => String(r.booking)));
  res.json({ bookings: done.filter((b) => !reviewed.has(String(b._id))) });
});

// GET /api/reviews/tutor/:tutorProfileId  - a tutor's reviews (public)
router.get('/tutor/:tutorProfileId', async (req, res) => {
  const reviews = await Review.find({ tutorProfile: req.params.tutorProfileId })
    .populate('learner', 'name')
    .sort({ createdAt: -1 });
  res.json({ reviews });
});

export default router;