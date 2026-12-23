import mongoose from 'mongoose';

const payoutSchema = new mongoose.Schema(
  {
    tutor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    bookings: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Booking' }],
    sessions: Number,
    collected: Number, // what the sessions cost
    share: Number, // tutor share
    bonus: Number, // rating bonus
    total: Number, // sent to the tutor
    ratingAvg: Number, // rating when paid
    momoNumber: String,
    momoNetwork: String,
    transactionId: String, // from PTP's MoMo SMS after sending
    paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model('Payout', payoutSchema);
