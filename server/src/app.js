import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import tutorRoutes from './routes/tutors.js';
import bookingRoutes from './routes/bookings.js';
import adminRoutes from './routes/admin.js';
import reviewRoutes from './routes/reviews.js';
import uploadRoutes, { UPLOAD_DIR } from './routes/uploads.js';
import accountRoutes from './routes/account.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ ok: true, message: 'PTP API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/tutors', tutorRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/uploads/photos', express.static(`${UPLOAD_DIR}/photos`)); // photos are public; transcripts are not
app.use('/api/account', accountRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Not found.' });
});

export default app;