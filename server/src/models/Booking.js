import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    learner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tutor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tutorProfile: { type: mongoose.Schema.Types.ObjectId, ref: 'TutorProfile', required: true },
    course: { type: String, required: true },
    scheduledAt: { type: Date, required: true },
    sessionMinutes: { type: Number, required: true },
    amount: { type: Number, required: true }, // full session price when booked (GHS)
    creditUsed: { type: Number, default: 0 }, // PTP credit taken off the price
    amountDue: { type: Number }, // what the learner sends by MoMo (amount - creditUsed)
    note: { type: String, maxlength: 500 },
    // Extra time: when the booked time runs out, the learner can add 15 or 30 minutes.
    // Each extra block is its own small booking (isExtra, parent) that the learner pays like any other.
    isExtra: { type: Boolean, default: false },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
    extendedMinutes: { type: Number, default: 0 },
    alertedSoonAt: Date, // "starts in 10 minutes" notification sent
    alertedTimeUpAt: Date, // "time is up" notification sent (cleared when extra time is added) // on the main booking: extra minutes added in total
    mode: { type: String, enum: ['online', 'campus'], default: 'online' }, // how they meet
    meetPlace: { type: String, trim: true, maxlength: 100 }, // campus spot, copied from the tutor
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cancelledAt: Date,
    status: {
      type: String,
      enum: ['pending_payment', 'awaiting_confirmation', 'confirmed', 'completed', 'cancelled'],
      default: 'pending_payment',
    },
    momo: {
      transactionId: String,
      senderNumber: String,
      submittedAt: Date,
      confirmedAt: Date,
    },
    // Session timer
    startedAt: Date,
    endedAt: Date,
    minutesUsed: Number,
    chargedAmount: Number, // what the session actually cost (minutes used x rate)
    creditReturned: Number, // unused part given back to the learner as credit
    // Tutor payout
    payout: { type: mongoose.Schema.Types.ObjectId, ref: 'Payout', default: null },
  },
  { timestamps: true }
);

// Indexes keep lookups fast as bookings grow.
bookingSchema.index({ learner: 1, scheduledAt: -1 });
bookingSchema.index({ tutor: 1, scheduledAt: -1 });
bookingSchema.index({ status: 1, scheduledAt: -1 });
bookingSchema.index({ cancelledBy: 1, cancelledAt: -1 });
bookingSchema.index({ tutor: 1, status: 1, payout: 1 });
bookingSchema.index({ 'momo.transactionId': 1 }, { sparse: true });

export default mongoose.model('Booking', bookingSchema);
