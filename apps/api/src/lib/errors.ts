import { ERROR_CODES, type ErrorCode } from '@railway/contracts';

/**
 * Typed domain errors (ARC-5 §5.3). Services throw these; the central error
 * middleware maps them to HTTP status + envelope. Services never format HTTP
 * responses themselves (ARC-5 §5.4).
 */
export interface ErrorDetail {
  field: string;
  issue: string;
}

export abstract class AppError extends Error {
  abstract readonly status: number;
  readonly code: ErrorCode;
  /** Field-level validation info — safe to expose (ARC-5 §5.2). */
  readonly details: ErrorDetail[] | undefined;

  constructor(code: ErrorCode, message: string, details?: ErrorDetail[]) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.details = details;
  }
}

/** 400 — schema/validation failure (middleware Zod errors or service checks). */
export class ValidationError extends AppError {
  readonly status = 400;
}

/** 401 — missing/invalid/expired token. */
export class UnauthenticatedError extends AppError {
  readonly status = 401;
}

/** 403 — role or ownership denied. */
export class ForbiddenError extends AppError {
  readonly status = 403;

  constructor(message = 'You do not have access to this resource.') {
    super(ERROR_CODES.FORBIDDEN, message);
  }
}

/** 404 — resource absent (`*_NOT_FOUND` code chosen by the caller). */
export class NotFoundError extends AppError {
  readonly status = 404;
}

/** 409 — state/inventory conflict (duplicates, races, illegal transitions). */
export class ConflictError extends AppError {
  readonly status = 409;
}
