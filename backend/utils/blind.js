import crypto from 'node:crypto';
import BlindMatch from '../models/BlindMatch.js';
import { searchParts } from './search.js';
import { createNotification } from './notify.js';

export function distanceBand(distanceKm) {
  if (distanceKm === null || distanceKm === undefined || !Number.isFinite(Number(distanceKm))) {
    return 'Nearby';
  }
  const d = Number(distanceKm);
  if (d < 5) return 'Under 5 km';
  if (d < 15) return '5-15 km';
  if (d < 30) return '15-30 km';
  return '30+ km';
}

export function generateHolderAlias(usedAliases = new Set()) {
  for (let i = 0; i < 20; i += 1) {
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const alias = `Holder-${suffix}`;
    if (!usedAliases.has(alias)) {
      usedAliases.add(alias);
      return alias;
    }
  }
  const fallback = `Holder-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  usedAliases.add(fallback);
  return fallback;
}

export function generateSixDigitCode() {
  return String(crypto.randomInt(100000, 1000000));
}

/**
 * Internally routes an anonymous request to matching blind-stock holders within 50 km.
 * Intentionally returns nothing so callers cannot accidentally leak holder counts or identities.
 */
export async function routeBlindRequest(request, requester) {
  const loc = requester?.location || {};
  const base = {
    lat: loc.lat,
    lng: loc.lng,
    radius: 50,
    excludeOwner: requester._id,
    includePhone: false,
    visibility: 'blind',
    limit: 50,
  };

  const byName = await searchParts({ ...base, q: request.partName });
  const byNumber = request.partNumber ? await searchParts({ ...base, q: request.partNumber }) : [];

  const bestByHolder = new Map();
  for (const m of [...byNumber, ...byName]) {
    const holderId = m?.supplier?._id ? String(m.supplier._id) : '';
    if (!holderId || holderId === String(requester._id)) continue;
    if (!(Number.isFinite(m.score) && m.score <= 0.4) || !(m.quantity > 0)) continue;

    const current = bestByHolder.get(holderId);
    if (!current) {
      bestByHolder.set(holderId, m);
      continue;
    }
    const betterScore = m.score < current.score;
    const sameScore = m.score === current.score;
    const mCovers = m.quantity >= request.quantity ? 1 : 0;
    const curCovers = current.quantity >= request.quantity ? 1 : 0;
    if (betterScore || (sameScore && (mCovers > curCovers || (mCovers === curCovers && m.quantity > current.quantity)))) {
      bestByHolder.set(holderId, m);
    }
  }

  if (bestByHolder.size === 0) return;

  const usedAliases = new Set();
  const docs = [];
  for (const [holderId, m] of bestByHolder.entries()) {
    docs.push({
      request: request._id,
      holder: holderId,
      part: m._id,
      alias: generateHolderAlias(usedAliases),
      distanceKm: m.distanceKm ?? null,
      status: 'invited',
      condition: ['new', 'used', 'refurbished'].includes(m.condition) ? m.condition : 'new',
    });
  }

  let inserted = [];
  try {
    inserted = await BlindMatch.insertMany(docs, { ordered: false });
  } catch (err) {
    // Ignore duplicate key errors from concurrent routing attempts.
    if (err?.insertedDocs && Array.isArray(err.insertedDocs)) {
      inserted = err.insertedDocs;
    }
    if (err?.code !== 11000 && err?.writeErrors?.some((we) => we.code !== 11000)) {
      throw err;
    }
  }

  // Notify each newly invited holder without exposing any requester details.
  await Promise.allSettled(
    inserted.map((doc) =>
      createNotification({
        user: doc.holder,
        type: 'blind_invite',
        title: 'New blind invite',
        body: 'An anonymous request matches your private stock',
        link: '/blind/invites',
        data: { matchId: doc._id },
        dedupeKey: `blindinv:${request._id}:${doc.holder}`,
      })
    )
  );
}
