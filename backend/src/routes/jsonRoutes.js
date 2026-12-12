import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { createId, jsonDb } from '../config/jsonDb.js';
import { authenticateJson, authorizeJson } from '../middleware/jsonAuth.js';
import { getMeJson, loginJson, registerJson } from '../controllers/jsonAuthController.js';

export function ensureJsonAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;

  const db = jsonDb();
  const data = db.read();
  let admin = data.users.find((user) => user.email === email);
  if (!admin) {
    admin = {
      id: createId(),
      name: 'Administrator',
      email,
      password: bcrypt.hashSync(password, 12),
      role: 'admin',
      createdAt: new Date().toISOString()
    };
    data.users.push(admin);
  } else {
    admin.role = 'admin';
  }
  db.write(data);
}

export function jsonAuthRouter() {
  const router = Router();
  router.post('/register', registerJson);
  router.post('/login', loginJson);
  router.get('/me', authenticateJson, getMeJson);
  return router;
}

export function jsonSlotRouter() {
  const router = Router();
  router.use(authenticateJson);

  router.get('/', (req, res) => {
    const data = jsonDb().read();
    const status = req.query.status;
    const vehicleType = req.query.vehicleType;
    const slots = data.slots
      .filter((slot) => !status || slot.status === status)
      .filter((slot) => !vehicleType || slot.vehicleType === vehicleType)
      .sort((a, b) => a.slotNumber.localeCompare(b.slotNumber));
    res.status(200).json({ success: true, data: slots });
  });

  router.get('/:id', (req, res) => {
    const slot = jsonDb().read().slots.find((item) => item.id === req.params.id);
    if (!slot) return res.status(404).json({ success: false, message: 'Parking slot not found' });
    res.status(200).json({ success: true, data: slot });
  });

  router.post('/', authorizeJson('admin'), (req, res) => {
    const { slotNumber, vehicleType, status = 'Available' } = req.body || {};
    if (!slotNumber?.trim() || !vehicleType?.trim()) {
      return res.status(400).json({ success: false, message: 'slotNumber and vehicleType are required' });
    }
    if (!['Available', 'Occupied', 'Reserved'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid slot status' });
    }
    const db = jsonDb();
    const data = db.read();
    if (data.slots.some((slot) => slot.slotNumber.toLowerCase() === slotNumber.trim().toLowerCase())) {
      return res.status(409).json({ success: false, message: 'Parking slot already exists' });
    }
    const slot = {
      id: createId(),
      slotNumber: slotNumber.trim(),
      vehicleType: vehicleType.trim(),
      status,
      createdAt: new Date().toISOString()
    };
    data.slots.push(slot);
    db.write(data);
    res.status(201).json({ success: true, data: slot });
  });

  router.put('/:id', authorizeJson('admin'), (req, res) => {
    const db = jsonDb();
    const data = db.read();
    const slot = data.slots.find((item) => item.id === req.params.id);
    if (!slot) return res.status(404).json({ success: false, message: 'Parking slot not found' });
    if (req.body.slotNumber !== undefined) slot.slotNumber = req.body.slotNumber.trim();
    if (req.body.vehicleType !== undefined) slot.vehicleType = req.body.vehicleType.trim();
    if (req.body.status !== undefined) {
      if (!['Available', 'Occupied', 'Reserved'].includes(req.body.status)) {
        return res.status(400).json({ success: false, message: 'Invalid slot status' });
      }
      slot.status = req.body.status;
    }
    db.write(data);
    res.status(200).json({ success: true, data: slot });
  });

  router.delete('/:id', authorizeJson('admin'), (req, res) => {
    const db = jsonDb();
    const data = db.read();
    const slot = data.slots.find((item) => item.id === req.params.id);
    if (!slot) return res.status(404).json({ success: false, message: 'Parking slot not found' });
    if (slot.status !== 'Available') {
      return res.status(409).json({ success: false, message: 'Cannot delete a parking slot that is not unoccupied' });
    }
    data.slots = data.slots.filter((item) => item.id !== req.params.id);
    db.write(data);
    res.status(200).json({ success: true, data: slot });
  });

  return router;
}

function populatedBooking(booking, data) {
  const slot = data.slots.find((item) => item.id === booking.slotId);
  return { ...booking, slotId: slot ? slot : null };
}

export function jsonBookingRouter() {
  const router = Router();
  router.use(authenticateJson);

  router.get('/', (req, res) => {
    const data = jsonDb().read();
    let bookings = data.bookings;
    if (req.user.role !== 'admin') {
      bookings = bookings.filter((booking) => booking.userId === req.user.id);
    }
    if (req.query.status) {
      bookings = bookings.filter((booking) => booking.status === req.query.status);
    }
    bookings.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    res.status(200).json({
      success: true,
      data: bookings.map((booking) => populatedBooking(booking, data))
    });
  });

  router.get('/:id', (req, res) => {
    const data = jsonDb().read();
    const booking = data.bookings.find((item) => item.id === req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (req.user.role !== 'admin' && booking.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only view your own bookings' });
    }
    res.status(200).json({ success: true, data: populatedBooking(booking, data) });
  });

  router.post('/', (req, res) => {
    const { customerName, vehicleNumber, slotId, startTime, endTime } = req.body || {};
    const start = new Date(startTime);
    const end = new Date(endTime);
    if (!customerName?.trim() || !vehicleNumber?.trim() || !slotId) {
      return res.status(400).json({ success: false, message: 'Booking details are required' });
    }
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return res.status(400).json({ success: false, message: 'Valid booking times are required' });
    }

    const db = jsonDb();
    const data = db.read();
    const slot = data.slots.find((item) => item.id === slotId);
    if (!slot) return res.status(404).json({ success: false, message: 'Parking slot not found' });
    if (slot.status !== 'Available') {
      return res.status(409).json({ success: false, message: 'Only available parking slots can be booked' });
    }
    const overlap = data.bookings.some((booking) =>
      booking.status === 'Active' &&
      booking.slotId === slotId &&
      new Date(booking.startTime) < end &&
      new Date(booking.endTime) > start
    );
    if (overlap) {
      return res.status(409).json({ success: false, message: 'Parking slot already has an overlapping booking' });
    }

    const booking = {
      id: createId(),
      userId: req.user.id,
      customerName: customerName.trim(),
      vehicleNumber: vehicleNumber.trim(),
      slotId,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      status: 'Active',
      createdAt: new Date().toISOString()
    };
    slot.status = 'Reserved';
    data.bookings.push(booking);
    db.write(data);
    res.status(201).json({ success: true, data: populatedBooking(booking, jsonDb().read()) });
  });

  router.delete('/:id', (req, res) => {
    const db = jsonDb();
    const data = db.read();
    const booking = data.bookings.find((item) => item.id === req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (req.user.role !== 'admin' && booking.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only cancel your own bookings' });
    }
    if (booking.status !== 'Active') {
      return res.status(409).json({ success: false, message: `Booking is already ${booking.status.toLowerCase()}` });
    }
    booking.status = 'Cancelled';
    const otherActive = data.bookings.some(
      (item) => item.slotId === booking.slotId && item.status === 'Active'
    );
    if (!otherActive) {
      const slot = data.slots.find((item) => item.id === booking.slotId);
      if (slot) slot.status = 'Available';
    }
    db.write(data);
    res.status(200).json({ success: true, data: populatedBooking(booking, data) });
  });

  return router;
}
