/**
 * useABTest — stable 3-way split (A/B/C) persisted in localStorage.
 *
 * Rules:
 *  - Assignment is random on first visit, then locked for the session lifetime.
 *  - Stored under `ab_<testId>` so multiple tests can coexist.
 *  - Returns the variant string ('A' | 'B' | 'C') and a `track` helper.
 *  - `track(event, props?)` fires a lightweight analytics event:
 *      - window.__abEvents array (always)
 *      - console.debug in dev
 *      - gtag / plausible / fathom if present on window
 */

import { useState, useEffect, useCallback } from 'react';

export type ABVariant = 'A' | 'B' | 'C';

export interface ABTestResult {
  variant: ABVariant;
  /** Call this to record a conversion / impression event */
  track: (event: string, props?: Record<string, unknown>) => void;
  /** True once the variant has been read from storage (avoids SSR flash) */
  ready: boolean;
}

// ─── Global event log (accessible from devtools) ─────────────────────────────
declare global {
  interface Window {
    __abEvents?: Array<{ testId: string; variant: ABVariant; event: string; ts: number; props?: Record<string, unknown> }>;
    gtag?: (...args: unknown[]) => void;
    plausible?: (event: string, opts?: { props?: Record<string, unknown> }) => void;
    fathom?: { trackGoal: (code: string, cents: number) => void };
  }
}

// ─── Winning variant override ─────────────────────────────────────────────────
// Set this to lock ALL users to a specific variant.
// Set to null to re-enable random A/B/C assignment.
const FORCED_VARIANT: ABVariant | null = 'A';

function getOrAssign(testId: string): ABVariant {
  // If a winning variant is forced, always return it
  if (FORCED_VARIANT !== null) return FORCED_VARIANT;

  const key = `ab_${testId}`;
  try {
    const stored = localStorage.getItem(key) as ABVariant | null;
    if (stored === 'A' || stored === 'B' || stored === 'C') return stored;
    // 3-way equal split
    const r = Math.random();
    const assigned: ABVariant = r < 0.333 ? 'A' : r < 0.666 ? 'B' : 'C';
    localStorage.setItem(key, assigned);
    return assigned;
  } catch {
    // localStorage blocked (private browsing, etc.) — random each render, no persistence
    const r = Math.random();
    return r < 0.333 ? 'A' : r < 0.666 ? 'B' : 'C';
  }
}

export function useABTest(testId: string): ABTestResult {
  const [variant, setVariant] = useState<ABVariant>(FORCED_VARIANT ?? 'A');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const v = getOrAssign(testId);
    setVariant(v);
    setReady(true);
  }, [testId]);

  const track = useCallback((event: string, props?: Record<string, unknown>) => {
    const entry: { testId: string; variant: ABVariant; event: string; ts: number; props?: Record<string, unknown> } = {
      testId, variant, event, ts: Date.now(),
      ...(props !== undefined ? { props } : {}),
    };

    // Always push to global log
    if (typeof window !== 'undefined') {
      window.__abEvents = window.__abEvents ?? [];
      window.__abEvents.push(entry);
    }

    if (process.env.NODE_ENV !== 'production') {
      console.debug(`[AB:${testId}] variant=${variant} event=${event}`, props ?? '');
    }

    // Fire into analytics adapters if present
    try {
      if (typeof window !== 'undefined') {
        if (window.gtag) {
          window.gtag('event', event, { ab_test: testId, ab_variant: variant, ...props });
        }
        if (window.plausible) {
          window.plausible(event, { props: { ab_test: testId, ab_variant: variant, ...props } });
        }
      }
    } catch {
      // analytics errors must never break the UI
    }
  }, [testId, variant]);

  return { variant, track, ready };
}
