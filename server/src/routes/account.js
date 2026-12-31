import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// PATCH /api/account  - update my name and phone (email can't change)
router.patch('/', async (req, res) => {
  const name = String(req.body.name || '').trim();
  const phone = String(req.body.phone || '').trim();
  if (!name) return res.status(400).json({ message: 'Enter your name.' });
  const user = await User.findByIdAndUpdate(req.user._id, { name, phone }, { new: true, runValidators: true });
  res.json({ user: user.toPublic() });
});

// PATCH /api/account/password  - change my password
// PATCH /api/account/tour-done  - the person finished (or closed) the tutorial
router.patch('/tour-done', async (req, res) => {
  await req.user.constructor.updateOne({ _id: req.user._id }, { $unset: { tourPending: 1 } });
  res.json({ ok: true });
});

router.patch('/password', async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 8) {
    return res.status(400).json({ message: 'New password must be at least 8 characters.' });
  }
  const user = await User.findById(req.user._id).select('+passwordHash');
  const ok = await bcrypt.compare(String(currentPassword || ''), user.passwordHash);
  if (!ok) return res.status(400).json({ message: 'Your current password is wrong.' });
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
  res.json({ message: 'Password changed.' });
});

export default router;
