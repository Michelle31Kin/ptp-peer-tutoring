import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true }, // one review per session
    tutorProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'TutorProfile', required: true },
    learner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, maxlength: 1000, trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('Review', reviewSchema);