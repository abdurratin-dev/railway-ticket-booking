import 'dotenv/config';
import { z } from 'zod';

/**
 * Environment schema — validated once at startup (AGENTS.md §9: fail fast).
 * Only variables required TODAY are mandatory; Phase 1+ variables are listed
 * in .env.example as comments and become required when their phase lands
 * (MONGODB_URI, JWT_SECRET, SSLCOMMERZ_*).
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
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

/** Explicit CORS allowlist (AGENTS.md §5) — no wildcard origins. */
export const corsOrigins: readonly string[] = Object.freeze(
  env.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0),
);
