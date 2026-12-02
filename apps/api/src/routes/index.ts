import { Router } from 'express';
import { createAuthRouter } from '../modules/auth/auth.routes';

export interface ApiRouterOptions {
  /** Override the per-email login rate limit (tests); default from env. */
  loginRateLimitMax?: number | undefined;
}

/**
 * Versioned API router (API-1 §1 — `/api/v1`, decision D3 provisional).
 * Modules mount here as they land; unknown paths fall through to the
 * central 404 envelope.
 */
export function createApiRouter(options: ApiRouterOptions = {}): Router {
  const router = Router();

  router.use('/auth', createAuthRouter(options.loginRateLimitMax));

  return router;
}
