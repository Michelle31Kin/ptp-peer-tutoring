import mongoose from 'mongoose';

export const BOOKING_STATUSES = [
  'pending_payment',       // booked, learner hasn't paid yet
  'awaiting_confirmation', // learner entered MoMo transaction ID, tutor must check it
  'confirmed',             // tutor confirmed the money arrived
  'completed',             // session happened
  'cancelled',
];

const bookingSchema = new mongoose.Schema(
  {
    learner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tutor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tutorProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'TutorProfile', required: true },
    course: { type: String, required: true, uppercase: true, trim: true },
    scheduledAt: { type: Date, required: true },
    sessionMinutes: { type: Number, required: true },
    amount: { type: Number, required: true }, // GHS, copied from the tutor's price when booked
    note: { type: String, maxlength: 500 },
    status: { type: String, enum: BOOKING_STATUSES, default: 'pending_payment' },
    momo: {
      transactionId: String,
      senderNumber: String,
      submittedAt: Date,
      confirmedAt: Date,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Booking', bookingSchema);