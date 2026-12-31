import { Router } from 'express';
import mongoose from 'mongoose';
import Complaint from '../models/Complaint.js';
import Booking from '../models/Booking.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const CATEGORIES = Complaint.schema.path('category').enumValues;

// POST /api/complaints  - learner or tutor files a complaint
router.post('/', requireRole('learner', 'tutor'), async (req, res) => {
  const { category, bookingId, subject = '', details = '' } = req.body;
  if (!CATEGORIES.includes(category)) return res.status(400).json({ message: 'Choose what the complaint is about.' });
  if (!subject.trim()) return res.status(400).json({ message: 'Add a short subject.' });
  if (details.trim().length < 10) return res.status(400).json({ message: 'Tell us what happened (at least 10 characters).' });

  let booking;
  if (bookingId) {
    if (!mongoose.isValidObjectId(bookingId)) return res.status(400).json({ message: 'That session was not found.' });
    booking = await Booking.findOne({ _id: bookingId, $or: [{ learner: req.user._id }, { tutor: req.user._id }] }).select('_id');
    if (!booking) return res.status(400).json({ message: 'That session was not found.' });
  }

  // Stop spam: at most 5 open complaints at once.
  const open = await Complaint.countDocuments({ from: req.user._id, status: 'open' });
  if (open >= 5) return res.status(429).json({ message: 'You already have 5 open complaints. Please wait for PTP to answer them.' });

  const complaint = await Complaint.create({ from: req.user._id, category, booking: booking?._id, subject, details });
  res.status(201).json({ complaint });
});

// GET /api/complaints/mine  - my complaints and PTP's replies
router.get('/mine', requireRole('learner', 'tutor'), async (req, res) => {
  const complaints = await Complaint.find({ from: req.user._id }).sort({ createdAt: -1 }).populate('booking', 'course scheduledAt');
  res.json({ complaints });
});

// GET /api/complaints  - admin: all complaints, open first
router.get('/', requireRole('admin'), async (req, res) => {
  const filter = ['open', 'resolved'].includes(req.query.status) ? { status: req.query.status } : {};
  const complaints = await Complaint.find(filter)
    .sort({ status: 1, createdAt: -1 })
    .limit(300)
    .populate('from', 'name email phone role')
    .populate({ path: 'booking', select: 'course scheduledAt learner tutor', populate: [{ path: 'learner', select: 'name' }, { path: 'tutor', select: 'name' }] });
  res.json({ complaints });
});

// PATCH /api/complaints/:id  - admin: reply and mark resolved (or reopen)
router.patch('/:id', requireRole('admin'), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Complaint not found.' });
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) return res.status(404).json({ message: 'Complaint not found.' });
  const reply = String(req.body.reply ?? complaint.reply ?? '').trim();
  const status = req.body.status === 'open' ? 'open' : 'resolved';
  if (status === 'resolved' && !reply) return res.status(400).json({ message: 'Write a reply before resolving.' });
  complaint.reply = reply;
  complaint.status = status;
  complaint.resolvedAt = status === 'resolved' ? new Date() : undefined;
  await complaint.save();
  res.json({ complaint });
});

export default router;
