import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

/**
 * Opens the Mongoose connection. Rejects on failure so the server fails fast
 * at boot instead of serving traffic it cannot back.
 */
export async function connectDB(): Promise<void> {
  mongoose.connection.on('error', (err) => {
    logger.error('MongoDB connection error', err);
  });
  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected');
  });

  await mongoose.connect(env.mongoUri);
  logger.info(`MongoDB connected: host=${mongoose.connection.host} db=${mongoose.connection.name}`);
}

/** Closes the Mongoose connection during graceful shutdown. */
export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}
