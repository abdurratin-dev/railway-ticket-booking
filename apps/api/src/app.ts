import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { corsOrigins } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { healthRouter } from './routes/health';

/**
 * Builds the Express application without listening — used by both
 * src/index.ts (server) and tests (Supertest).
 *
 * Middleware order: security → CORS → body parsing → rate limit → routes → 404 → errors.
 */
export function buildApp(): express.Express {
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

  // Body size cap — value pending Q-39 (docs/01-requirements/08-edge-cases.md).
  app.use(express.json({ limit: '100kb' }));

  // Generous global limit; endpoint-specific limits (auth/search) arrive with features (Q-24).
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  app.use(healthRouter);

  // Resource routes mount under the versioned prefix when Phase 1 starts:
  //   app.use(API_PREFIX, routes)  — prefix provisional, decision D3 open.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
