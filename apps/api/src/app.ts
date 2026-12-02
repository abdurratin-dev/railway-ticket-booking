import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { API_PREFIX } from '@railway/contracts';
import { corsOrigins } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { requestLogger } from './middleware/request-logger';
import { healthRouter } from './routes/health';
import { createApiRouter } from './routes';

/**
 * Builds the Express application without listening — used by both
 * src/index.ts (server) and tests (Supertest).
 *
 * Middleware order: security → CORS → request id/logs → body parsing →
 * global rate limit → routes → 404 → errors.
 */
export interface BuildAppOptions {
  /** Override the per-email login rate limit (tests); default from env. */
  loginRateLimitMax?: number;
}

export function buildApp(options: BuildAppOptions = {}): express.Express {
  const app = express();

  app.disable('x-powered-by');

  app.use(helmet());

  // Explicit allowlist, never `*` (AGENTS.md §5).
  app.use(
    cors({
      origin(origin, callback) {
        // No Origin header (server-to-server, curl, same-origin) → allow.
        callback(null, origin === undefined || corsOrigins.includes(origin));
      },
    }),
  );

  // Request id + structured per-request logs (ARC-5 §5.5).
  app.use(requestLogger);

  // Body size cap — value pending Q-39 (docs/01-requirements/08-edge-cases.md).
  app.use(express.json({ limit: '100kb' }));

  // Generous global limit; endpoint-specific limits (auth/search) are mounted
  // with their routes (API-1 §7, ⏳ Q-24).
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  app.use(healthRouter);
  app.use(API_PREFIX, createApiRouter({ loginRateLimitMax: options.loginRateLimitMax }));
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
