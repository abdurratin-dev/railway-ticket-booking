import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    // Mirror tsconfig "@/*" so components can be tested at their real import paths.
    alias: { '@': path.resolve(ROOT, 'src') },
  },
  // Vite 8 (rolldown/oxc) needs the automatic JSX runtime explicitly for
  // SSR-transformed .tsx modules (vitest runs the SSR pipeline).
  oxc: { jsx: { runtime: 'automatic' } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    server: {
      // @railway/contracts is consumed as TypeScript source (D2) — inline it
      // so Vitest transforms the linked workspace package instead of failing.
      deps: { inline: [/@railway\/contracts/] },
    },
  },
});
