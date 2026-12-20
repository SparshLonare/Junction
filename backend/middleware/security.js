/**
 * Lightweight zero-dependency security headers and in-memory rate limiting.
 */

export function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

export function createRateLimiter({ windowMs, max, message, skip }) {
  const hits = new Map();

  // Periodically prune expired entries so memory stays bounded.
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (now >= entry.resetAt) hits.delete(key);
    }
  }, Math.max(windowMs, 60_000));
  if (typeof timer.unref === 'function') timer.unref();

  return (req, res, next) => {
    if (skip && skip(req)) return next();
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    let entry = hits.get(key);
    if (!entry || now >= entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;

    const remaining = Math.max(0, max - entry.count);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)));

    if (entry.count > max) {
      return res.status(429).json({
        message: message || 'Too many requests, please try again later.',
      });
    }
    return next();
  };
}

/**
 * Check whether an Origin header matches any configured allowed origin pattern.
 * Supports exact origins (e.g., https://partfinder.vercel.app) and wildcard subdomains
 * (e.g., https://*.vercel.app).
 */
export function isOriginAllowed(origin, allowedPatterns) {
  if (!origin) return true; // Health checks, curl, server-to-server requests
  if (allowedPatterns.includes('*')) return true;

  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }

  for (const pattern of allowedPatterns) {
    if (pattern === origin) return true;
    if (pattern.includes('*.')) {
      const match = pattern.match(/^(https?:\/\/)\*\.(.+)$/);
      if (match) {
        const [, proto, domain] = match;
        if (
          parsed.protocol + '//' === proto &&
          parsed.hostname.endsWith(`.${domain}`)
        ) {
          return true;
        }
      }
    }
  }
  return false;
}
