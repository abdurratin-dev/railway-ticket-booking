import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { ERROR_CODES } from '@railway/contracts';
import { AppError } from '../lib/errors';
import { logger } from '../lib/logger';

/** JSON error envelope shared by every non-2xx response (AGENTS.md §6, docs/04-api). */
interface ErrorBody {
  error: {
    code: string;
    message: string;
    details?: Array<{ field: string; issue: string }>;
  };
}

/** 404 for unmatched routes — structured envelope, never HTML. */
export const notFoundHandler: RequestHandler = (req, res) => {
  const body: ErrorBody = {
    error: { code: ERROR_CODES.NOT_FOUND, message: `No route for ${req.method} ${req.path}` },
  };
  res.status(404).json(body);
};

/**
 * Central error mapper (docs/02-architecture/05-error-handling.md).
 *
 * - Typed `AppError`s (services/middleware) → their HTTP status + envelope.
 * - Zod errors (validators) → 400 with field `details`.
 * - Body-parser failures → 400.
 * - Anything else → generic 500; the real error is logged, never returned
 *   (AGENTS.md §5 — no stack traces or internals leak to clients).
 */
export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  const err: unknown = error;
  const log = req.log ?? logger;

  if (err instanceof AppError) {
    const body: ErrorBody = { error: { code: err.code, message: err.message } };
    if (err.details !== undefined) body.error.details = err.details;
    log.warn({ status: err.status, errorCode: err.code }, 'request rejected');
    res.status(err.status).json(body);
    return;
  }

  if (err instanceof ZodError) {
    const body: ErrorBody = {
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: 'Request validation failed.',
        details: err.issues.map((issue) => ({
          field: issue.path.join('.'),
          issue: issue.message,
        })),
      },
    };
    log.warn({ status: 400, errorCode: ERROR_CODES.VALIDATION_ERROR }, 'request rejected');
    res.status(400).json(body);
    return;
  }

  // Body-parser failures (malformed JSON, oversized payload) are client errors.
  const status = (err as { status?: unknown }).status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    const body: ErrorBody = {
      error: {
        code: ERROR_CODES.VALIDATION_ERROR,
        message: status === 413 ? 'Request body too large.' : 'Malformed request body.',
      },
    };
    res.status(status).json(body);
    return;
  }

  log.error({ err }, 'unhandled error');
  const body: ErrorBody = {
    error: { code: ERROR_CODES.INTERNAL_ERROR, message: 'Something went wrong.' },
  };
  res.status(500).json(body);
};
