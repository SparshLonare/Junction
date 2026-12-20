import jwt from 'jsonwebtoken';
import User from '../models/User.js';

async function loadUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    return await User.findById(id);
  } catch {
    return null;
  }
}

export async function protect(req, res, next) {
  const user = await loadUser(req);
  if (!user) return res.status(401).json({ message: 'Not authorised, please log in' });
  req.user = user;
  next();
}

export async function optionalAuth(req, res, next) {
  req.user = await loadUser(req);
  next();
}
