import 'dotenv/config';
import dns from 'node:dns';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import partRoutes from './routes/parts.js';
import searchRoutes from './routes/search.js';
import requestRoutes from './routes/requests.js';
import blindRoutes from './routes/blind.js';
import notificationRoutes from './routes/notifications.js';
import statsRoutes from './routes/stats.js';
import { createRateLimiter, isOriginAllowed, securityHeaders } from './middleware/security.js';

if (process.env.USE_PUBLIC_DNS === 'true') {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}

const isProd = process.env.NODE_ENV === 'production';

// Validate required environment variables before booting.
const missingEnv = ['MONGODB_URI', 'JWT_SECRET'].filter((k) => !process.env[k]);
if (missingEnv.length > 0) {
  console.error(`Missing required environment variables: ${missingEnv.join(', ')}`);
  process.exit(1);
}
if (
  isProd &&
  (process.env.JWT_SECRET.length < 16 ||
    process.env.JWT_SECRET === 'change-this-to-any-long-random-string')
) {
  console.warn('WARNING: JWT_SECRET looks weak. Use a long random secret in production.');
}

const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

if (isProd && allowedOrigins.length === 0) {
  console.warn(
    'WARNING: CORS_ORIGINS is not set in production. Browser requests from external origins will be blocked.'
  );
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(securityHeaders);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.length > 0) {
        if (isOriginAllowed(origin, allowedOrigins)) return callback(null, true);
        const err = new Error('Origin not allowed by CORS');
        err.status = 403;
        return callback(err);
      }
      // Local dev convenience when CORS_ORIGINS is unset
      if (!isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
      const err = new Error('Origin not allowed by CORS');
      err.status = 403;
      return callback(err);
    },
  })
);

app.use(express.json({ limit: '100kb' }));

const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 300,
  message: 'Too many API requests, please slow down.',
  skip: (req) => req.path === '/health',
});
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many login or signup attempts. Please try again in 15 minutes.',
});
const uploadLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many stock uploads. Please try again shortly.',
});

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/parts/upload', uploadLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/parts', partRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/blind', blindRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/stats', statsRoutes);

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

app.use((err, req, res, next) => {
  console.error(err);

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid id' });
  }
  if (err.name === 'ValidationError') {
    const first = Object.values(err.errors || {})[0];
    return res.status(400).json({ message: first?.message || 'Validation failed' });
  }
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ message: 'File is too large. Maximum size is 5 MB.' });
    }
    return res.status(400).json({ message: err.message || 'File upload error' });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0];
    if (field === 'email') return res.status(409).json({ message: 'Email already registered' });
    return res.status(409).json({ message: 'Duplicate entry already exists' });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Invalid JSON payload' });
  }

  const status = err.status || 500;
  const message =
    status >= 500 && isProd ? 'Internal server error' : err.message || 'Server error';
  return res.status(status).json({ message });
});

const PORT = Number(process.env.PORT) || 5000;
let server;

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('MongoDB connected');
    server = app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
  })
  .catch((e) => {
    console.error('MongoDB connection failed:', e.message);
    process.exit(1);
  });

const shutdown = (signal) => {
  console.log(`${signal} received, shutting down gracefully...`);
  const finish = () => {
    mongoose
      .disconnect()
      .catch(() => {})
      .finally(() => process.exit(0));
  };
  if (server) {
    server.close(finish);
    setTimeout(() => process.exit(1), 10_000).unref();
  } else {
    finish();
  }
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
