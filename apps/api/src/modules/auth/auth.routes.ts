import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { ERROR_CODES, loginSchema, refreshSchema, registerSchema } from '@railway/contracts';
import { env } from '../../config/env';
import { validate } from '../../middleware/validate';
import { authenticate } from '../../middleware/authenticate';
import * as authController from './auth.controller';

/**
 * Auth routes (API-2). The login limiter keys on IP + normalized email
 * (API-1 §7 proposal, ⏳ Q-24 — provisional limits).
 */
export function createAuthRouter(
  loginRateLimitMax: number = env.LOGIN_RATE_LIMIT_MAX,
): Router {
  const router = Router();

  router.post('/register', validate({ body: registerSchema }), authController.register);

  router.post(
    '/login',
    validate({ body: loginSchema }),
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: loginRateLimitMax,
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: (req) => {
        const email = typeof req.body?.email === 'string' ? req.body.email : '';
        return `${req.ip ?? 'unknown'}:${email.trim().toLowerCase()}`;
      },
      message: {
        error: {
          code: ERROR_CODES.RATE_LIMITED,
          message: 'Too many sign-in attempts. Try again in 15 minutes.',
        },
      },
    }),
    authController.login,
  );

  router.post('/refresh', validate({ body: refreshSchema }), authController.refresh);

  // Idempotent: no validation, no auth — must succeed with a stale token (API-2).
  router.post('/logout', authController.logout);

  router.get('/me', authenticate, authController.me);

  return router;
}
