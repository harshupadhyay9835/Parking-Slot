import mongoose from 'mongoose';

/**
 * GET /api/health
 * Report server and MongoDB connection status.
 */
export function getHealth(req, res) {
  const dbStatus = process.env.MONGODB_URI
    ? mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    : 'connected (JSON file)';

  res.status(200).json({
    success: true,
    data: {
      status: 'OK',
      service: 'Park API',
      database: dbStatus,
      timestamp: new Date().toISOString()
    }
  });
}
