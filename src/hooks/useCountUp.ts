/**
 * useCountUp — rAF-based animated counter with easeOutExpo.
 * Runs when `start` is true AND `target` is non-zero.
 * Re-runs if target changes (e.g. data loads after mount).
 * Safe to use in SSR (returns 0 until mounted).
 */
import { useState, useEffect, useRef } from 'react';

function easeOutExpo(t: number): number {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

export function useCountUp(
  target: number,
  start: boolean,
  duration = 1800,
): number {
  const [value, setValue] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    // Don't animate until we have a real target and the trigger fires
    if (!start || target <= 0) {
      if (target <= 0) setValue(0);
      return;
    }

    // Cancel any in-progress animation
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    let t0: number | null = null;

    function tick(now: number) {
      if (t0 === null) t0 = now;
      const p = Math.min((now - t0) / duration, 1);
      setValue(Math.round(easeOutExpo(p) * target));
      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setValue(target);
        rafRef.current = null;
      }
    }

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  // Re-run whenever target or start changes — handles late data loads
  }, [start, target, duration]);

  return value;
}
