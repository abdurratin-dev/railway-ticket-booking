import { configDotenv } from 'dotenv';

configDotenv();

export type NodeEnv = 'development' | 'production' | 'test';

export interface EnvConfig {
  /** TCP port the Express API listens on (default 5000). */
  port: number;
  nodeEnv: NodeEnv;
  /** MongoDB connection string — required, no default (never hardcoded). */
  mongoUri: string;
  /** Origins allowed by CORS. Empty = same-origin only. */
  corsOrigins: string[];
  /** Better Auth session secret — required in production, optional in dev. */
  authSecret: string | undefined;
  /** Public origin Better Auth builds callbacks/cookies from (same-origin proxy). */
  authBaseUrl: string | undefined;
}

const NODE_ENV_VALUES: readonly NodeEnv[] = ['development', 'production', 'test'];
const DEFAULT_PORT = 5000;
const DEFAULT_DEV_CORS_ORIGIN = 'http://localhost:3000';

/**
 * Centralized, manually validated environment configuration (no schema library
 * by project rule). All failures are collected and reported at once so a
 * misconfigured `.env` fails fast at boot with every problem listed.
 */
function loadEnv(): EnvConfig {
  const errors: string[] = [];

  // PORT — optional, integer in the valid TCP range.
  let port = DEFAULT_PORT;
  const rawPort = process.env.PORT?.trim();
  if (rawPort !== undefined && rawPort !== '') {
    if (!/^\d+$/.test(rawPort) || Number(rawPort) < 1 || Number(rawPort) > 65535) {
      errors.push(`PORT must be an integer between 1 and 65535, got "${rawPort}"`);
    } else {
      port = Number(rawPort);
    }
  }

  // NODE_ENV — optional, must be one of the known values.
  let nodeEnv: NodeEnv = 'development';
  const rawNodeEnv = process.env.NODE_ENV?.trim();
  if (rawNodeEnv !== undefined && rawNodeEnv !== '') {
    if ((NODE_ENV_VALUES as readonly string[]).includes(rawNodeEnv)) {
      nodeEnv = rawNodeEnv as NodeEnv;
    } else {
      errors.push(`NODE_ENV must be one of ${NODE_ENV_VALUES.join(' | ')}, got "${rawNodeEnv}"`);
    }
  }

  // MONGODB_URI — required, must look like a MongoDB URI.
  const mongoUri = process.env.MONGODB_URI?.trim() ?? '';
  if (mongoUri === '') {
    errors.push('MONGODB_URI is required (copy .env.example to .env and set it)');
  } else if (!/^mongodb(\+srv)?:\/\//.test(mongoUri)) {
    errors.push('MONGODB_URI must start with mongodb:// or mongodb+srv://');
  }

  // CORS_ORIGIN — optional, comma-separated list.
  // Defaults to the Next.js dev origin in development, none elsewhere.
  const rawCors = process.env.CORS_ORIGIN?.trim();
  let corsOrigins: string[];
  if (rawCors === undefined || rawCors === '') {
    corsOrigins = nodeEnv === 'development' ? [DEFAULT_DEV_CORS_ORIGIN] : [];
  } else {
    corsOrigins = rawCors
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin !== '');
    const invalid = corsOrigins.find((origin) => !/^https?:\/\//.test(origin));
    if (invalid !== undefined) {
      errors.push(`CORS_ORIGIN entries must be http(s):// URLs, got "${invalid}"`);
    }
  }

  // BETTER_AUTH_SECRET — required in production; dev may rely on Better Auth's
  // generated fallback (sessions then reset on restart).
  const authSecret = process.env.BETTER_AUTH_SECRET?.trim() || undefined;
  if (nodeEnv === 'production' && authSecret === undefined) {
    errors.push('BETTER_AUTH_SECRET is required in production (openssl rand -base64 32)');
  }

  // BETTER_AUTH_URL — optional; must be an absolute http(s) URL when set.
  const authBaseUrl = process.env.BETTER_AUTH_URL?.trim() || undefined;
  if (authBaseUrl !== undefined && !/^https?:\/\//.test(authBaseUrl)) {
    errors.push(`BETTER_AUTH_URL must be an http(s):// URL, got "${authBaseUrl}"`);
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration:\n  - ${errors.join('\n  - ')}`);
  }

  return { port, nodeEnv, mongoUri, corsOrigins, authSecret, authBaseUrl };
}

export const env: EnvConfig = loadEnv();
