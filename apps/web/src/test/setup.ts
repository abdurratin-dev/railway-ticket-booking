import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { setMockLatency } from '@/lib/mock/config';

/** Components under test go through the mock API — no simulated lag in tests. */
setMockLatency(0);

afterEach(() => {
  cleanup();
});
