import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // Rate-limiting and env config are process-global; keep tests isolated per file
    // but allow multiple tests within a file to share one app instance.
  },
});
