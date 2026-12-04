import type { RequestHandler } from 'express';
import { sendError } from '../utils/response.js';

/** 404 — mounted after every route; keeps the error envelope on unknown paths. */
export const notFound: RequestHandler = (req, res) => {
  sendError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
};
