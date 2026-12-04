import type { Server } from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { SHUTDOWN_TIMEOUT_MS } from './constants/index.js';
import { logger } from './utils/logger.js';

/** Closes the HTTP server and the DB connection; force-exits on timeout. */
async function shutdown(server: Server, signal: string, exitCode: number): Promise<void> {
  logger.info(`${signal} received — graceful shutdown started`);

  const forceExit = setTimeout(() => {
    logger.error(`Shutdown did not complete within ${SHUTDOWN_TIMEOUT_MS}ms — force exiting`);
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);

  try {
    // Stop accepting new connections, let in-flight requests finish.
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await disconnectDB();
    clearTimeout(forceExit);
    logger.info('Shutdown complete');
    process.exit(exitCode);
  } catch (err) {
    clearTimeout(forceExit);
    logger.error('Graceful shutdown failed', err);
    process.exit(1);
  }
}

async function bootstrap(): Promise<void> {
  // Fail fast: no traffic is accepted unless the database is reachable.
  await connectDB();

  const server = app.listen(env.port, () => {
    logger.info(`ParcelPro API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  let shuttingDown = false;
  const runShutdown = (signal: string, exitCode: number): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    void shutdown(server, signal, exitCode);
  };

  process.once('SIGINT', () => runShutdown('SIGINT', 0));
  process.once('SIGTERM', () => runShutdown('SIGTERM', 0));
  process.on('uncaughtException', (err) => {
    logger.error('Uncaught exception', err);
    runShutdown('uncaughtException', 1);
  });
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled promise rejection', reason);
    runShutdown('unhandledRejection', 1);
  });
}

bootstrap().catch((err: unknown) => {
  logger.error('Server failed to start', err);
  process.exit(1);
});
