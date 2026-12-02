import type { Logger } from 'pino';
import type { UserRole } from '@railway/contracts';

/** The authenticated principal attached by the authenticate middleware. */
export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  /** Authoritative role read from the database — never from token claims. */
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      /** Correlation id for structured logs (ARC-5 §5.5). */
      requestId?: string;
      /** Per-request child logger (set by the request-logger middleware). */
      log?: Logger;
      /** Set by authenticate middleware after a valid token + user lookup. */
      user?: AuthenticatedUser;
      /** Results of validate() middleware (query/params; body lands on req.body). */
      validated?: {
        query?: unknown;
        params?: unknown;
      };
    }
  }
}

export {};
