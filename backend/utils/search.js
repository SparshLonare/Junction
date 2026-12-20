import Fuse from 'fuse.js';
import Part from '../models/Part.js';
import { haversineKm, hasCoords } from './geo.js';

export const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

// Fuzzy search over everyone's in-stock parts, sorted by relevance bucket then distance.
export async function searchParts({ q, lat, lng, radius = 50, area, excludeOwner, limit = 50 }) {
  const parts = await Part.find({ quantity: { $gt: 0 } })
    .populate('owner', 'businessName phone area location role')
    .lean();

  const origin = { lat: Number(lat), lng: Number(lng) };
  const useGeo = hasCoords(origin);
  const areaQuery = String(area || '').trim().toLowerCase();

  let items = parts
    .filter((p) => p.owner && (!excludeOwner || String(p.owner._id) !== String(excludeOwner)))
    .filter((p) => !areaQuery || String(p.owner.area || '').toLowerCase().includes(areaQuery))
    .map((p) => ({
      ...p,
      pn: norm(p.partNumber),
      distanceKm:
        useGeo && hasCoords(p.owner.location)
          ? Math.round(haversineKm(origin.lat, origin.lng, p.owner.location.lat, p.owner.location.lng) * 10) / 10
          : null,
    }));

  if (useGeo && radius > 0) {
    items = items.filter((p) => p.distanceKm === null || p.distanceKm <= radius);
  }

  let ranked;
  const query = String(q || '').trim();
  if (query) {
    const fuse = new Fuse(items, {
      keys: [
        { name: 'name', weight: 0.5 },
        { name: 'partNumber', weight: 0.3 },
        { name: 'pn', weight: 0.3 },
        { name: 'category', weight: 0.1 },
      ],
      threshold: 0.4,
      ignoreLocation: true,
      includeScore: true,
    });
    const run = (text) => {
      const hits = new Map(fuse.search(text).map((r) => [String(r.item._id), r.score]));
      const nt = norm(text);
      if (nt.length >= 3) {
        for (const it of items) if (it.pn && it.pn.includes(nt)) hits.set(String(it._id), 0);
      }
      return hits;
    };
    const whole = run(query);
    // Multi-word queries: also match word by word so "beairng 6204" still finds "6204 brg".
    const tokens = query.split(/\s+/).filter((t) => t.length >= 2);
    const tokenHits = tokens.length > 1 ? tokens.map(run) : [];
    ranked = [];
    for (const it of items) {
      const id = String(it._id);
      if (whole.has(id)) {
        ranked.push({ ...it, score: Math.round(whole.get(id) * 100) / 100, missing: 0 });
        continue;
      }
      const matched = tokenHits.filter((m) => m.has(id));
      if (matched.length) {
        const avg = matched.reduce((a, m) => a + m.get(id), 0) / matched.length;
        ranked.push({ ...it, score: Math.round(avg * 100) / 100, missing: tokens.length - matched.length });
      }
    }
  } else {
    ranked = items.map((it) => ({ ...it, score: 0, missing: 0 }));
  }

  ranked.sort((a, b) => {
    if (a.missing !== b.missing) return a.missing - b.missing;
    const ba = Math.round(a.score * 5);
    const bb = Math.round(b.score * 5);
    if (ba !== bb) return ba - bb;
    return (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9);
  });

  return ranked.slice(0, limit).map(({ pn, owner, ...p }) => ({
    _id: p._id,
    name: p.name,
    partNumber: p.partNumber,
    category: p.category,
    quantity: p.quantity,
    condition: p.condition,
    price: p.price,
    distanceKm: p.distanceKm,
    score: p.score,
    supplier: owner,
  }));
}
