import { Router } from 'express';
import { optionalAuth } from '../middleware/auth.js';
import { searchParts } from '../utils/search.js';

const router = Router();

function parseOptionalNumber(val) {
  if (val === undefined || val === null || String(val).trim() === '') return undefined;
  const n = Number(val);
  return Number.isFinite(n) ? n : undefined;
}

// GET /api/search?q=bearing 6204&lat=21.147&lng=79.086&radius=50&area=Sitabuldi
// lat/lng default to the logged-in user's location. radius=0 means no limit.
// area (optional) filters by supplier area/locality (case-insensitive substring match).
router.get('/', optionalAuth, async (req, res) => {
  const { q, lat, lng, radius, area } = req.query;
  const loc = req.user?.location;
  const parsedRadius = parseOptionalNumber(radius);
  const includePhone = Boolean(req.user) || process.env.REQUIRE_AUTH_FOR_CONTACTS !== 'true';
  const results = await searchParts({
    q,
    lat: parseOptionalNumber(lat) ?? loc?.lat,
    lng: parseOptionalNumber(lng) ?? loc?.lng,
    radius: parsedRadius !== undefined && parsedRadius >= 0 ? parsedRadius : 50,
    area,
    includePhone,
  });
  res.json({ count: results.length, results });
});

export default router;
