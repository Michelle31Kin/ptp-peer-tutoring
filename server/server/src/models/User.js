import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['learner', 'tutor', 'admin'], default: 'learner' },
    phone: { type: String, trim: true },
    photo: { type: String }, // e.g. /uploads/photos/abc123.jpg
    // false = hasn't watched the tutorial yet. Only set on new accounts, so older accounts never see it pop up.
    tourPending: { type: Boolean },
    credit: { type: Number, default: 0, min: 0 }, // GHS of PTP credit from unused session minutes
  },
  { timestamps: true }
);

userSchema.methods.toPublic = function () {
  return { id: this._id, name: this.name, email: this.email, role: this.role, phone: this.phone, photo: this.photo, credit: this.credit || 0, tourPending: this.tourPending === true };
};

export default mongoose.model('User', userSchema);
