/**
 * useMobile — returns true when the viewport is ≤ 768px.
 * Used to disable expensive animations on mobile devices.
 */
import { useState, useEffect } from 'react';

export function useMobile(): boolean {
  // Keep the server markup and first hydration render identical. Update the
  // real viewport only after mount; the same media query handles resizing.
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener('change', handler);
    setIsMobile(mq.matches);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return isMobile;
}
