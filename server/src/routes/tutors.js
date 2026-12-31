import { Router } from 'express';
import TutorProfile from '../models/TutorProfile.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
const cleanCode = (c) => String(c || '').toUpperCase().replace(/\s+/g, ''); // "dcit 201" -> "DCIT201"

// GET /api/tutors?course=DCIT201  - verified tutors only
router.get('/', async (req, res) => {
  const filter = { verified: true };
  if (req.query.course) filter['courses.code'] = cleanCode(req.query.course);
  const tutors = await TutorProfile.find(filter)
    .populate('user', 'name photo')
    .sort({ ratingAvg: -1 });
  res.json({ tutors });
});

// GET /api/tutors/me  - the logged-in tutor's own profile
router.get('/me', requireAuth, requireRole('tutor'), async (req, res) => {
    const profile = await TutorProfile.findOne({ user: req.user._id }).select('+transcript');
  res.json({ profile });
});

// PUT /api/tutors/me  - create or update the logged-in tutor's profile
router.put('/me', requireAuth, requireRole('tutor'), async (req, res) => {
   const { bio, courses = [], sessionPrice, sessionMinutes, availability, momoNetwork, campusSpot = '' } = req.body;
  const meetModes = [...new Set((req.body.meetModes || ['online']).filter((m) => ['online', 'campus'].includes(m)))];
  if (!meetModes.length) return res.status(400).json({ message: 'Choose online, on campus, or both.' });
  if (meetModes.includes('campus') && !String(campusSpot).trim()) {
    return res.status(400).json({ message: 'Say where on campus you meet learners.' });
  }
  if (!sessionPrice || sessionPrice < 1) {
    return res.status(400).json({ message: 'Please set a price per session in GHS.' });
  }
  if (!sessionMinutes || sessionMinutes < 15 || sessionMinutes > 240) {
    return res.status(400).json({ message: 'Please set a valid session length between 15 and 240 minutes.' });
  }
  if (!Array.isArray(courses) || courses.length === 0) {
    return res.status(400).json({ message: 'Add at least one course you can teach.' });
  }
  const cleanCourses = courses.map((c) => ({ ...c, code: cleanCode(c.code) }));

  const profile = await TutorProfile.findOneAndUpdate(
    { user: req.user._id },
    { bio, courses: cleanCourses, sessionPrice, sessionMinutes, availability, momoNetwork, meetModes, campusSpot: String(campusSpot).trim() },
    { new: true, upsert: true, runValidators: true }
  );
  res.json({ profile });
});

// GET /api/tutors/:id  - one tutor's public profile
router.get('/:id', async (req, res) => {
  const profile = await TutorProfile.findOne({ _id: req.params.id, verified: true }).populate('user', 'name');
  if (!profile) return res.status(404).json({ message: 'Tutor not found.' });
  res.json({ profile });
});

export default router;