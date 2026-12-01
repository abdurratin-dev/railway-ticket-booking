import { Router } from 'express';
import { env } from '../config/env';

/**
 * Liveness/readiness probe — infrastructure only, not part of the versioned
 * business API (docs/04-api). DB status is added when Mongoose wiring lands.
 */
export const healthRouter: Router = Router();

healthRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'railway-api',
    environment: env.NODE_ENV,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});
