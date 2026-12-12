import mongoose from 'mongoose';

/**
 * Validate that the :id route parameter is a valid MongoDB ObjectId.
 */
export function validateObjectId(req, res, next) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid ID format'
    });
  }
  next();
}
