import { Router } from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import User from '../models/User.js';
import TutorProfile from '../models/TutorProfile.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

// Files live in server/uploads. Photos are public; transcripts are admin-only.
export const UPLOAD_DIR = fileURLToPath(new URL('../../uploads', import.meta.url));
const PHOTO_DIR = path.join(UPLOAD_DIR, 'photos');
const TRANSCRIPT_DIR = path.join(UPLOAD_DIR, 'transcripts');
fs.mkdirSync(PHOTO_DIR, { recursive: true });
fs.mkdirSync(TRANSCRIPT_DIR, { recursive: true });

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'application/pdf': '.pdf' };

function uploader(dir, types, maxMB, field) {
  const upload = multer({
    storage: multer.diskStorage({
      destination: dir,
      filename: (req, file, cb) => cb(null, `${req.user._id}-${Date.now()}${EXT[file.mimetype]}`),
    }),
    limits: { fileSize: maxMB * 1024 * 1024 },
    fileFilter: (req, file, cb) =>
      types.includes(file.mimetype) ? cb(null, true) : cb(new Error(`Only ${types.map((t) => EXT[t]).join(', ')} files are allowed.`)),
  }).single(field);

  // Turn upload errors (too big, wrong type) into a clear message.
  return (req, res, next) =>
    upload(req, res, (err) => {
      if (err?.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ message: `File must be under ${maxMB} MB.` });
      if (err) return res.status(400).json({ message: err.message });
      if (!req.file) return res.status(400).json({ message: 'Choose a file to upload.' });
      next();
    });
}

const removeFile = (file) => file && fs.rm(file, { force: true }, () => {});

const router = Router();

// POST /api/uploads/photo  - any logged-in user sets their profile photo (field name: photo)
router.post('/photo', requireAuth, uploader(PHOTO_DIR, ['image/jpeg', 'image/png', 'image/webp'], 2, 'photo'), async (req, res) => {
  const user = await User.findById(req.user._id);
  if (user.photo) removeFile(path.join(PHOTO_DIR, path.basename(user.photo)));
  user.photo = `/uploads/photos/${req.file.filename}`;
  await user.save();
  res.json({ user: user.toPublic() });
});

// POST /api/uploads/transcript  - tutor uploads their transcript (field name: transcript)
router.post('/transcript', requireAuth, requireRole('tutor'), uploader(TRANSCRIPT_DIR, ['application/pdf', 'image/jpeg', 'image/png'], 5, 'transcript'), async (req, res) => {
  const profile = await TutorProfile.findOne({ user: req.user._id }).select('+transcript');
  if (!profile) {
    removeFile(req.file.path);
    return res.status(400).json({ message: 'Save your tutor profile first, then upload your transcript.' });
  }
  if (profile.transcript?.file) removeFile(path.join(TRANSCRIPT_DIR, profile.transcript.file));
  profile.transcript = { file: req.file.filename, originalName: req.file.originalname, uploadedAt: new Date() };
  await profile.save();
  res.json({ transcript: { originalName: profile.transcript.originalName, uploadedAt: profile.transcript.uploadedAt } });
});

// GET /api/uploads/transcript/:tutorProfileId  - admin only: open a tutor's transcript
router.get('/transcript/:id', requireAuth, requireRole('admin'), async (req, res) => {
  const profile = await TutorProfile.findById(req.params.id).select('+transcript');
  if (!profile?.transcript?.file) return res.status(404).json({ message: 'This tutor has not uploaded a transcript.' });
  res.sendFile(path.join(TRANSCRIPT_DIR, profile.transcript.file), {
    headers: { 'Content-Disposition': `inline; filename="${encodeURIComponent(profile.transcript.originalName || 'transcript')}"` },
  });
});

export default router;