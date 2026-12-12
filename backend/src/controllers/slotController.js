import ParkingSlot, { SLOT_STATUSES } from '../models/ParkingSlot.js';
import Booking from '../models/Booking.js';

/**
 * GET /api/slots
 * Retrieve all parking slots, with optional status or vehicleType filters.
 */
export async function getAllSlots(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    }
    if (req.query.vehicleType) {
      filter.vehicleType = req.query.vehicleType;
    }

    const slots = await ParkingSlot.find(filter).sort({ slotNumber: 1 });
    res.status(200).json({
      success: true,
      data: slots
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/slots/:id
 * Retrieve a single parking slot by ID.
 */
export async function getSlotById(req, res, next) {
  try {
    const slot = await ParkingSlot.findById(req.params.id);
    if (!slot) {
      return res.status(404).json({
        success: false,
        message: 'Parking slot not found'
      });
    }

    res.status(200).json({
      success: true,
      data: slot
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/slots
 * Add a new parking slot.
 */
export async function createSlot(req, res, next) {
  try {
    const { slotNumber, vehicleType, status } = req.body || {};

    if (!slotNumber || typeof slotNumber !== 'string' || !slotNumber.trim()) {
      return res.status(400).json({
        success: false,
        message: 'slotNumber is required'
      });
    }

    if (!vehicleType || typeof vehicleType !== 'string' || !vehicleType.trim()) {
      return res.status(400).json({
        success: false,
        message: 'vehicleType is required'
      });
    }

    if (status !== undefined && !SLOT_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `status must be one of: ${SLOT_STATUSES.join(', ')}`
      });
    }

    const trimmedSlotNumber = slotNumber.trim();
    const existing = await ParkingSlot.findOne({ slotNumber: trimmedSlotNumber });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Parking slot "${trimmedSlotNumber}" already exists`
      });
    }

    const slot = await ParkingSlot.create({
      slotNumber: trimmedSlotNumber,
      vehicleType: vehicleType.trim(),
      status: status || 'Available'
    });

    res.status(201).json({
      success: true,
      data: slot
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/slots/:id
 * Update an existing parking slot's details.
 */
export async function updateSlot(req, res, next) {
  try {
    const { slotNumber, vehicleType, status } = req.body || {};
    const updates = {};

    if (slotNumber !== undefined) {
      if (typeof slotNumber !== 'string' || !slotNumber.trim()) {
        return res.status(400).json({
          success: false,
          message: 'slotNumber cannot be empty'
        });
      }
      updates.slotNumber = slotNumber.trim();
    }

    if (vehicleType !== undefined) {
      if (typeof vehicleType !== 'string' || !vehicleType.trim()) {
        return res.status(400).json({
          success: false,
          message: 'vehicleType cannot be empty'
        });
      }
      updates.vehicleType = vehicleType.trim();
    }

    if (status !== undefined) {
      if (!SLOT_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `status must be one of: ${SLOT_STATUSES.join(', ')}`
        });
      }
      updates.status = status;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one field to update: slotNumber, vehicleType, or status'
      });
    }

    const updatedSlot = await ParkingSlot.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updatedSlot) {
      return res.status(404).json({
        success: false,
        message: 'Parking slot not found'
      });
    }

    res.status(200).json({
      success: true,
      data: updatedSlot
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/slots/:id
 * Delete a parking slot if it has no active bookings.
 */
export async function deleteSlot(req, res, next) {
  try {
    const slot = await ParkingSlot.findById(req.params.id);
    if (!slot) {
      return res.status(404).json({
        success: false,
        message: 'Parking slot not found'
      });
    }

    if (slot.status !== 'Available') {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete a parking slot that is not unoccupied'
      });
    }

    const activeBookingExists = await Booking.exists({
      slotId: req.params.id,
      status: 'Active'
    });

    if (activeBookingExists) {
      return res.status(409).json({
        success: false,
        message: 'Cannot delete a parking slot that has active bookings'
      });
    }

    await ParkingSlot.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      data: slot
    });
  } catch (err) {
    next(err);
  }
}
