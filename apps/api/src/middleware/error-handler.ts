import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { ERROR_CODES } from '@railway/contracts';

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
 * Zod errors → 400 with field details; everything else → generic 500.
 * Stack traces and internal messages are logged, never returned (AGENTS.md §5).
 */
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const err: unknown = error;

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

  console.error('Unhandled error:', err);
  const body: ErrorBody = {
    error: { code: ERROR_CODES.INTERNAL_ERROR, message: 'Something went wrong.' },
  };
  res.status(500).json(body);
};
