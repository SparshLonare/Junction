import mongoose from 'mongoose';

const blindMatchSchema = new mongoose.Schema(
  {
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'Request', required: true, index: true },
    holder: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    part: { type: mongoose.Schema.Types.ObjectId, ref: 'Part', required: true },
    alias: { type: String, required: true, trim: true },
    // Stored privately to compute coarse distance bands; never exposed to the requester.
    distanceKm: { type: Number, default: null },
    status: {
      type: String,
      enum: ['invited', 'offered', 'declined', 'accepted', 'rejected', 'dropped', 'completed'],
      default: 'invited',
      index: true,
    },
    price: { type: Number, default: null, min: 0 },
    quantity: { type: Number, default: null, min: 1 },
    condition: { type: String, enum: ['new', 'used', 'refurbished'], default: 'new' },
    note: { type: String, default: '', trim: true, maxlength: 300 },
    hub: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    dropCode: { type: String, default: null },
    pickupCode: { type: String, default: null },
    offeredAt: { type: Date, default: null },
    acceptedAt: { type: Date, default: null },
    droppedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

blindMatchSchema.index({ request: 1, holder: 1 }, { unique: true });
blindMatchSchema.index({ hub: 1, status: 1 });

export default mongoose.model('BlindMatch', blindMatchSchema);
