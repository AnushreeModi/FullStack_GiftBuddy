import mongoose from 'mongoose';

const giftHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      default: 'AI Pick',
    },
    estimatedPrice: {
      type: String,
      default: 'Varies',
    },
    occasion: {
      type: String,
      default: 'Special Occasion',
    },
  },
  { timestamps: true }
);

const GiftHistory = mongoose.model('GiftHistory', giftHistorySchema);
export default GiftHistory;