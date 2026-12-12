import { Router } from 'express';
import {
  getAllBookings,
  getBookingById,
  createBooking,
  updateBooking,
  cancelBooking
} from '../controllers/bookingController.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', getAllBookings);
router.get('/:id', validateObjectId, getBookingById);
router.post('/', createBooking);
router.put('/:id', validateObjectId, authorize('admin'), updateBooking);
router.delete('/:id', validateObjectId, cancelBooking);

export default router;
