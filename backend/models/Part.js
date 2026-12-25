import mongoose from 'mongoose';

const partSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    partNumber: { type: String, default: '', trim: true },
    category: { type: String, default: '', trim: true },
    quantity: { type: Number, default: 1, min: 0, index: true },
    condition: { type: String, enum: ['new', 'used', 'refurbished'], default: 'new' },
    price: { type: Number, default: null },
    visibility: { type: String, enum: ['public', 'blind'], default: 'public', index: true },
  },
  { timestamps: true }
);

export default mongoose.model('Part', partSchema);
