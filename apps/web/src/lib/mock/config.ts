/**
 * Mock-data configuration — every provisional product value lives here,
 * flagged with the open decision that owns it (AGENTS.md §10: do not invent
 * product decisions; these are UI placeholders, not commitments).
 */
export const MOCK_CONFIG = {
  /** Simulated network latency so loading states are observable (UX-7). */
  latencyMs: 300,
  /** Seat hold length (Availability.holdExpiresInMinutes). ⏳ Q-06/Q-17. */
  holdMinutes: 10,
  /** Max seats per booking — AC-010 limit value ⏳ Q-07 (provisional: 4). */
  maxSeatsPerBooking: 4,
  /** Currency code. ⏳ Q-32 (SSLCOMMERZ is BDT-oriented). */
  currency: 'BDT',
  /**
   * Flat per-class fares used by the fare summary.
   * ⏳ Q-13 (fare formula) — illustrative only, matching UX-3 wireframes.
   */
  baseFares: {
    Sleeper: 650,
    AC: 950,
    First_Class: 1400,
  } as Record<string, number>,
  /** Cancellation fee rate. ⏳ Q-17 (refund policy) — illustrative only. */
  cancellationFeeRate: 0.1,
  /** Cancellation cutoff before departure. ⏳ Q-17 — illustrative only. */
  cancellationCutoffHours: 24,
} as const;

let latencyMs: number = MOCK_CONFIG.latencyMs;

/** Tests set this to 0 for speed; the app uses MOCK_CONFIG.latencyMs. */
export function setMockLatency(ms: number): void {
  latencyMs = ms;
}

export function getMockLatency(): number {
  return latencyMs;
}
