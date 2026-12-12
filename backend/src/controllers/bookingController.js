import mongoose from 'mongoose';
import Booking, { BOOKING_STATUSES } from '../models/Booking.js';
import ParkingSlot from '../models/ParkingSlot.js';

function parseValidDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

async function hasOverlappingActiveBooking(slotId, startTime, endTime, excludeBookingId = null) {
  const query = {
    slotId,
    status: 'Active',
    startTime: { $lt: endTime },
    endTime: { $gt: startTime }
  };

  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }

  const existing = await Booking.exists(query);
  return Boolean(existing);
}

async function makeSlotAvailableIfNoActiveBookings(slotId) {
  const otherActive = await Booking.exists({ slotId, status: 'Active' });
  if (!otherActive) {
    await ParkingSlot.findByIdAndUpdate(slotId, { $set: { status: 'Available' } });
  }
}

/**
 * GET /api/bookings
 * Retrieve all bookings with slot details.
 */
export async function getAllBookings(req, res, next) {
  try {
    const filter = {};
    if (req.user.role !== 'admin') {
      filter.userId = req.user._id;
    }
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const bookings = await Booking.find(filter)
      .populate('slotId', 'slotNumber vehicleType status')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: bookings
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/bookings/:id
 * Retrieve a specific booking by ID.
 */
export async function getBookingById(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id).populate(
      'slotId',
      'slotNumber vehicleType status'
    );

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }
    if (req.user.role !== 'admin' && booking.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only view your own bookings'
      });
    }

    res.status(200).json({
      success: true,
      data: booking
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/bookings
 * Create a new parking booking while enforcing all 5 business rules.
 */
export async function createBooking(req, res, next) {
  try {
    const { customerName, vehicleNumber, slotId, startTime, endTime } = req.body || {};

    // Business Rule 5: Customer name, vehicle number, slot ID, and valid booking times are mandatory.
    if (!customerName || typeof customerName !== 'string' || !customerName.trim()) {
      return res.status(400).json({
        success: false,
        message: 'customerName is required'
      });
    }

    if (!vehicleNumber || typeof vehicleNumber !== 'string' || !vehicleNumber.trim()) {
      return res.status(400).json({
        success: false,
        message: 'vehicleNumber is required'
      });
    }

    if (!slotId || !mongoose.Types.ObjectId.isValid(slotId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid slotId is required'
      });
    }

    const startDate = parseValidDate(startTime);
    const endDate = parseValidDate(endTime);
    if (!startDate || !endDate || endDate <= startDate) {
      return res.status(400).json({
        success: false,
        message: 'Valid startTime and endTime are required, and endTime must be after startTime'
      });
    }

    const slot = await ParkingSlot.findById(slotId);
    if (!slot) {
      return res.status(404).json({
        success: false,
        message: 'Parking slot not found'
      });
    }

    // Business Rule 2: Prevent overlapping active bookings on the same slot.
    const overlapping = await hasOverlappingActiveBooking(slotId, startDate, endDate);
    if (overlapping) {
      return res.status(409).json({
        success: false,
        message: 'Parking slot already has an active booking for overlapping time periods'
      });
    }

    // Business Rule 1 & 3: Atomically claim an Available slot and mark it Reserved.
    const claimedSlot = await ParkingSlot.findOneAndUpdate(
      { _id: slotId, status: 'Available' },
      { $set: { status: 'Reserved' } },
      { new: true }
    );

    if (!claimedSlot) {
      return res.status(409).json({
        success: false,
        message: 'Only available parking slots can be booked'
      });
    }

    let booking;
    try {
      booking = await Booking.create({
        userId: req.user._id,
        customerName: customerName.trim(),
        vehicleNumber: vehicleNumber.trim(),
        slotId,
        startTime: startDate,
        endTime: endDate,
        status: 'Active'
      });
    } catch (createErr) {
      // Roll back slot reservation if booking persistence fails.
      await ParkingSlot.findByIdAndUpdate(slotId, { $set: { status: 'Available' } });
      throw createErr;
    }

    const populatedBooking = await Booking.findById(booking._id).populate(
      'slotId',
      'slotNumber vehicleType status'
    );

    res.status(201).json({
      success: true,
      data: populatedBooking
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/bookings/:id
 * Update booking details and keep slot availability synchronized.
 */
export async function updateBooking(req, res, next) {
  try {
    const existing = await Booking.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    const { customerName, vehicleNumber, slotId, startTime, endTime, status } = req.body || {};
    const updates = {};

    if (customerName !== undefined) {
      if (typeof customerName !== 'string' || !customerName.trim()) {
        return res.status(400).json({
          success: false,
          message: 'customerName cannot be empty'
        });
      }
      updates.customerName = customerName.trim();
    }

    if (vehicleNumber !== undefined) {
      if (typeof vehicleNumber !== 'string' || !vehicleNumber.trim()) {
        return res.status(400).json({
          success: false,
          message: 'vehicleNumber cannot be empty'
        });
      }
      updates.vehicleNumber = vehicleNumber.trim();
    }

    if (status !== undefined) {
      if (!BOOKING_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `status must be one of: ${BOOKING_STATUSES.join(', ')}`
        });
      }
      updates.status = status;
    }

    if (slotId !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(slotId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid slotId format'
        });
      }
      const targetSlot = await ParkingSlot.findById(slotId);
      if (!targetSlot) {
        return res.status(404).json({
          success: false,
          message: 'Target parking slot not found'
        });
      }
      updates.slotId = slotId;
    }

    const nextStart = startTime !== undefined ? parseValidDate(startTime) : existing.startTime;
    const nextEnd = endTime !== undefined ? parseValidDate(endTime) : existing.endTime;

    if (startTime !== undefined) {
      if (!nextStart) {
        return res.status(400).json({
          success: false,
          message: 'Invalid startTime'
        });
      }
      updates.startTime = nextStart;
    }

    if (endTime !== undefined) {
      if (!nextEnd) {
        return res.status(400).json({
          success: false,
          message: 'Invalid endTime'
        });
      }
      updates.endTime = nextEnd;
    }

    if (nextEnd <= nextStart) {
      return res.status(400).json({
        success: false,
        message: 'endTime must be after startTime'
      });
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one field to update'
      });
    }

    const previousSlotId = existing.slotId.toString();
    const nextSlotId = (updates.slotId || previousSlotId).toString();
    const previousStatus = existing.status;
    const nextStatus = updates.status || previousStatus;

    if (nextStatus === 'Active') {
      const overlapping = await hasOverlappingActiveBooking(
        nextSlotId,
        nextStart,
        nextEnd,
        existing._id
      );
      if (overlapping) {
        return res.status(409).json({
          success: false,
          message: 'Parking slot already has an active booking for overlapping time periods'
        });
      }

      if (nextSlotId !== previousSlotId || previousStatus !== 'Active') {
        const claimed = await ParkingSlot.findOneAndUpdate(
          { _id: nextSlotId, status: 'Available' },
          { $set: { status: 'Reserved' } },
          { new: true }
        );
        if (!claimed) {
          return res.status(409).json({
            success: false,
            message: 'Only available parking slots can be booked'
          });
        }
      }
    }

    const updatedBooking = await Booking.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    ).populate('slotId', 'slotNumber vehicleType status');

    if (previousStatus === 'Active' && (nextStatus !== 'Active' || nextSlotId !== previousSlotId)) {
      await makeSlotAvailableIfNoActiveBookings(previousSlotId);
    }

    res.status(200).json({
      success: true,
      data: updatedBooking
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/bookings/:id
 * Cancel an active booking and restore slot availability if no other active booking exists.
 */
export async function cancelBooking(req, res, next) {
  try {
    const existing = await Booking.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }
    if (req.user.role !== 'admin' && existing.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only cancel your own bookings'
      });
    }

    const cancelledBooking = await Booking.findOneAndUpdate(
      { _id: req.params.id, status: 'Active' },
      { $set: { status: 'Cancelled' } },
      { new: true }
    );

    if (!cancelledBooking) {
      const existing = await Booking.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({
          success: false,
          message: 'Booking not found'
        });
      }

      return res.status(409).json({
        success: false,
        message: `Booking is already ${existing.status.toLowerCase()}`
      });
    }

    // Business Rule 4: Cancelling a booking makes the slot available again if no other active booking exists.
    await makeSlotAvailableIfNoActiveBookings(cancelledBooking.slotId);

    const populatedBooking = await Booking.findById(cancelledBooking._id).populate(
      'slotId',
      'slotNumber vehicleType status'
    );

    res.status(200).json({
      success: true,
      data: populatedBooking
    });
  } catch (err) {
    next(err);
  }
}
