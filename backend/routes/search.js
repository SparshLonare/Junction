import { Router } from 'express';
import { optionalAuth } from '../middleware/auth.js';
import { searchParts } from '../utils/search.js';

const router = Router();

// GET /api/search?q=bearing 6204&lat=21.147&lng=79.086&radius=50&area=Sitabuldi
// lat/lng default to the logged-in user's location. radius=0 means no limit.
// area (optional) filters by supplier area/locality (case-insensitive substring match).
router.get('/', optionalAuth, async (req, res) => {
  const { q, lat, lng, radius, area } = req.query;
  const loc = req.user?.location;
  const results = await searchParts({
    q,
    lat: lat ?? loc?.lat,
    lng: lng ?? loc?.lng,
    radius: radius !== undefined ? Number(radius) : 50,
    area,
  });
  res.json({ count: results.length, results });
});

export default router;
