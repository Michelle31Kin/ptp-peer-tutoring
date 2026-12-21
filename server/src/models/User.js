import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['learner', 'tutor', 'admin'], default: 'learner' },
    phone: { type: String, trim: true },
    photo: { type: String }, // e.g. /uploads/photos/abc123.jpg
  },
  { timestamps: true }
);

userSchema.methods.toPublic = function () {
  return { id: this._id, name: this.name, email: this.email, role: this.role, phone: this.phone, photo: this.photo };
};

export default mongoose.model('User', userSchema);