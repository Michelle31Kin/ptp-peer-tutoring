import mongoose from 'mongoose';

// A complaint from a learner or tutor to PTP. Only the admin can see and answer it.
const complaintSchema = new mongoose.Schema(
  {
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: String, enum: ['Session', 'Payment', 'Tutor or learner behaviour', 'Technical problem', 'Other'], required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' }, // optional: the session it is about
    subject: { type: String, required: true, trim: true, maxlength: 120 },
    details: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: ['open', 'resolved'], default: 'open' },
    reply: { type: String, trim: true, maxlength: 2000 }, // PTP's answer
    resolvedAt: Date,
  },
  { timestamps: true }
);

complaintSchema.index({ from: 1, createdAt: -1 });
complaintSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('Complaint', complaintSchema);
