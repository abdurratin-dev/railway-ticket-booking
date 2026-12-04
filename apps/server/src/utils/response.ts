import type { Response } from 'express';
import type { ApiResponse } from '@parcelpro/shared';

/**
 * Reusable envelope helpers — every endpoint responds through one of these
 * so the `{ success, message, data }` contract (docs/api-planning.md §1)
 * can never drift per-route.
 */
export function sendSuccess<T>(
  res: Response,
  message: string,
  data?: T,
  statusCode = 200,
): Response {
  const payload: ApiResponse<T> = { success: true, message, data };
  return res.status(statusCode).json(payload);
}

export function sendError(res: Response, statusCode: number, message: string): Response {
  const payload: ApiResponse<never> = { success: false, message };
  return res.status(statusCode).json(payload);
}
