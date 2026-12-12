import { Router } from 'express';
import {
  getAllSlots,
  getSlotById,
  createSlot,
  updateSlot,
  deleteSlot
} from '../controllers/slotController.js';
import { validateObjectId } from '../middleware/validateObjectId.js';
import { authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', getAllSlots);
router.get('/:id', validateObjectId, getSlotById);
router.post('/', authorize('admin'), createSlot);
router.put('/:id', validateObjectId, authorize('admin'), updateSlot);
router.delete('/:id', validateObjectId, authorize('admin'), deleteSlot);

export default router;
