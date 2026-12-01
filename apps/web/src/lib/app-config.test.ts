import { describe, expect, it } from 'vitest';
import { APP_DESCRIPTION, APP_NAME } from './app-config';

describe('app-config', () => {
  it('exposes non-empty app constants', () => {
    expect(APP_NAME.length).toBeGreaterThan(0);
    expect(APP_DESCRIPTION.length).toBeGreaterThan(0);
  });
});
