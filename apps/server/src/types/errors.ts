/**
 * Centralized API error classes (docs/api-planning.md §1).
 * Services throw these; `globalErrorHandler` is the only formatter.
 */
export class AppError extends Error {
  readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
  }
}

/** 400 — hand-rolled validation failed. */
export class BadRequestError extends AppError {
  constructor(message = 'Bad request') {
    super(400, message);
  }
}

/** 401 — no valid session. */
export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(401, message);
  }
}

/** 403 — authenticated but not allowed (role / branch scope). */
export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super(403, message);
  }
}

/** 404 — resource missing (or not visible to this caller). */
export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(404, message);
  }
}

/** 409 — state conflict (duplicate code, invalid transition, double payment). */
export class ConflictError extends AppError {
  constructor(message = 'Conflict') {
    super(409, message);
  }
}
