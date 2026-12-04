/** Max request body size for `express.json` / `express.urlencoded` (body-parser). */
export const BODY_LIMIT = '100kb';

/** Upper bound for a graceful shutdown before the process is force-exited. */
export const SHUTDOWN_TIMEOUT_MS = 10_000;
