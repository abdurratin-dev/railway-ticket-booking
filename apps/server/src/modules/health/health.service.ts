import mongoose from 'mongoose';

export interface HealthStatus {
  status: 'ok' | 'degraded';
  database: 'connected' | 'disconnected';
  uptimeSeconds: number;
  timestamp: string;
}

/**
 * Reports process + database liveness. Reads connection state only — no
 * queries are issued, so the endpoint stays safe to poll.
 */
export function getHealthStatus(): HealthStatus {
  const database = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  return {
    status: database === 'connected' ? 'ok' : 'degraded',
    database,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  };
}
