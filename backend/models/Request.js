import mongoose from 'mongoose';

const requestSchema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    partName: { type: String, required: true, trim: true },
    partNumber: { type: String, default: '', trim: true },
    quantity: { type: Number, default: 1, min: 1 },
    urgency: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'high' },
    neededBy: { type: Date, default: null },
    note: { type: String, default: '' },
    status: { type: String, enum: ['open', 'matched', 'fulfilled', 'cancelled'], default: 'open' },
    blind: { type: Boolean, default: false, index: true },
    watch: { type: Boolean, default: true },
    fulfilledAt: { type: Date, default: null },
  },
  { timestamps: true }
);

requestSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('Request', requestSchema);
