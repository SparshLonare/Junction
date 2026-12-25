import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = [
  'request_match',
  'response_received',
  'part_available',
  'offer_received',
  'offer_accepted',
  'offer_rejected',
  'part_at_hub',
  'deal_completed',
  'blind_invite',
];

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    body: { type: String, default: '', trim: true, maxlength: 500 },
    link: { type: String, default: '', trim: true, maxlength: 240 },
    data: {
      type: {
        requestId: { type: mongoose.Schema.Types.ObjectId, default: undefined },
        matchId: { type: mongoose.Schema.Types.ObjectId, default: undefined },
      },
      _id: false,
      default: {},
    },
    readAt: { type: Date, default: null },
    dedupeKey: { type: String, sparse: true, unique: true },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, readAt: 1 });

export default mongoose.model('Notification', notificationSchema);
