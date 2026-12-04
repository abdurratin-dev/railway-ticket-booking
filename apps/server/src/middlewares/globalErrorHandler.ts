import type { ErrorRequestHandler } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../types/errors.js';
import { sendError } from '../utils/response.js';
import { logger } from '../utils/logger.js';

interface BodyParserError {
  type?: string;
  status?: number;
  statusCode?: number;
  message?: string;
}

/** Maps any thrown value to `{ statusCode, message }` without leaking internals. */
function resolveError(err: unknown): { statusCode: number; message: string } {
  if (err instanceof AppError) {
    return { statusCode: err.statusCode, message: err.message };
  }

  const candidate = err as BodyParserError | undefined;
  // body-parser rejections (express.json / urlencoded limits and bad JSON).
  if (candidate?.type === 'entity.parse.failed') {
    return { statusCode: 400, message: 'Invalid JSON payload' };
  }
  if (candidate?.type === 'entity.too.large') {
    return { statusCode: 413, message: 'Request payload too large' };
  }

  const status = candidate?.statusCode ?? candidate?.status;
  if (typeof status === 'number' && status >= 400 && status < 500) {
    return { statusCode: status, message: candidate?.message ?? 'Bad request' };
  }

  // Unexpected errors never expose their message to the client.
  return { statusCode: 500, message: 'Internal Server Error' };
}

/**
 * Terminal error formatter — the single place an error becomes a response.
 * Express 5 forwards async rejections here automatically.
 */
export const globalErrorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const { statusCode, message } = resolveError(err);

  if (statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} → ${statusCode}`, err);
  } else if (env.nodeEnv !== 'test') {
    logger.warn(`${req.method} ${req.originalUrl} → ${statusCode}: ${message}`);
  }

  sendError(res, statusCode, message);
};
