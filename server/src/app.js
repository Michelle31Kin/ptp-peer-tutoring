import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import tutorRoutes from './routes/tutors.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ ok: true, message: 'PTP API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/tutors', tutorRoutes);

export default app;