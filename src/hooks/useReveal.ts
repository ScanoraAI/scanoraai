/**
 * useReveal — IntersectionObserver-based scroll-reveal hook.
 *
 * Pair with the `.reveal-up` CSS class in src/styles/globals.css.
 *
 *   const ref = useReveal<HTMLDivElement>();
 *   <div ref={ref} className="reveal-up">…</div>
 *
 * Why not framer-motion's `whileInView`?
 *   Framer-motion components SSR with `style="opacity:0"` baked into the
 *   static HTML. That's invisible to crawlers running JS pre-hydration,
 *   and to anyone on a slow connection between first paint and hydrate.
 *   This hook keeps the *initial* opacity:0 in CSS (which Googlebot's
 *   renderer respects), and toggles `.in-view` once the element scrolls
 *   into view. The cascade + observer model is more robust for SEO and
 *   no-JS fallback (paired with the index.html <noscript> override).
 *
 * SSR-safe: the hook does nothing during render. The observer is created
 * inside useEffect, which only runs in the browser.
 *
 * Reduced-motion: the CSS rule already disables the fade for users with
 * `prefers-reduced-motion: reduce`. The observer still toggles `.in-view`
 * so any non-reveal styling that depends on visibility still works.
 *
 * Once-only: by default the hook unobserves after the first reveal — the
 * element stays visible if it scrolls back out. Pass `{ once: false }` to
 * keep observing (e.g. for re-fade effects).
 */
import { useEffect, useRef } from 'react';

export interface UseRevealOptions {
  /** Reveal threshold (0–1). Default 0.15 = 15% of element visible. */
  threshold?: number;
  /** rootMargin string passed to IntersectionObserver. Default '0px 0px -10% 0px'. */
  rootMargin?: string;
  /** When true (default), unobserve after first reveal. */
  once?: boolean;
}

export function useReveal<T extends HTMLElement = HTMLDivElement>(
  options: UseRevealOptions = {},
) {
  const { threshold = 0.15, rootMargin = '0px 0px -10% 0px', once = true } = options;
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    // Defensive: SSR-safe guard. useEffect only runs client-side, but if a
    // test or unusual environment polyfills `window` without IO, fall back
    // to immediate reveal so content is never permanently hidden.
    if (typeof IntersectionObserver === 'undefined') {
      node.classList.add('in-view');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            entry.target.classList.remove('in-view');
          }
        }
      },
      { threshold, rootMargin },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold, rootMargin, once]);

  return ref;
}
