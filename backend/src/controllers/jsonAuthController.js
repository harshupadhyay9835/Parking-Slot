import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createId, jsonDb } from '../config/jsonDb.js';

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

function signToken(user) {
  return jwt.sign(
    { role: user.role },
    process.env.JWT_SECRET || 'park-development-secret',
    { subject: user.id, expiresIn: '7d' }
  );
}

export async function registerJson(req, res) {
  const { name, email, password } = req.body || {};
  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
  }

  const db = jsonDb();
  const data = db.read();
  const normalizedEmail = email.trim().toLowerCase();
  if (data.users.some((user) => user.email === normalizedEmail)) {
    return res.status(409).json({ success: false, message: 'Email is already registered' });
  }

  const user = {
    id: createId(),
    name: name.trim(),
    email: normalizedEmail,
    password: await bcrypt.hash(password, 12),
    role: 'user',
    createdAt: new Date().toISOString()
  };
  data.users.push(user);
  db.write(data);

  res.status(201).json({
    success: true,
    data: { token: signToken(user), user: publicUser(user) }
  });
}

export async function loginJson(req, res) {
  const { email, password } = req.body || {};
  if (!email?.trim() || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  const user = jsonDb().read().users.find(
    (item) => item.email === email.trim().toLowerCase()
  );
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  res.status(200).json({
    success: true,
    data: { token: signToken(user), user: publicUser(user) }
  });
}

export function getMeJson(req, res) {
  res.status(200).json({ success: true, data: publicUser(req.user) });
}
