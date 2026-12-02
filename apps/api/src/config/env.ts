import 'dotenv/config';
import { z } from 'zod';

/**
 * Environment schema — validated once at startup (AGENTS.md §9: fail fast).
 *
 * Production hard-requires `MONGODB_URI` and `JWT_SECRET` (checked below).
 * Development/test fall back to safe defaults so `npm run dev` works without
 * a local MongoDB: the entry point starts an in-memory server (see
 * db/connection.ts) and an obvious development JWT secret is used.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),

  // --- Database ---
  MONGODB_URI: z.string().default(''),

  // --- Auth (D4: JWT access + rotating opaque refresh, ARC-3) ---
  JWT_SECRET: z.string().default(''),
  // Provisional TTLs (ARC-3 §3.5: ~15 min access — pending D4 sign-off).
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().min(60).max(86_400).default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),

  // --- Rate limits (API-1 §7 — provisional, ⏳ Q-24) ---
  LOGIN_RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(10),
});

export type Env = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Never proceed with a misconfigured process (AGENTS.md §9).
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env: Env = parsed.data;

if (env.NODE_ENV === 'production' && (env.MONGODB_URI === '' || env.JWT_SECRET === '')) {
  console.error('Missing required environment variables in production: MONGODB_URI, JWT_SECRET');
  process.exit(1);
}

if (env.JWT_SECRET === '') {
  // Reached only outside production (guarded above).
  env.JWT_SECRET = 'dev-only-insecure-jwt-secret-change-me';
  if (env.NODE_ENV === 'development') {
    console.warn('[env] JWT_SECRET not set — using an insecure development default.');
  }
}

/** Explicit CORS allowlist (AGENTS.md §5) — no wildcard origins. */
export const corsOrigins: readonly string[] = Object.freeze(
  env.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0),
);
