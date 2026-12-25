import { Router } from 'express';
import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

function formatNotification(n) {
  return {
    _id: n._id,
    type: n.type,
    title: n.title,
    body: n.body || '',
    link: n.link || '',
    data: {
      ...(n.data?.requestId ? { requestId: n.data.requestId } : {}),
      ...(n.data?.matchId ? { matchId: n.data.matchId } : {}),
    },
    readAt: n.readAt || null,
    createdAt: n.createdAt,
  };
}

// GET /api/notifications?unread=true&limit=30
router.get('/', async (req, res) => {
  const unreadOnly = String(req.query.unread || '').toLowerCase() === 'true';
  const rawLimit = req.query.limit !== undefined ? Number(req.query.limit) : 30;
  const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, Math.floor(rawLimit))) : 30;

  const filter = { user: req.user._id };
  if (unreadOnly) filter.readAt = null;

  const [items, unreadCount] = await Promise.all([
    Notification.find(filter)
      .select('_id type title body link data readAt createdAt')
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean(),
    Notification.countDocuments({ user: req.user._id, readAt: null }),
  ]);

  res.json({
    items: items.map(formatNotification),
    unreadCount,
  });
});

// GET /api/notifications/unread-count
router.get('/unread-count', async (req, res) => {
  const unreadCount = await Notification.countDocuments({
    user: req.user._id,
    readAt: null,
  });
  res.json({ unreadCount });
});

// PATCH /api/notifications/:id/read
router.patch('/:id/read', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid id' });
  }
  const existing = await Notification.findOne({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!existing) {
    return res.status(404).json({ message: 'Notification not found' });
  }
  if (!existing.readAt) {
    existing.readAt = new Date();
    await existing.save();
  }
  const unreadCount = await Notification.countDocuments({
    user: req.user._id,
    readAt: null,
  });
  res.json({ item: formatNotification(existing), unreadCount });
});

// POST /api/notifications/read-all
router.post('/read-all', async (req, res) => {
  await Notification.updateMany(
    { user: req.user._id, readAt: null },
    { $set: { readAt: new Date() } }
  );
  res.json({ unreadCount: 0 });
});

export default router;
