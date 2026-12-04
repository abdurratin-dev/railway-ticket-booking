import type { RequestHandler } from 'express';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

/** One line per completed request: `METHOD /path STATUS DURATIONms`. */
export const requestLogger: RequestHandler = (req, res, next) => {
  if (env.nodeEnv !== 'test') {
    const start = process.hrtime.bigint();
    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - start) / 1_000_000;
      const line = `${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs.toFixed(1)}ms`;
      if (res.statusCode >= 500) {
        logger.error(line);
      } else {
        logger.info(line);
      }
    });
  }
  next();
};
