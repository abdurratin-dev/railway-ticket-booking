import pino from 'pino';
import { env } from '../config/env';

/**
 * Structured JSON logger (ARC-5 §5.5, AGENTS.md §5).
 *
 * Secrets are never passed into log calls; the redaction paths below are a
 * second line of defense in case a caller ever passes a raw header or
 * credential object. Tokens, passwords and payment data stay out of logs.
 */
export const logger = pino({
  level: env.LOG_LEVEL,
  base: { service: 'railway-api' },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: [
      'password',
      'accessToken',
      'refreshToken',
      'req.headers.authorization',
      'headers.authorization',
    ],
    censor: '[REDACTED]',
  },
});

/** Child logger bound to a request id (ARC-5 §5.5). */
export type AppLogger = typeof logger;
