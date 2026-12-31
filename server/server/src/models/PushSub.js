import mongoose from 'mongoose';

// A phone or browser that agreed to get PTP notifications.
const pushSubSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    endpoint: { type: String, required: true, unique: true },
    keys: { p256dh: { type: String, required: true }, auth: { type: String, required: true } },
  },
  { timestamps: true }
);

export default mongoose.model('PushSub', pushSubSchema);
