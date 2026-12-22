import { Router } from 'express';
import User from '../models/User.js';
import TutorProfile from '../models/TutorProfile.js';
import Booking from '../models/Booking.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('admin')); // every admin route: admins only

// GET /api/admin/stats  - numbers for the admin dashboard
router.get('/stats', async (req, res) => {
  const [learners, tutors, pendingTutors, bookings, paymentsToCheck] = await Promise.all([
    User.countDocuments({ role: 'learner' }),
    TutorProfile.countDocuments({ verified: true }),
    TutorProfile.countDocuments({ verified: false }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'awaiting_confirmation' }),
  ]);
  res.json({ learners, tutors, pendingTutors, bookings, paymentsToCheck });
});

// GET /api/admin/tutors/pending  - tutors waiting for approval
router.get('/tutors/pending', async (req, res) => {
      const tutors = await TutorProfile.find({ verified: false }).select('+transcript').populate('user', 'name email phone photo');
  res.json({ tutors });
});

// PATCH /api/admin/tutors/:id/approve
router.patch('/tutors/:id/approve', async (req, res) => {
  const profile = await TutorProfile.findByIdAndUpdate(req.params.id, { verified: true }, { new: true });
  if (!profile) return res.status(404).json({ message: 'Tutor profile not found.' });
  res.json({ profile });
});

// DELETE /api/admin/tutors/:id  - reject: remove the profile (the account stays)
router.delete('/tutors/:id', async (req, res) => {
  const profile = await TutorProfile.findByIdAndDelete(req.params.id);
  if (!profile) return res.status(404).json({ message: 'Tutor profile not found.' });
  res.json({ message: 'Tutor profile rejected.' });
});

// GET /api/admin/payments  - payments learners say they've made, waiting for a check
router.get('/payments', async (req, res) => {
  const bookings = await Booking.find({ status: 'awaiting_confirmation' })
    .populate('learner', 'name phone')
    .populate('tutor', 'name')
    .sort({ 'momo.submittedAt': 1 });
  res.json({ bookings });
});

// PATCH /api/admin/payments/:id/confirm  - money arrived in PTP's MoMo
router.patch('/payments/:id/confirm', async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking || booking.status !== 'awaiting_confirmation') {
    return res.status(400).json({ message: 'There is no payment to confirm on this booking.' });
  }
  booking.status = 'confirmed';
  booking.momo.confirmedAt = new Date();
  await booking.save();
  res.json({ booking });
});

// PATCH /api/admin/payments/:id/reject  - money did not arrive
router.patch('/payments/:id/reject', async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking || booking.status !== 'awaiting_confirmation') {
    return res.status(400).json({ message: 'There is no payment to reject on this booking.' });
  }
  booking.status = 'pending_payment';
  booking.momo = undefined;
  await booking.save();
  res.json({ booking });
});

export default router;