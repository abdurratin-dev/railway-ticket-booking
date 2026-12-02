import mongoose from 'mongoose';
import type { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from '../config/env';
import { logger } from '../lib/logger';

/**
 * Database connection (ARC-2: only repositories/models touch this module).
 *
 * - Production/test: `MONGODB_URI` is used as-is (production requires it —
 *   config/env.ts fails fast).
 * - Development without a URI: an in-memory MongoDB is started so `npm run dev`
 *   works out of the box. The dynamic import keeps `mongodb-memory-server` a
 *   devDependency that production never loads.
 */
let memoryServer: MongoMemoryServer | undefined;

export async function connectDb(): Promise<void> {
  let uri = env.MONGODB_URI;

  if (uri === '') {
    if (env.NODE_ENV === 'production') {
      // Defensive: env.ts already exits, never guess a production database.
      throw new Error('MONGODB_URI is required in production');
    }
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('railway_booking');
    logger.warn('MONGODB_URI not set — started an in-memory MongoDB (development only)');
  }

  await mongoose.connect(uri);
  logger.info({ database: mongoose.connection.name }, 'connected to MongoDB');
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer !== undefined) {
    await memoryServer.stop();
    memoryServer = undefined;
  }
}
