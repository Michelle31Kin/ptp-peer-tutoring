import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, uppercase: true, trim: true }, // stored like DCIT201
    title: { type: String, trim: true },
    grade: { type: String, trim: true },
  },
  { _id: false }
);

const tutorProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    bio: { type: String, maxlength: 1000 },
    courses: { type: [courseSchema], default: [] },
    hourlyRate: { type: Number, required: true, min: 1 }, // GHS per hour
    availability: { type: String, maxlength: 300 },
    momoNetwork: { type: String, enum: ['MTN MoMo', 'Telecel Cash', 'AirtelTigo Money'], default: 'MTN MoMo' },
    verified: { type: Boolean, default: false }, // set by an admin
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('TutorProfile', tutorProfileSchema);