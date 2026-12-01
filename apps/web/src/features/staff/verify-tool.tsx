'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Camera, Keyboard, ScanLine, RefreshCw } from 'lucide-react';
import type { VerificationResult, VerificationVerdict } from '@railway/contracts';
import { pnrSchema } from '@railway/contracts';
import { StaffGuard } from './staff-guard';
import { VerdictCard } from './verdict-card';
import { Tabs, useTabs } from '@/components/ui/tabs';
import { Alert, Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/field';
import { ApiError } from '@/lib/mock/api';
import { verifyTicket } from '@/lib/mock/api-verification';
import { errorCopy } from '@/lib/error-copy';

/**
 * Staff verification tool (UX-5 §5.2–5.5): one screen, two entry paths
 * (manual PNR guaranteed; QR scan shown as a preview pending detection work
 * ⏳ Q-14), an assertive verdict banner, and a session-local recent list.
 * Network failure is a retryable error, explicitly distinct from INVALID.
 */

type PanelState =
  | { phase: 'idle' }
  | { phase: 'checking'; pnr: string }
  | { phase: 'verdict'; result: VerificationResult }
  | { phase: 'error'; pnr: string; message: string };

interface RecentEntry {
  key: number;
  pnr: string;
  verdict: VerificationVerdict | 'ERROR';
  label: string;
  at: string;
}

/** Demo scenarios from the mock layer (API-7 §7.9 fixtures). */
const DEMO_PNRS: ReadonlyArray<{ pnr: string; label: string }> = [
  { pnr: 'XR7K2M9Q', label: 'VALID' },
  { pnr: 'AB3P9L2X', label: 'CANCELLED' },
  { pnr: 'PNR7P3ND', label: 'NOT CONFIRMED' },
  { pnr: 'M15CH123', label: 'DIFFERENT TRIP' },
  { pnr: 'OFFLINE01', label: 'network error' },
  { pnr: 'ZZ1Q0Q0Q', label: 'INVALID' },
];

function localTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function VerifyTool() {
  return (
    <StaffGuard>
      <VerifyPanel />
    </StaffGuard>
  );
}

function VerifyPanel() {
  const [state, setState] = useState<PanelState>({ phase: 'idle' });
  const [tab, setTab] = useTabs('pnr');
  const [input, setInput] = useState('');
  const [inputError, setInputError] = useState<string | undefined>(undefined);
  const [recent, setRecent] = useState<RecentEntry[]>([]);
  const nextKey = useRef(1);

  const addRecent = (entry: Omit<RecentEntry, 'key'>): void => {
    const key = nextKey.current;
    nextKey.current += 1;
    setRecent((entries) => [{ key, ...entry }, ...entries].slice(0, 6));
  };

  // Keep the input ready for the next passenger (keyboard-wedge scanners —
  // UX-5 §5.5). Focus only, no state updates inside the effect.
  useEffect(() => {
    if (state.phase === 'idle') document.getElementById('pnr-input')?.focus();
  }, [state.phase]);

  const submit = (raw: string) => {
    const parsed = pnrSchema.safeParse(raw);
    if (!parsed.success) {
      setInputError(parsed.error.issues[0]?.message ?? 'Enter a valid PNR');
      document.getElementById('pnr-input')?.focus();
      return;
    }
    const pnr = parsed.data;
    setInputError(undefined);
    setState({ phase: 'checking', pnr });

    verifyTicket(pnr).then(
      (result) => {
        setState({ phase: 'verdict', result });
        addRecent({
          pnr: result.pnr ?? pnr,
          verdict: result.verdict,
          label: result.verdict,
          at: localTime(result.checkedAt),
        });
      },
      (error: unknown) => {
        const message =
          error instanceof ApiError
            ? errorCopy(error.code)
            : 'Something went wrong. Please try again.';
        setState({ phase: 'error', pnr, message });
        addRecent({
          pnr,
          verdict: 'ERROR',
          label: 'ERROR',
          at: localTime(new Date().toISOString()),
        });
      },
    );
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(input);
  };

  const showVerdict = state.phase === 'verdict';
  const checking = state.phase === 'checking';

  const tabs = [
    { id: 'pnr', label: 'Enter PNR', icon: <Keyboard aria-hidden="true" className="size-4" /> },
    { id: 'scan', label: 'Scan QR', icon: <ScanLine aria-hidden="true" className="size-4" /> },
  ];

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">Verify ticket</h1>
      <p className="mt-1 text-sm text-neutral-600">
        Enter a PNR or scan the ticket code — the verdict appears here immediately.
      </p>

      <div className="mt-5">
        {showVerdict ? (
          <VerdictCard
            result={state.result}
            onScanNext={() => {
              setState({ phase: 'idle' });
              setInput('');
              setInputError(undefined);
            }}
          />
        ) : (
          <>
            {state.phase === 'error' && (
              <Alert tone="danger" title="Cannot reach server" role="alert">
                <p>{state.message}</p>
                <div className="mt-3">
                  <Button variant="secondary" onClick={() => submit(state.pnr)}>
                    <RefreshCw aria-hidden="true" className="size-4" />
                    Retry
                  </Button>
                </div>
              </Alert>
            )}

            <div className={state.phase === 'error' ? 'mt-4' : undefined}>
              <Tabs items={tabs} activeId={tab} onChange={setTab} ariaLabel="Verification method">
                {tab === 'pnr' ? (
                  <form onSubmit={onSubmit} noValidate>
                    <TextField
                      id="pnr-input"
                      label="PNR"
                      required
                      autoCapitalize="characters"
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="XR7K2M9Q"
                      value={input}
                      hint="8–12 letters and digits (format ⏳ Q-43). Press Enter to verify."
                      onChange={(event) => setInput(event.target.value.toUpperCase())}
                      {...(inputError !== undefined ? { error: inputError } : {})}
                    />
                    <div className="mt-4">
                      <Button type="submit" size="lg" loading={checking} disabled={checking}>
                        {checking ? 'Checking…' : 'Verify'}
                      </Button>
                    </div>
                    <p aria-live="polite" className="sr-only">
                      {checking ? `Checking ticket ${state.pnr}…` : ''}
                    </p>
                  </form>
                ) : (
                  <div>
                    {/* Camera preview placeholder — detection is pending (⏳ Q-14):
                        no getUserMedia until QR parsing + permission flow exist. */}
                    <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-md border-2 border-dashed border-neutral-400 bg-neutral-900 text-center">
                      <Camera aria-hidden="true" className="size-10 text-white/70" />
                      <p className="px-4 text-sm font-semibold text-white">
                        Camera preview — QR detection pending
                      </p>
                      <p className="px-6 text-xs text-white/70">
                        Camera access needs HTTPS and the scan-to-verify flow ⏳ Q-14. Use manual
                        entry for now.
                      </p>
                    </div>
                    <div className="mt-4">
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setTab('pnr');
                          document.getElementById('pnr-input')?.focus();
                        }}
                      >
                        <Keyboard aria-hidden="true" className="size-4" />
                        Enter PNR manually
                      </Button>
                    </div>
                  </div>
                )}
              </Tabs>
            </div>
          </>
        )}
      </div>

      {/* Demo scenarios (mock data only) */}
      {!showVerdict && (
        <Card className="mt-6">
          <h2 className="text-sm font-semibold text-neutral-900">Demo PNRs (mock data)</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {DEMO_PNRS.map((entry) => (
              <li key={entry.pnr}>
                <button
                  type="button"
                  onClick={() => {
                    setTab('pnr');
                    setInput(entry.pnr);
                    setInputError(undefined);
                    setState({ phase: 'idle' });
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2.5 text-xs font-semibold text-neutral-800 transition-colors duration-150 ease-rail hover:border-primary-600 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                >
                  <span className="font-mono">{entry.pnr}</span>
                  <span className="text-primary-700">{entry.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Recent checks — session-local, never persisted (UX-5 §5.2) */}
      {recent.length > 0 && (
        <section className="mt-6" aria-labelledby="recent-checks">
          <h2 id="recent-checks" className="text-sm font-semibold text-neutral-900">
            Recent (this session)
          </h2>
          <ul className="mt-2 divide-y divide-neutral-100 rounded-md border border-neutral-200 bg-white">
            {recent.map((entry) => (
              <li key={entry.key} className="flex items-center gap-3 px-3 py-2 text-sm">
                <span
                  aria-hidden="true"
                  className={
                    entry.verdict === 'VALID'
                      ? 'text-success-600'
                      : entry.verdict === 'ERROR'
                        ? 'text-danger-600'
                        : entry.verdict === 'CANCELLED' || entry.verdict === 'INVALID'
                          ? 'text-danger-600'
                          : 'text-warning-600'
                  }
                >
                  {entry.verdict === 'VALID' ? '✓' : entry.verdict === 'ERROR' ? '↻' : '✗'}
                </span>
                <span className="font-mono text-xs font-bold tracking-wider text-neutral-900">
                  {entry.pnr}
                </span>
                <span className="text-neutral-600">{entry.label}</span>
                <span className="ml-auto tabular-nums text-xs text-neutral-600">{entry.at}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
