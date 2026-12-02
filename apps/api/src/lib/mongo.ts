/**
 * Mongo error translation (ARC-5 §5.4: repositories translate Mongo errors,
 * never swallow them).
 */

/** True for MongoDB duplicate-key failures (E11000) → map to 409 conflicts. */
export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}
