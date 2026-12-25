import { Router } from 'express';
import mongoose from 'mongoose';
import Part from '../models/Part.js';
import Request from '../models/Request.js';
import Response from '../models/Response.js';
import BlindMatch from '../models/BlindMatch.js';
import { protect } from '../middleware/auth.js';
import { searchParts } from '../utils/search.js';
import { routeBlindRequest } from '../utils/blind.js';
import { createNotification, notifyMatchingHolders } from '../utils/notify.js';
import { haversineKm, hasCoords } from '../utils/geo.js';

const router = Router();
const URGENCY_RANK = { critical: 0, high: 1, medium: 2, low: 3 };
const PUBLIC_USER = 'businessName phone area location role';
const BLIND_REQUEST_LIMIT_PER_HOUR = 6;
const VISIBLE_OFFER_STATUSES = ['offered', 'accepted', 'dropped', 'completed'];

// Factory posts an urgent request. Response includes instant matches from nearby public stock.
router.post('/', protect, async (req, res) => {
  const { partName, partNumber, quantity, urgency, neededBy, note, blind, watch } = req.body || {};
  if (!partName) return res.status(400).json({ message: 'partName is required' });
  let parsedNeededBy = null;
  if (neededBy) {
    const d = new Date(neededBy);
    if (Number.isNaN(d.getTime())) {
      return res.status(400).json({ message: 'Invalid neededBy date' });
    }
    parsedNeededBy = d;
  }
  const qty = quantity === undefined || quantity === null || quantity === '' ? 1 : Number(quantity);
  if (!Number.isFinite(qty) || qty < 1) {
    return res.status(400).json({ message: 'quantity must be at least 1' });
  }

  const isBlind = blind === true;
  const shouldWatch = watch === false ? false : true;
  if (isBlind) {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentCount = await Request.countDocuments({
      requester: req.user._id,
      blind: true,
      createdAt: { $gte: oneHourAgo },
    });
    if (recentCount >= BLIND_REQUEST_LIMIT_PER_HOUR) {
      return res.status(429).json({
        message: 'Rate limit reached: you can create at most 6 anonymous requests per hour. Please try again later.',
      });
    }
  }

  const request = await Request.create({
    requester: req.user._id,
    partName,
    partNumber,
    quantity: Math.floor(qty),
    urgency,
    neededBy: parsedNeededBy,
    note,
    blind: isBlind,
    watch: shouldWatch,
  });

  if (isBlind) {
    await routeBlindRequest(request, req.user);
  } else {
    // Fire-and-forget so notification latency never slows or fails request creation.
    void notifyMatchingHolders(request, req.user);
  }

  // Matches stay strictly public-only. Never expose blind parts or holder counts.
  const loc = req.user.location || {};
  const base = {
    lat: loc.lat,
    lng: loc.lng,
    radius: 50,
    excludeOwner: req.user._id,
    visibility: 'public',
    limit: 5,
  };
  const byName = await searchParts({ ...base, q: partName });
  const byNumber = partNumber ? await searchParts({ ...base, q: partNumber }) : [];
  const seen = new Set();
  const matches = [...byNumber, ...byName]
    .filter((m) => !seen.has(String(m._id)) && seen.add(String(m._id)))
    .slice(0, 5);

  if (isBlind) {
    return res.status(201).json({ request, matches, anonymous: true });
  }
  return res.status(201).json({ request, matches });
});

router.get('/mine', protect, async (req, res) => {
  const requests = await Request.find({ requester: req.user._id }).sort({ createdAt: -1 }).lean();
  const counts = await Response.aggregate([
    { $match: { request: { $in: requests.map((r) => r._id) } } },
    { $group: { _id: '$request', n: { $sum: 1 } } },
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.n]));

  const blindIds = requests.filter((r) => r.blind).map((r) => r._id);
  const offerMap = new Map();
  if (blindIds.length > 0) {
    const offerCounts = await BlindMatch.aggregate([
      { $match: { request: { $in: blindIds }, status: { $in: VISIBLE_OFFER_STATUSES } } },
      { $group: { _id: '$request', n: { $sum: 1 } } },
    ]);
    for (const c of offerCounts) {
      offerMap.set(String(c._id), c.n);
    }
  }

  res.json(
    requests.map((r) => ({
      ...r,
      responseCount: map.get(String(r._id)) || 0,
      ...(r.blind ? { offerCount: offerMap.get(String(r._id)) || 0 } : {}),
    }))
  );
});

// Open public requests from other businesses within ?radius= km (default 50) of the logged-in user.
router.get('/nearby', protect, async (req, res) => {
  const rawRadius = req.query.radius;
  const parsedRadius =
    rawRadius !== undefined && String(rawRadius).trim() !== '' ? Number(rawRadius) : 50;
  const radius = Number.isFinite(parsedRadius) && parsedRadius >= 0 ? parsedRadius : 50;
  const me = req.user.location;
  const open = await Request.find({
    status: 'open',
    blind: { $ne: true },
    requester: { $ne: req.user._id },
  })
    .populate('requester', PUBLIC_USER)
    .sort({ createdAt: -1 })
    .lean();
  const mine = await Response.find({ supplier: req.user._id, request: { $in: open.map((r) => r._id) } }).lean();
  const responded = new Set(mine.map((m) => String(m.request)));

  let list = open.map((r) => ({
    ...r,
    distanceKm:
      hasCoords(me) && hasCoords(r.requester?.location)
        ? Math.round(haversineKm(me.lat, me.lng, r.requester.location.lat, r.requester.location.lng) * 10) / 10
        : null,
    alreadyResponded: responded.has(String(r._id)),
  }));
  if (hasCoords(me) && radius > 0) list = list.filter((r) => r.distanceKm === null || r.distanceKm <= radius);
  list.sort((a, b) => URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency] || new Date(b.createdAt) - new Date(a.createdAt));
  res.json(list);
});

// Requester sees all responses (with supplier contact). Others only see their own.
// Anonymous (blind) requests are never visible to anyone except their owner.
router.get('/:id', protect, async (req, res) => {
  const request = await Request.findById(req.params.id).populate('requester', PUBLIC_USER).lean();
  if (!request) return res.status(404).json({ message: 'Request not found' });
  const isOwner = String(request.requester._id) === String(req.user._id);
  if (request.blind && !isOwner) {
    return res.status(404).json({ message: 'Request not found' });
  }
  const filter = isOwner ? { request: request._id } : { request: request._id, supplier: req.user._id };
  const responses = await Response.find(filter)
    .populate('supplier', PUBLIC_USER)
    .populate('part', 'name partNumber quantity condition price')
    .sort({ createdAt: 1 })
    .lean();
  res.json({ request, responses });
});

// Supplier taps "I have it". Anonymous requests cannot be responded to here.
router.post('/:id/respond', protect, async (req, res) => {
  const request = await Request.findById(req.params.id);
  if (!request || request.blind) return res.status(404).json({ message: 'Request not found' });
  if (String(request.requester) === String(req.user._id)) {
    return res.status(400).json({ message: 'You cannot respond to your own request' });
  }
  if (!['open', 'matched'].includes(request.status)) {
    return res.status(400).json({ message: 'This request is closed' });
  }
  if (await Response.findOne({ request: request._id, supplier: req.user._id })) {
    return res.status(409).json({ message: 'You already responded to this request' });
  }
  const { partId, note, price } = req.body || {};
  let validPartId = null;
  if (partId !== undefined && partId !== null && String(partId).trim() !== '') {
    if (!mongoose.isValidObjectId(partId)) {
      return res.status(400).json({ message: 'Invalid partId' });
    }
    const ownPart = await Part.findOne({ _id: partId, owner: req.user._id }).select('_id visibility');
    if (!ownPart) {
      return res.status(400).json({ message: 'Linked part must belong to your own inventory' });
    }
    if (ownPart.visibility === 'blind') {
      return res.status(400).json({ message: 'Private parts cannot be linked to public requests' });
    }
    validPartId = ownPart._id;
  }

  let validPrice = null;
  if (price !== undefined && price !== null && String(price).trim() !== '') {
    const pNum = Number(price);
    if (!Number.isFinite(pNum) || pNum < 0) {
      return res.status(400).json({ message: 'price must be a non-negative number' });
    }
    validPrice = pNum > 0 ? pNum : null;
  }

  const response = await Response.create({
    request: request._id,
    supplier: req.user._id,
    part: validPartId,
    note: note ? String(note).trim() : '',
    price: validPrice,
  });

  void createNotification({
    user: request.requester,
    type: 'response_received',
    title: `New response for ${request.partName}`,
    body: `${req.user.businessName} responded "I have it"${validPrice ? ` (₹${validPrice})` : ''}.`,
    link: `/requests/${request._id}`,
    data: { requestId: request._id },
    dedupeKey: `resp:${response._id}`,
  });

  res.status(201).json(response);
});

// Requester updates status: open | matched | fulfilled | cancelled
router.patch('/:id/status', protect, async (req, res) => {
  const { status } = req.body || {};
  if (!['open', 'matched', 'fulfilled', 'cancelled'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  const request = await Request.findOne({ _id: req.params.id, requester: req.user._id });
  if (!request) return res.status(404).json({ message: 'Request not found' });
  request.status = status;
  request.fulfilledAt = status === 'fulfilled' ? new Date() : null;
  await request.save();
  res.json(request);
});

export default router;
