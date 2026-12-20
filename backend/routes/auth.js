import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = Router();
const sign = (user) => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

router.post('/register', async (req, res) => {
  const { name, businessName, email, password, role, phone, area, lat, lng } = req.body;
  if (!name || !businessName || !email || !password || !role || !phone) {
    return res.status(400).json({ message: 'name, businessName, email, password, role and phone are required' });
  }
  if (!['factory', 'supplier'].includes(role)) {
    return res.status(400).json({ message: 'role must be factory or supplier' });
  }
  if (await User.findOne({ email: email.toLowerCase() })) {
    return res.status(409).json({ message: 'Email already registered' });
  }
  const user = await User.create({
    name, businessName, email, role, phone, area,
    passwordHash: await bcrypt.hash(password, 10),
    location: lat != null && lng != null ? { lat: Number(lat), lng: Number(lng) } : undefined,
  });
  res.status(201).json({ token: sign(user), user });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || '').toLowerCase() });
  if (!user || !(await bcrypt.compare(String(password || ''), user.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  res.json({ token: sign(user), user });
});

router.get('/me', protect, (req, res) => res.json({ user: req.user }));

export default router;
