import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { startSessionClock } from './config/sessions.js';

const PORT = process.env.PORT || 5000;

await connectDB();
startSessionClock(); // finishes sessions when their booked time is up

app.listen(PORT, () => {
  console.log(`PTP API running on http://localhost:${PORT}`);
});