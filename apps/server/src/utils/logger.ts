/**
 * Minimal leveled logger — structured enough for local dev and grep-able in
 * plain-text production logs. Swappable later if a log service is adopted.
 */
function timestamp(): string {
  return new Date().toISOString();
}

export const logger = {
  info(message: string, ...args: unknown[]): void {
    console.log(`[${timestamp()}] INFO  ${message}`, ...args);
  },
  warn(message: string, ...args: unknown[]): void {
    console.warn(`[${timestamp()}] WARN  ${message}`, ...args);
  },
  error(message: string, ...args: unknown[]): void {
    console.error(`[${timestamp()}] ERROR ${message}`, ...args);
  },
};
