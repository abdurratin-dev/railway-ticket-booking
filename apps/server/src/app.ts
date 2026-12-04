import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { API_PREFIX } from '@parcelpro/shared';
import { env } from './config/env.js';
import { BODY_LIMIT } from './constants/index.js';
import { requestLogger } from './middlewares/requestLogger.js';
import { notFound } from './middlewares/notFound.js';
import { globalErrorHandler } from './middlewares/globalErrorHandler.js';
import routes from './routes/index.js';

const app = express();

// --- infrastructure ---------------------------------------------------------
// We sit behind a reverse proxy in production (docs/architecture.md §1).
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Security headers (CSP, X-Frame-Options, nosniff, …) — inert on JSON, useful
// if an error page is ever served from this origin.
app.use(helmet());

// CORS safety net. The browser normally only talks to the Next.js origin and
// /api/* is same-origin via the proxy rewrite; this explicit allowlist is the
// backstop for direct cross-origin calls.
app.use(
  cors({
    origin: (origin, callback) => {
      // No Origin header = same-origin request, curl, or a server-to-server call.
      callback(null, !origin || env.corsOrigins.includes(origin));
    },
    credentials: true,
  }),
);

app.use(requestLogger);

// --- request parsing --------------------------------------------------------
// NOTE: the Better Auth handler must be mounted BEFORE express.json() when
// auth lands (docs/architecture.md §6.13) — Better Auth parses its own body.
app.use(express.json({ limit: BODY_LIMIT }));
app.use(express.urlencoded({ extended: true, limit: BODY_LIMIT }));

// --- routes -----------------------------------------------------------------
app.use(API_PREFIX, routes);

// --- terminal middleware (order matters) ------------------------------------
app.use(notFound);
app.use(globalErrorHandler);

export default app;
