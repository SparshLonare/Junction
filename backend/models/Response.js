import mongoose from 'mongoose';

const responseSchema = new mongoose.Schema(
  {
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'Request', required: true, index: true },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    part: { type: mongoose.Schema.Types.ObjectId, ref: 'Part', default: null },
    note: { type: String, default: '' },
    price: { type: Number, default: null },
  },
  { timestamps: true }
);

responseSchema.index({ request: 1, supplier: 1 }, { unique: true });

export default mongoose.model('Response', responseSchema);
