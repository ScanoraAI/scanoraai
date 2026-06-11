/**
 * useVerifyFix.ts
 *
 * "Verify my fix" retention hook.
 *
 * After a user applies a fix, they click "Verify Fix" on an audit signal.
 * This hook:
 *   1. Triggers a targeted re-scan of the relevant provider(s) for that signal.
 *   2. Polls for the result.
 *   3. Returns the before/after delta so the UI can show the signal moving
 *      from red to green with a score delta.
 *
 * The moat: this is the loop that converts one-time users into weekly users.
 *
 * Usage:
 *   const { verify, status, delta } = useVerifyFix(auditId, signalId);
 *   <button onClick={verify}>Verify fix</button>
 *   {status === 'improved' && <Delta delta={delta} />}
 */

import { useState, useCallback, useRef } from 'react';

export type VerifyStatus = 'idle' | 'scanning' | 'improved' | 'unchanged' | 'regressed' | 'error';

export interface VerifyResult {
  status: VerifyStatus;
  /** Score change for the affected category (positive = improvement) */
  scoreDelta: number | null;
  /** True if the specific signal is now passing */
  signalFixed: boolean;
  newAuditId: string | null;
  error: string | null;
}

const POLL_INTERVAL_MS = 4_000;
const POLL_TIMEOUT_MS  = 180_000; // 3 min

export function useVerifyFix(originalAuditId: string, signalId: string) {
  const [state, setState] = useState<VerifyResult>({
    status: 'idle',
    scoreDelta: null,
    signalFixed: false,
    newAuditId: null,
    error: null,
  });

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const verify = useCallback(async () => {
    setState({ status: 'scanning', scoreDelta: null, signalFixed: false, newAuditId: null, error: null });

    try {
      // Step 1: trigger a re-scan, scoped to just the providers that power this signal.
      const startRes = await fetch('/api/audit/verify-fix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ originalAuditId, signalId }),
      });

      if (!startRes.ok) {
        const text = await startRes.text();
        setState(s => ({ ...s, status: 'error', error: `Failed to start re-scan: ${text}` }));
        return;
      }

      const { newAuditId } = await startRes.json() as { newAuditId: string };

      // Step 2: poll until the new audit is complete.
      const deadline = Date.now() + POLL_TIMEOUT_MS;

      pollRef.current = setInterval(async () => {
        if (Date.now() > deadline) {
          stopPolling();
          setState(s => ({ ...s, status: 'error', error: 'Verify timed out. Try again.' }));
          return;
        }

        try {
          const res = await fetch(`/api/audit/${newAuditId}/verify-result?originalAuditId=${originalAuditId}&signalId=${signalId}`);
          if (!res.ok) return; // transient — keep polling

          const data = await res.json() as {
            ready: boolean;
            scoreDelta?: number;
            signalFixed?: boolean;
          };

          if (!data.ready) return;

          stopPolling();

          const delta = data.scoreDelta ?? 0;
          const fixed = data.signalFixed ?? false;

          setState({
            status: delta > 0 ? 'improved' : delta < 0 ? 'regressed' : 'unchanged',
            scoreDelta: delta,
            signalFixed: fixed,
            newAuditId,
            error: null,
          });
        } catch {
          // transient network error — keep polling
        }
      }, POLL_INTERVAL_MS);

    } catch (err) {
      setState(s => ({
        ...s,
        status: 'error',
        error: err instanceof Error ? err.message : 'Unknown error',
      }));
    }
  }, [originalAuditId, signalId, stopPolling]);

  return { ...state, verify };
}
