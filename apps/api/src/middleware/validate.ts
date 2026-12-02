import type { Request, RequestHandler } from 'express';
import type { ZodType } from 'zod';

/**
 * Zod validation middleware (D6, AGENTS.md §5): every body/query/params schema
 * runs before services. A ZodError propagates to the central error handler →
 * 400 VALIDATION_ERROR with `details[]`.
 *
 * - `body`  → result replaces `req.body` (writable).
 * - `query` → result stored on `req.validated.query` (Express 5 `req.query`
 *   is a getter and cannot be reassigned).
 * - `params`→ result stored on `req.validated.params`.
 *
 * Unknown body fields are rejected because admin/auth schemas are strict
 * (API-1 §4).
 */
export interface ValidationSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req, _res, next) => {
    try {
      if (schemas.body !== undefined) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.query !== undefined) {
        const query = schemas.query.parse(req.query);
        req.validated = { ...req.validated, query };
      }
      if (schemas.params !== undefined) {
        const params = schemas.params.parse(req.params);
        req.validated = { ...req.validated, params };
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Typed access to the query validated above. The assertion is safe: the
 * value was parsed by the route's own schema before any handler ran.
 */
export function validatedQuery<T>(req: Request): T {
  return (req.validated?.query ?? {}) as T;
}

/** Typed access to the path params validated above (same guarantee). */
export function validatedParams<T>(req: Request): T {
  return (req.validated?.params ?? {}) as T;
}
