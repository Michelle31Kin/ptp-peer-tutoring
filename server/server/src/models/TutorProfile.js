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
    sessionPrice: { type: Number, required: true, min: 1 }, // GHS per session
    sessionMinutes: { type: Number, default: 60, min: 15, max: 240 }, // length of one session
    availability: { type: String, maxlength: 300 },
    // How the tutor meets learners: online (video call), on campus in person, or both.
    meetModes: { type: [{ type: String, enum: ['online', 'campus'] }], default: ['online'] },
    campusSpot: { type: String, trim: true, maxlength: 100 }, // e.g. Balme Library, ground floor
    momoNetwork: { type: String, enum: ['MTN MoMo', 'Telecel Cash', 'AirtelTigo Money'], default: 'MTN MoMo' },
    verified: { type: Boolean, default: false }, // set by an admin
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    // Admin-only: hidden from every query unless asked for with .select('+transcript')
    transcript: {
      type: new mongoose.Schema({ file: String, originalName: String, uploadedAt: Date }, { _id: false }),
      select: false,
    },
  },
  { timestamps: true }
);

// Fast tutor search by course, and the admin's pending list.
tutorProfileSchema.index({ verified: 1, 'courses.code': 1 });
tutorProfileSchema.index({ verified: 1, ratingAvg: -1 });

export default mongoose.model('TutorProfile', tutorProfileSchema);
