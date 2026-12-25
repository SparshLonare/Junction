import Fuse from 'fuse.js';
import Notification from '../models/Notification.js';
import Request from '../models/Request.js';
import BlindMatch from '../models/BlindMatch.js';
import { norm, searchParts } from './search.js';
import { haversineKm, hasCoords } from './geo.js';
import { generateHolderAlias } from './blind.js';

const WATCH_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Create an in-app notification safely.
 * Ignores duplicate dedupeKey errors and never throws so primary workflows cannot fail.
 */
export async function createNotification({ user, type, title, body = '', link = '', data, dedupeKey }) {
  try {
    if (!user || !type || !title) return null;
    const doc = {
      user,
      type,
      title: String(title).trim().slice(0, 160),
      body: String(body || '').trim().slice(0, 500),
      link: String(link || '').trim().slice(0, 240),
      data: {},
    };
    if (data?.requestId) doc.data.requestId = data.requestId;
    if (data?.matchId) doc.data.matchId = data.matchId;
    if (dedupeKey && String(dedupeKey).trim()) {
      doc.dedupeKey = String(dedupeKey).trim();
    }
    return await Notification.create(doc);
  } catch (err) {
    if (err?.code === 11000) return null;
    console.error('Notification creation failed:', err?.message || err);
    return null;
  }
}

/**
 * Notify nearby public-stock holders when a NON-blind request is posted.
 */
export async function notifyMatchingHolders(request, requester) {
  try {
    if (!request || request.blind) return;
    const loc = requester?.location || {};
    const base = {
      lat: loc.lat,
      lng: loc.lng,
      radius: 50,
      excludeOwner: requester._id,
      includePhone: false,
      visibility: 'public',
      limit: 50,
    };

    const byName = await searchParts({ ...base, q: request.partName });
    const byNumber = request.partNumber ? await searchParts({ ...base, q: request.partNumber }) : [];

    const bestByOwner = new Map();
    for (const m of [...byNumber, ...byName]) {
      const ownerId = m?.supplier?._id ? String(m.supplier._id) : '';
      if (!ownerId || ownerId === String(requester._id)) continue;
      if (!(Number.isFinite(m.score) && m.score <= 0.4) || !(m.quantity > 0)) continue;

      const current = bestByOwner.get(ownerId);
      if (!current || m.score < current.score) {
        bestByOwner.set(ownerId, m);
      }
    }

    const jobs = [];
    for (const [ownerId, m] of bestByOwner.entries()) {
      jobs.push(
        createNotification({
          user: ownerId,
          type: 'request_match',
          title: `Request matches your stock: ${request.partName}`,
          body: `Urgency: ${request.urgency} · Qty needed: ${request.quantity} (matches "${m.name}").`,
          link: `/requests/${request._id}`,
          data: { requestId: request._id },
          dedupeKey: `match:${request._id}:${ownerId}`,
        })
      );
    }
    await Promise.allSettled(jobs);
  } catch (err) {
    console.error('notifyMatchingHolders failed:', err?.message || err);
  }
}

function matchPartToRequests(part, requests) {
  const indexed = requests.map((r) => ({
    ...r,
    pn: norm(r.partNumber),
  }));
  const partName = String(part.name || '').trim();
  const partNumber = String(part.partNumber || '').trim();
  const partPn = norm(partNumber);

  const fuse = new Fuse(indexed, {
    keys: [
      { name: 'partName', weight: 0.6 },
      { name: 'partNumber', weight: 0.3 },
      { name: 'pn', weight: 0.3 },
    ],
    threshold: 0.4,
    ignoreLocation: true,
    includeScore: true,
  });

  const bestScore = new Map();
  const record = (reqId, score) => {
    const id = String(reqId);
    const prev = bestScore.get(id);
    if (prev === undefined || score < prev) bestScore.set(id, score);
  };

  const runText = (text) => {
    if (!text) return;
    for (const hit of fuse.search(text)) {
      if (Number.isFinite(hit.score) && hit.score <= 0.4) {
        record(hit.item._id, hit.score);
      }
    }
  };

  runText(partName);
  runText(partNumber);

  // Normalized part-number containment check (e.g., "6204-2RS" <-> "62042rs").
  if (partPn.length >= 3) {
    for (const r of indexed) {
      if (r.pn && r.pn.length >= 3 && (r.pn.includes(partPn) || partPn.includes(r.pn))) {
        record(r._id, 0);
      }
    }
  }

  // Fallback: check individual tokens from partName against request partName/partNumber
  // so shorthand like "Bearing 6204 2RS" still catches "6204 bearing".
  const tokens = partName.split(/\s+/).filter((t) => t.length >= 2);
  if (tokens.length > 1) {
    for (const r of indexed) {
      if (bestScore.has(String(r._id))) continue;
      let matched = 0;
      let totalScore = 0;
      const singleFuse = new Fuse([r], {
        keys: [
          { name: 'partName', weight: 0.6 },
          { name: 'partNumber', weight: 0.3 },
          { name: 'pn', weight: 0.3 },
        ],
        threshold: 0.4,
        ignoreLocation: true,
        includeScore: true,
      });
      for (const tok of tokens) {
        const nt = norm(tok);
        if (nt.length >= 3 && r.pn && r.pn.includes(nt)) {
          matched += 1;
          continue;
        }
        const res = singleFuse.search(tok);
        if (res.length > 0 && Number.isFinite(res[0].score) && res[0].score <= 0.4) {
          matched += 1;
          totalScore += res[0].score;
        }
      }
      if (matched >= Math.min(2, tokens.length)) {
        const avg = totalScore / matched;
        if (avg <= 0.4) record(r._id, Math.round(avg * 100) / 100);
      }
    }
  }

  return indexed.filter((r) => bestScore.has(String(r._id)));
}

/**
 * Watch-mode alerts when a part with quantity > 0 is added, uploaded, or restocked (0 -> >0).
 * Privacy rule: BLIND parts NEVER notify any requester. For blind requests, a BlindMatch invite
 * is created for the holder (if none exists) and only the holder receives 'blind_invite'.
 */
export async function notifyWatchersForPart(part, owner) {
  try {
    if (!part || !owner || !(Number(part.quantity) > 0)) return;
    const ownerId = owner._id;
    const ownerLoc = owner.location;
    const useOwnerGeo = hasCoords(ownerLoc);
    const sevenDaysAgo = new Date(Date.now() - WATCH_WINDOW_MS);

    const openRequests = await Request.find({
      status: 'open',
      watch: { $ne: false },
      createdAt: { $gte: sevenDaysAgo },
      requester: { $ne: ownerId },
    })
      .populate('requester', '_id location')
      .lean();

    if (openRequests.length === 0) return;

    const inRange = [];
    for (const r of openRequests) {
      if (!r.requester) continue;
      let distanceKm = null;
      if (useOwnerGeo && hasCoords(r.requester.location)) {
        distanceKm =
          Math.round(
            haversineKm(
              ownerLoc.lat,
              ownerLoc.lng,
              r.requester.location.lat,
              r.requester.location.lng
            ) * 10
          ) / 10;
        if (distanceKm > 50) continue;
      }
      inRange.push({ ...r, _distanceKm: distanceKm });
    }

    if (inRange.length === 0) return;

    const matched = matchPartToRequests(part, inRange);
    if (matched.length === 0) return;

    const isBlindPart = part.visibility === 'blind';

    for (const req of matched) {
      if (isBlindPart) {
        // Blind parts must NEVER notify non-blind requesters or any requester directly.
        if (!req.blind) continue;
        const existing = await BlindMatch.findOne({
          request: req._id,
          holder: ownerId,
        })
          .select('_id')
          .lean();
        if (existing) continue;

        const existingAliases = await BlindMatch.find({ request: req._id })
          .select('alias')
          .lean();
        const usedAliases = new Set(existingAliases.map((m) => m.alias));
        const alias = generateHolderAlias(usedAliases);

        let createdMatch = null;
        try {
          createdMatch = await BlindMatch.create({
            request: req._id,
            holder: ownerId,
            part: part._id,
            alias,
            distanceKm: req._distanceKm ?? null,
            status: 'invited',
            condition: ['new', 'used', 'refurbished'].includes(part.condition)
              ? part.condition
              : 'new',
          });
        } catch (err) {
          if (err?.code === 11000) continue;
          console.error('Watch-mode BlindMatch create failed:', err?.message || err);
          continue;
        }

        await createNotification({
          user: ownerId,
          type: 'blind_invite',
          title: 'New blind invite',
          body: 'An anonymous request matches your private stock',
          link: '/blind/invites',
          data: { matchId: createdMatch._id },
          dedupeKey: `blindinv:${req._id}:${ownerId}`,
        });
      } else {
        const distText =
          req._distanceKm !== null ? ` (${req._distanceKm.toFixed(1)} km away)` : ' nearby';
        await createNotification({
          user: req.requester._id,
          type: 'part_available',
          title: 'A matching part was just listed',
          body: `${part.name} (qty ${part.quantity}) is now available${distText}.`,
          link: `/requests/${req._id}`,
          data: { requestId: req._id },
          dedupeKey: `avail:${req._id}:${part._id}`,
        });
      }
    }
  } catch (err) {
    console.error('notifyWatchersForPart failed:', err?.message || err);
  }
}
