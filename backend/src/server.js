import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import bcrypt from 'bcryptjs';
import User from './models/User.js';

const PORT = process.env.PORT || 5001;

async function ensureAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;

  const existing = await User.findOne({ email }).select('+password');
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save();
    }
    return;
  }

  await User.create({
    name: 'Administrator',
    email,
    password: await bcrypt.hash(password, 12),
    role: 'admin'
  });
  console.log(`Admin account ready: ${email}`);
}

async function startServer() {
  try {
    if (process.env.MONGODB_URI) {
      await connectDB();
      await ensureAdmin();
    } else {
      console.log('MongoDB URI not set; using persistent JSON file storage');
    }
    app.listen(PORT, () => {
      console.log(`Park backend server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
