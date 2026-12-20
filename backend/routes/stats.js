import { Router } from 'express';
import Request from '../models/Request.js';
import Response from '../models/Response.js';

const router = Router();

// Dashboard numbers. estimatedHoursSaved is an ESTIMATE against a baseline search time.
router.get('/', async (req, res) => {
  const baseline = Number(process.env.BASELINE_DOWNTIME_HOURS) || 48;
  const requests = await Request.find().lean();
  const responses = await Response.find().sort({ createdAt: 1 }).lean();

  const firstResponse = new Map();
  for (const r of responses) if (!firstResponse.has(String(r.request))) firstResponse.set(String(r.request), r.createdAt);

  const mins = [];
  let saved = 0;
  for (const r of requests) {
    const first = firstResponse.get(String(r._id));
    if (first) mins.push((new Date(first) - new Date(r.createdAt)) / 60000);
    if (r.status === 'fulfilled' && r.fulfilledAt) {
      const hrs = (new Date(r.fulfilledAt) - new Date(r.createdAt)) / 3600000;
      saved += Math.max(0, baseline - hrs);
    }
  }
  res.json({
    totalRequests: requests.length,
    openRequests: requests.filter((r) => r.status === 'open').length,
    fulfilledRequests: requests.filter((r) => r.status === 'fulfilled').length,
    avgFirstResponseMinutes: mins.length ? Math.round(mins.reduce((a, b) => a + b, 0) / mins.length) : null,
    estimatedHoursSaved: Math.round(saved),
    baselineHours: baseline,
  });
});

export default router;
