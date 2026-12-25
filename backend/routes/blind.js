import { Router } from 'express';
import mongoose from 'mongoose';
import BlindMatch from '../models/BlindMatch.js';
import Request from '../models/Request.js';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
import { distanceBand, generateSixDigitCode } from '../utils/blind.js';
import { createNotification } from '../utils/notify.js';

const router = Router();
const URGENCY_RANK = { critical: 0, high: 1, medium: 2, low: 3 };
const ACCEPTED_STATES = ['accepted', 'dropped', 'completed'];
const VISIBLE_OFFER_STATES = ['offered', 'accepted', 'dropped', 'completed'];
const SIX_DIGIT_RE = /^\d{6}$/;

router.use(protect);

function formatHub(hub) {
  if (!hub) return null;
  return {
    _id: hub._id,
    businessName: hub.businessName,
    area: hub.area || '',
    location: hub.location || null,
    phone: hub.phone || '',
  };
}

function formatInviteForHolder(match) {
  const showHub = ACCEPTED_STATES.includes(match.status);
  const reqDoc = match.request;
  const partDoc = match.part;
  const hasOffer = Boolean(match.offeredAt);

  return {
    _id: match._id,
    status: match.status,
    distanceBand: distanceBand(match.distanceKm),
    request: reqDoc
      ? {
          _id: reqDoc._id,
          partName: reqDoc.partName,
          partNumber: reqDoc.partNumber || '',
          quantity: reqDoc.quantity,
          urgency: reqDoc.urgency,
          neededBy: reqDoc.neededBy || null,
          status: reqDoc.status,
        }
      : null,
    part: partDoc
      ? {
          _id: partDoc._id,
          name: partDoc.name,
          partNumber: partDoc.partNumber || '',
          quantity: partDoc.quantity,
        }
      : null,
    offer: hasOffer
      ? {
          price: match.price,
          quantity: match.quantity,
          condition: match.condition,
          note: match.note || '',
          offeredAt: match.offeredAt,
        }
      : null,
    ...(showHub && match.hub ? { hub: formatHub(match.hub) } : {}),
    ...(showHub && match.dropCode ? { dropCode: match.dropCode } : {}),
    acceptedAt: match.acceptedAt || null,
    droppedAt: match.droppedAt || null,
    completedAt: match.completedAt || null,
    createdAt: match.createdAt,
    updatedAt: match.updatedAt,
  };
}

function formatOfferForRequester(match) {
  const showHub = ACCEPTED_STATES.includes(match.status);
  return {
    _id: match._id,
    alias: match.alias,
    status: match.status,
    price: match.price,
    quantity: match.quantity,
    condition: match.condition,
    note: match.note || '',
    offeredAt: match.offeredAt || null,
    acceptedAt: match.acceptedAt || null,
    droppedAt: match.droppedAt || null,
    completedAt: match.completedAt || null,
    createdAt: match.createdAt,
    updatedAt: match.updatedAt,
    ...(showHub && match.hub ? { hub: formatHub(match.hub) } : {}),
    ...(showHub && match.pickupCode ? { pickupCode: match.pickupCode } : {}),
  };
}

function requireHub(req, res, next) {
  if (!req.user?.isHub) {
    return res.status(403).json({ message: 'Hub staff access required' });
  }
  return next();
}

async function generateUniqueHubCodes(hubId) {
  const active = await BlindMatch.find({
    hub: hubId,
    status: { $in: ['accepted', 'dropped'] },
  })
    .select('dropCode pickupCode')
    .lean();
  const used = new Set();
  for (const row of active) {
    if (row.dropCode) used.add(row.dropCode);
    if (row.pickupCode) used.add(row.pickupCode);
  }

  let dropCode = generateSixDigitCode();
  for (let i = 0; i < 30 && used.has(dropCode); i += 1) {
    dropCode = generateSixDigitCode();
  }
  used.add(dropCode);

  let pickupCode = generateSixDigitCode();
  for (let i = 0; i < 30 && used.has(pickupCode); i += 1) {
    pickupCode = generateSixDigitCode();
  }
  return { dropCode, pickupCode };
}

// List approved broker hubs for pickup/drop-off selection.
router.get('/hubs', async (req, res) => {
  const hubs = await User.find({ isHub: true })
    .select('_id businessName area location phone')
    .sort({ businessName: 1 })
    .lean();
  res.json(hubs.map(formatHub));
});

// ========================
// HOLDER SIDE
// ========================

router.get('/invites', async (req, res) => {
  const matches = await BlindMatch.find({ holder: req.user._id })
    .populate('request', '_id partName partNumber quantity urgency neededBy status')
    .populate('part', '_id name partNumber quantity condition')
    .populate('hub', '_id businessName area location phone')
    .lean();

  const valid = matches.filter((m) => m.request);
  valid.sort((a, b) => {
    const ua = URGENCY_RANK[a.request.urgency] ?? 9;
    const ub = URGENCY_RANK[b.request.urgency] ?? 9;
    if (ua !== ub) return ua - ub;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  res.json(valid.map(formatInviteForHolder));
});

router.post('/invites/:id/offer', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid id' });
  }
  const match = await BlindMatch.findOne({ _id: req.params.id, holder: req.user._id })
    .populate('request', '_id requester partName partNumber quantity urgency neededBy status')
    .populate('part', '_id name partNumber quantity condition')
    .populate('hub', '_id businessName area location phone');
  if (!match) {
    return res.status(404).json({ message: 'Invite not found' });
  }
  if (!['invited', 'offered'].includes(match.status)) {
    return res.status(400).json({ message: 'This invite can no longer be updated' });
  }
  if (!match.request || !['open', 'matched'].includes(match.request.status)) {
    return res.status(400).json({ message: 'This request is no longer accepting offers' });
  }
  if (!match.part || match.part.quantity < 1) {
    return res.status(400).json({ message: 'Your matching part is no longer in stock' });
  }

  const { price, quantity, note } = req.body || {};
  const priceNum = Number(price);
  if (price === undefined || price === null || String(price).trim() === '' || !Number.isFinite(priceNum) || priceNum <= 0) {
    return res.status(400).json({ message: 'price is required and must be greater than 0' });
  }

  const maxQty = Math.min(match.part.quantity, match.request.quantity);
  const qtyNum = Number(quantity);
  if (
    quantity === undefined ||
    quantity === null ||
    String(quantity).trim() === '' ||
    !Number.isInteger(qtyNum) ||
    qtyNum < 1 ||
    qtyNum > maxQty
  ) {
    return res.status(400).json({
      message: `quantity must be a whole number between 1 and ${maxQty}`,
    });
  }

  const cleanNote = note === undefined || note === null ? '' : String(note).trim();
  if (cleanNote.length > 300) {
    return res.status(400).json({ message: 'note must be 300 characters or fewer' });
  }

  match.price = Math.round(priceNum * 100) / 100;
  match.quantity = qtyNum;
  match.condition = ['new', 'used', 'refurbished'].includes(match.part.condition)
    ? match.part.condition
    : 'new';
  match.note = cleanNote;
  match.status = 'offered';
  match.offeredAt = new Date();
  await match.save();

  // Notify requester without revealing any holder identity, area, part id, or stock total.
  void createNotification({
    user: match.request.requester,
    type: 'offer_received',
    title: `New anonymous offer from ${match.alias}`,
    body: `Offer for ${match.request.partName}: qty ${match.quantity} at ₹${match.price}.`,
    link: `/requests/${match.request._id}/offers`,
    data: { requestId: match.request._id, matchId: match._id },
    dedupeKey: `offer:${match._id}:${match.offeredAt.getTime()}`,
  });

  res.json(formatInviteForHolder(match));
});

router.post('/invites/:id/decline', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid id' });
  }
  const match = await BlindMatch.findOne({ _id: req.params.id, holder: req.user._id })
    .populate('request', '_id requester partName partNumber quantity urgency neededBy status')
    .populate('part', '_id name partNumber quantity condition')
    .populate('hub', '_id businessName area location phone');
  if (!match) {
    return res.status(404).json({ message: 'Invite not found' });
  }
  if (!['invited', 'offered'].includes(match.status)) {
    return res.status(400).json({ message: 'This invite can no longer be declined' });
  }

  match.status = 'declined';
  await match.save();
  res.json(formatInviteForHolder(match));
});

// ========================
// REQUESTER SIDE
// ========================

router.get('/requests/:requestId/offers', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.requestId)) {
    return res.status(400).json({ message: 'Invalid id' });
  }
  const request = await Request.findOne({
    _id: req.params.requestId,
    requester: req.user._id,
    blind: true,
  })
    .select('_id partName partNumber quantity urgency status')
    .lean();
  if (!request) {
    return res.status(404).json({ message: 'Anonymous request not found' });
  }

  const offers = await BlindMatch.find({
    request: request._id,
    status: { $in: VISIBLE_OFFER_STATES },
  })
    .populate('hub', '_id businessName area location phone')
    .sort({ acceptedAt: -1, offeredAt: -1, createdAt: 1 })
    .lean();

  res.json({
    request: {
      _id: request._id,
      partName: request.partName,
      partNumber: request.partNumber || '',
      quantity: request.quantity,
      urgency: request.urgency,
      status: request.status,
    },
    offers: offers.map(formatOfferForRequester),
  });
});

router.post('/offers/:id/accept', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid id' });
  }
  const match = await BlindMatch.findById(req.params.id).populate(
    'request',
    '_id requester partName partNumber quantity urgency status blind'
  );
  if (
    !match ||
    !match.request ||
    !match.request.blind ||
    String(match.request.requester) !== String(req.user._id)
  ) {
    return res.status(404).json({ message: 'Offer not found' });
  }
  if (match.status !== 'offered') {
    return res.status(400).json({ message: 'Only active offers can be accepted' });
  }
  if (!['open', 'matched'].includes(match.request.status)) {
    return res.status(400).json({ message: 'This request is no longer open' });
  }

  const existingAccepted = await BlindMatch.findOne({
    request: match.request._id,
    _id: { $ne: match._id },
    status: { $in: ACCEPTED_STATES },
  }).select('_id');
  if (existingAccepted) {
    return res.status(409).json({ message: 'Another offer for this request has already been accepted' });
  }

  const { hubId } = req.body || {};
  if (!hubId || !mongoose.isValidObjectId(hubId)) {
    return res.status(400).json({ message: 'A valid hubId is required' });
  }
  const hub = await User.findOne({ _id: hubId, isHub: true })
    .select('_id businessName area location phone')
    .lean();
  if (!hub) {
    return res.status(400).json({ message: 'Selected hub was not found or is not an active hub' });
  }
  if (String(hub._id) === String(req.user._id) || String(hub._id) === String(match.holder)) {
    return res.status(400).json({ message: 'Pickup hub must be a neutral third party' });
  }

  const { dropCode, pickupCode } = await generateUniqueHubCodes(hub._id);
  const acceptedAt = new Date();

  const updated = await BlindMatch.findOneAndUpdate(
    { _id: match._id, status: 'offered' },
    {
      $set: {
        status: 'accepted',
        hub: hub._id,
        dropCode,
        pickupCode,
        acceptedAt,
      },
    },
    { new: true }
  ).lean();

  if (!updated) {
    return res.status(409).json({ message: 'This offer could not be accepted. Please refresh and try again.' });
  }

  const rejectedOffers = await BlindMatch.find({
    request: match.request._id,
    _id: { $ne: match._id },
    status: 'offered',
  })
    .select('_id holder')
    .lean();

  await Promise.all([
    Request.findByIdAndUpdate(match.request._id, { status: 'matched' }),
    BlindMatch.updateMany(
      {
        request: match.request._id,
        _id: { $ne: match._id },
        status: { $in: ['invited', 'offered'] },
      },
      { $set: { status: 'rejected' } }
    ),
  ]);

  // Notify accepted holder (no requester details, code stays inside Blind Invites page).
  void createNotification({
    user: match.holder,
    type: 'offer_accepted',
    title: 'Your anonymous offer was accepted',
    body: `Drop off at ${hub.businessName}. Your drop-off code is on your Blind Invites page.`,
    link: '/blind/invites',
    data: { matchId: match._id },
    dedupeKey: `accept:${match._id}`,
  });

  // Notify holders whose competing offers were rejected.
  for (const r of rejectedOffers) {
    void createNotification({
      user: r.holder,
      type: 'offer_rejected',
      title: 'Anonymous offer not selected',
      body: 'Another offer was selected for the anonymous request.',
      link: '/blind/invites',
      data: { matchId: r._id },
      dedupeKey: `reject:${r._id}`,
    });
  }

  res.json({
    offer: formatOfferForRequester({ ...updated, hub }),
    request: {
      _id: match.request._id,
      partName: match.request.partName,
      partNumber: match.request.partNumber || '',
      quantity: match.request.quantity,
      urgency: match.request.urgency,
      status: 'matched',
    },
  });
});

// ========================
// HUB DESK
// ========================

router.get('/hub/parcels', requireHub, async (req, res) => {
  const parcels = await BlindMatch.find({
    hub: req.user._id,
    status: { $in: ['accepted', 'dropped'] },
  })
    .populate('request', 'partName')
    .sort({ updatedAt: -1 })
    .lean();

  res.json(
    parcels.map((p) => ({
      _id: p._id,
      partName: p.request?.partName || 'Part',
      quantity: p.quantity,
      status: p.status,
    }))
  );
});

router.post('/hub/drop', requireHub, async (req, res) => {
  const cleanCode = String(req.body?.code || '').trim();
  if (!SIX_DIGIT_RE.test(cleanCode)) {
    return res.status(400).json({ message: 'Enter a valid 6-digit drop-off code' });
  }

  const match = await BlindMatch.findOne({
    hub: req.user._id,
    status: 'accepted',
    dropCode: cleanCode,
  }).populate('request', 'partName requester');

  if (!match) {
    return res.status(404).json({ message: 'No pending drop-off found for that code' });
  }

  match.status = 'dropped';
  match.droppedAt = new Date();
  await match.save();

  if (match.request?.requester) {
    void createNotification({
      user: match.request.requester,
      type: 'part_at_hub',
      title: 'Your part is at the hub',
      body: `${match.request.partName} (qty ${match.quantity}) has been dropped off and is ready for pickup.`,
      link: `/requests/${match.request._id}/offers`,
      data: { requestId: match.request._id, matchId: match._id },
      dedupeKey: `drop:${match._id}`,
    });
  }

  res.json({
    partName: match.request?.partName || 'Part',
    quantity: match.quantity,
  });
});

router.post('/hub/pickup', requireHub, async (req, res) => {
  const cleanCode = String(req.body?.code || '').trim();
  if (!SIX_DIGIT_RE.test(cleanCode)) {
    return res.status(400).json({ message: 'Enter a valid 6-digit pickup code' });
  }

  const match = await BlindMatch.findOne({
    hub: req.user._id,
    status: 'dropped',
    pickupCode: cleanCode,
  }).populate('request', 'partName requester');

  if (!match) {
    return res.status(404).json({ message: 'No dropped-off parcel found for that pickup code' });
  }

  const now = new Date();
  match.status = 'completed';
  match.completedAt = now;
  await match.save();

  if (match.request?._id) {
    await Request.findByIdAndUpdate(match.request._id, {
      status: 'fulfilled',
      fulfilledAt: now,
    });
  }

  if (match.request?.requester) {
    void createNotification({
      user: match.request.requester,
      type: 'deal_completed',
      title: 'Anonymous exchange completed',
      body: `${match.request.partName} (qty ${match.quantity}) has been collected and your request is fulfilled.`,
      link: `/requests/${match.request._id}/offers`,
      data: { requestId: match.request._id, matchId: match._id },
      dedupeKey: `done:req:${match._id}`,
    });
  }
  void createNotification({
    user: match.holder,
    type: 'deal_completed',
    title: 'Anonymous exchange completed',
    body: `Your dropped-off parcel (qty ${match.quantity}) has been collected from the hub.`,
    link: '/blind/invites',
    data: { matchId: match._id },
    dedupeKey: `done:hold:${match._id}`,
  });

  res.json({
    partName: match.request?.partName || 'Part',
    quantity: match.quantity,
  });
});

export default router;
