import { Router } from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import { once } from 'node:events';
import User from '../models/User.js';
import TutorProfile from '../models/TutorProfile.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

// Files are stored inside MongoDB (GridFS), so they survive when the online server restarts.
// Photos are public; transcripts can only be opened by the admin.
const bucket = (name) => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: name });
const toId = (id) => (mongoose.isValidObjectId(id) ? new mongoose.Types.ObjectId(String(id)) : null);
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'application/pdf': '.pdf' };

function uploader(types, maxMB, field) {
  const upload = multer({
    storage: multer.memoryStorage(),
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

async function save(bucketName, file, userId) {
  const stream = bucket(bucketName).openUploadStream(`${userId}-${Date.now()}${EXT[file.mimetype]}`, {
    contentType: file.mimetype,
    metadata: { user: userId, originalName: file.originalname },
  });
  stream.end(file.buffer);
  await once(stream, 'finish');
  return String(stream.id);
}

const remove = (bucketName, id) => {
  const oid = toId(id);
  if (oid) bucket(bucketName).delete(oid).catch(() => {});
};

async function send(bucketName, id, res, headers = {}) {
  const oid = toId(id);
  const [file] = oid ? await bucket(bucketName).find({ _id: oid }).toArray() : [];
  if (!file) return res.status(404).json({ message: 'File not found.' });
  res.set({ 'Content-Type': file.contentType || 'application/octet-stream', 'Content-Length': file.length, ...headers });
  bucket(bucketName).openDownloadStream(oid).pipe(res);
}

const router = Router();

// GET /api/uploads/photos/:id  - public: show a profile photo
router.get('/photos/:id', (req, res) =>
  send('photos', req.params.id, res, { 'Cache-Control': 'public, max-age=604800, immutable' }));

// POST /api/uploads/photo  - any logged-in user sets their profile photo (field name: photo)
router.post('/photo', requireAuth, uploader(['image/jpeg', 'image/png', 'image/webp'], 2, 'photo'), async (req, res) => {
  const user = await User.findById(req.user._id);
  const id = await save('photos', req.file, user._id);
  if (user.photo) remove('photos', user.photo.split('/').pop());
  user.photo = `/api/uploads/photos/${id}`;
  await user.save();
  res.json({ user: user.toPublic() });
});

// POST /api/uploads/transcript  - tutor uploads their transcript (field name: transcript)
router.post('/transcript', requireAuth, requireRole('tutor'), uploader(['application/pdf', 'image/jpeg', 'image/png'], 5, 'transcript'), async (req, res) => {
  const profile = await TutorProfile.findOne({ user: req.user._id }).select('+transcript');
  if (!profile) return res.status(400).json({ message: 'Save your tutor profile first, then upload your transcript.' });
  const id = await save('transcripts', req.file, req.user._id);
  if (profile.transcript?.file) remove('transcripts', profile.transcript.file);
  profile.transcript = { file: id, originalName: req.file.originalname, uploadedAt: new Date() };
  await profile.save();
  res.json({ transcript: { originalName: profile.transcript.originalName, uploadedAt: profile.transcript.uploadedAt } });
});

// GET /api/uploads/transcript/:tutorProfileId  - admin only: open a tutor's transcript
router.get('/transcript/:id', requireAuth, requireRole('admin'), async (req, res) => {
  const profile = await TutorProfile.findById(req.params.id).select('+transcript');
  if (!profile?.transcript?.file) return res.status(404).json({ message: 'This tutor has not uploaded a transcript.' });
  await send('transcripts', profile.transcript.file, res, {
    'Content-Disposition': `inline; filename="${encodeURIComponent(profile.transcript.originalName || 'transcript')}"`,
    'Cache-Control': 'private, no-store',
  });
});

export default router;
