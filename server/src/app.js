import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import tutorRoutes from './routes/tutors.js';
import bookingRoutes from './routes/bookings.js';
import adminRoutes from './routes/admin.js';
import adminExtraRoutes from './routes/adminExtra.js';
import reviewRoutes from './routes/reviews.js';
import uploadRoutes from './routes/uploads.js';
import accountRoutes from './routes/account.js';
import messageRoutes from './routes/messages.js';
import sessionRoutes from './routes/sessions.js';
import payoutRoutes from './routes/payouts.js';
import complaintRoutes from './routes/complaints.js';
import pushRoutes from './routes/push.js';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })); // security headers; photos still load on the site
app.use(compression()); // smaller responses
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json({ limit: '100kb' }));

// Slow down password guessing and mass sign-ups.
// Login is limited per email (not per IP), because many students share one campus Wi-Fi address.
const tooMany = { message: 'Too many attempts. Wait a few minutes and try again.' };
const limit = (windowMs, max, extra = {}) => rateLimit({ windowMs, limit: max, message: tooMany, standardHeaders: true, legacyHeaders: false, ...extra });
app.use('/api/auth/login', limit(15 * 60 * 1000, 10, { keyGenerator: (req) => String(req.body?.email || '').toLowerCase() || 'no-email' }));
app.use('/api/auth/register', limit(60 * 60 * 1000, 100));
app.use('/api', limit(60 * 1000, 1000));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/tutors', tutorRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin', adminExtraRoutes); // all bookings, all users
app.use('/api/reviews', reviewRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/account', accountRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/payouts', payoutRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/push', pushRoutes);

export default app;
