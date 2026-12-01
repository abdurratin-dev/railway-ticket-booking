import { describe, expect, it } from 'vitest';
import { API_PREFIX, ERROR_CODES, type ErrorCode } from './index';

describe('contracts', () => {
  it('exposes the provisional API prefix', () => {
    expect(API_PREFIX).toBe('/api/v1');
  });

  it('has unique UPPER_SNAKE error codes', () => {
    const values = Object.values(ERROR_CODES);
    expect(new Set(values).size).toBe(values.length);
    for (const value of values) {
      expect(value).toMatch(/^[A-Z][A-Z0-9_]*$/);
    }
  });

  it('types every value as ErrorCode', () => {
    const sample: ErrorCode = ERROR_CODES.VALIDATION_ERROR;
    expect(sample).toBe('VALIDATION_ERROR');
  });
});
