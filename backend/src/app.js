import express from 'express';
import cors from 'cors';
import healthRoutes from './routes/healthRoutes.js';
import slotRoutes from './routes/slotRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { authenticate } from './middleware/auth.js';
import {
  ensureJsonAdmin,
  jsonAuthRouter,
  jsonBookingRouter,
  jsonSlotRouter
} from './routes/jsonRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const corsError = new Error('Origin not allowed by CORS');
      corsError.statusCode = 403;
      return callback(corsError);
    }
  })
);

app.use(express.json());

app.use('/api/health', healthRoutes);
if (process.env.MONGODB_URI) {
  app.use('/api/auth', authRoutes);
  app.use('/api/slots', authenticate, slotRoutes);
  app.use('/api/bookings', authenticate, bookingRoutes);
} else {
  ensureJsonAdmin();
  app.use('/api/auth', jsonAuthRouter());
  app.use('/api/slots', jsonSlotRouter());
  app.use('/api/bookings', jsonBookingRouter());
}

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
