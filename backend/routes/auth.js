import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = Router();
const sign = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseOptionalCoords(lat, lng) {
  const latEmpty = lat === undefined || lat === null || String(lat).trim() === '';
  const lngEmpty = lng === undefined || lng === null || String(lng).trim() === '';
  if (latEmpty && lngEmpty) return { ok: true, location: undefined };
  if (latEmpty || lngEmpty) {
    return { ok: false, message: 'Provide both lat and lng, or leave both blank' };
  }
  const latNum = Number(lat);
  const lngNum = Number(lng);
  if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
    return { ok: false, message: 'lat must be a number between -90 and 90' };
  }
  if (!Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
    return { ok: false, message: 'lng must be a number between -180 and 180' };
  }
  return { ok: true, location: { lat: latNum, lng: lngNum } };
}

router.post('/register', async (req, res) => {
  const { name, businessName, email, password, role, phone, area, lat, lng } = req.body || {};
  if (!name || !businessName || !email || !password || !role || !phone) {
    return res.status(400).json({ message: 'name, businessName, email, password, role and phone are required' });
  }
  const cleanEmail = String(email).trim().toLowerCase();
  if (!EMAIL_RE.test(cleanEmail)) {
    return res.status(400).json({ message: 'Please provide a valid email address' });
  }
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ message: 'password must be at least 6 characters' });
  }
  if (!['factory', 'supplier'].includes(role)) {
    return res.status(400).json({ message: 'role must be factory or supplier' });
  }
  if (String(phone).replace(/\D/g, '').length < 10) {
    return res.status(400).json({ message: 'Please provide a valid phone number (at least 10 digits)' });
  }
  const coords = parseOptionalCoords(lat, lng);
  if (!coords.ok) {
    return res.status(400).json({ message: coords.message });
  }
  if (await User.findOne({ email: cleanEmail })) {
    return res.status(409).json({ message: 'Email already registered' });
  }
  const user = await User.create({
    name,
    businessName,
    email: cleanEmail,
    role,
    phone,
    area: area ? String(area).trim() : '',
    passwordHash: await bcrypt.hash(password, 10),
    location: coords.location,
  });
  res.status(201).json({ token: sign(user), user });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: String(email || '').trim().toLowerCase() });
  if (!user || !(await bcrypt.compare(String(password || ''), user.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  res.json({ token: sign(user), user });
});

router.get('/me', protect, (req, res) => res.json({ user: req.user }));

export default router;
