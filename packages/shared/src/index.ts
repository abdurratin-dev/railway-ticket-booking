/** Base path under which the Express API serves every REST endpoint. */
export const API_PREFIX = '/api/v1';

/** Standard envelope returned by every API endpoint (success and error). */
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

/** Envelope shape for paginated list endpoints. */
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
