import { Router } from 'express';
import healthRouter from '../modules/health/health.route.js';

/**
 * API route registry — the only place that knows the full route tree.
 * Mounted at `/api/v1` in app.ts. Declare paths + middleware only; logic
 * lives in module controllers/services.
 */
const router = Router();

router.use('/health', healthRouter);

// Module routers are appended here as they land, e.g.:
//   router.use('/parcels', parcelsRouter);

export default router;
