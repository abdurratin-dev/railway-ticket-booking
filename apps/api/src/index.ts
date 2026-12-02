import { env } from './config/env';
import { buildApp } from './app';
import { connectDb, disconnectDb } from './db/connection';
import { logger } from './lib/logger';

/**
 * Server entry: validate env (module import) → connect DB (fail fast if
 * unreachable) → listen → graceful shutdown.
 */
async function main(): Promise<void> {
  await connectDb();

  const app = buildApp();
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, nodeEnv: env.NODE_ENV }, 'API listening');
  });

  const shutdown = (signal: string): void => {
    logger.info({ signal }, 'shutting down');
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
    // Force-exit if connections refuse to drain (ARC-8 R-6 awareness).
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((error: unknown) => {
  logger.fatal({ err: error }, 'failed to start API');
  process.exit(1);
});
