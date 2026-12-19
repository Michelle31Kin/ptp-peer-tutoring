import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';

await connectDB();

const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env');
  process.exit(1);
}

const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
await User.findOneAndUpdate(
  { email: ADMIN_EMAIL.toLowerCase() },
  { name: ADMIN_NAME || 'PTP Admin', email: ADMIN_EMAIL, passwordHash, role: 'admin' },
  { upsert: true }
);

console.log('Admin account ready:', ADMIN_EMAIL);
await mongoose.disconnect();