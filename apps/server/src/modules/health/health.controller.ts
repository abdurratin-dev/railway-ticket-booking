import type { Request, Response } from 'express';
import { getHealthStatus } from './health.service.js';
import { sendError, sendSuccess } from '../../utils/response.js';

/** GET /api/v1/health — 200 when the DB is reachable, 503 otherwise. */
export function getHealth(_req: Request, res: Response): void {
  const health = getHealthStatus();

  if (health.database !== 'connected') {
    sendError(res, 503, 'Database unavailable');
    return;
  }

  sendSuccess(res, 'ParcelPro API is running', health);
}
