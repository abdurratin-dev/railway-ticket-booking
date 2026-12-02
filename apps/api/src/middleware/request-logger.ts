import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import { logger } from '../lib/logger';

/**
 * Structured request logging (ARC-5 §5.5): one JSON line per completed
 * request with requestId, method, path, status and duration. Never logs
 * bodies or auth headers.
 */
export const requestLogger: RequestHandler = (req, res, next) => {
  const startedAt = process.hrtime.bigint();
  req.requestId = randomUUID();
  req.log = logger.child({ requestId: req.requestId });

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    const payload = {
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
    };
    if (res.statusCode >= 500) req.log?.error(payload, 'request');
    else if (res.statusCode >= 400) req.log?.warn(payload, 'request');
    else req.log?.info(payload, 'request');
  });

  next();
};
