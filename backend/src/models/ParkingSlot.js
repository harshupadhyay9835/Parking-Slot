import mongoose from 'mongoose';

const SLOT_STATUSES = ['Available', 'Occupied', 'Reserved'];

const parkingSlotSchema = new mongoose.Schema(
  {
    slotNumber: {
      type: String,
      required: [true, 'Slot number is required'],
      unique: true,
      trim: true
    },
    vehicleType: {
      type: String,
      required: [true, 'Vehicle type is required'],
      trim: true
    },
    status: {
      type: String,
      enum: {
        values: SLOT_STATUSES,
        message: 'Status must be Available, Occupied, or Reserved'
      },
      default: 'Available'
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true, versionKey: false },
    toObject: { virtuals: true, versionKey: false }
  }
);

export { SLOT_STATUSES };
export default mongoose.model('ParkingSlot', parkingSlotSchema);
