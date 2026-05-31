/**
 * SSR-host context — threads the request hostname from server render through
 * to React components so they can decide things like noindex BEFORE the HTML
 * is serialized. Without this, host-dependent decisions had to live in
 * useEffect (post-hydration) — meaning Googlebot received the SSR snapshot
 * with no `<meta name="robots" content="noindex">` and could index it before
 * re-crawling the JS-rendered version.
 *
 * On the server: entry-server.tsx receives `host` from the Express handler
 *                and wraps the render tree in <SSRHostProvider value={host}>.
 *
 * On the client: main.tsx passes `window.location.hostname` so the hydrated
 *                tree matches the SSR output (no React mismatch warning).
 *
 * Components should call `useResolvedHost()` instead of touching `window`
 * directly when they need to make host-based decisions during render.
 */
import { createContext, useContext, type ReactNode } from 'react';

const SSRHostContext = createContext<string | null>(null);

export function SSRHostProvider({ host, children }: { host: string | null; children: ReactNode }) {
  return <SSRHostContext.Provider value={host}>{children}</SSRHostContext.Provider>;
}

/**
 * Returns the lowercase hostname for the current request. Works in both SSR
 * (from the provider) and CSR (falls back to `window.location.hostname`).
 * Returns `null` if neither is available — callers should treat that as
 * "unknown" and apply the safe default.
 */
export function useResolvedHost(): string | null {
  const ctx = useContext(SSRHostContext);
  if (ctx) return ctx.toLowerCase();
  if (typeof window !== 'undefined' && window.location?.hostname) {
    return window.location.hostname.toLowerCase();
  }
  return null;
}

/**
 * Pure host classifier — same logic in both SSR and CSR. The previous
 * `isPreviewHost()` in site-url.ts only worked client-side because it touched
 * `window`. This version takes the host as an argument so the server can
 * call it during SSR.
 *
 * Production hosts (indexable):
 *   - scanoraai.com
 *   - www.scanoraai.com
 *
 * Non-prod hosts (noindex):
 *   - *.airoapp.ai (builder previews)
 *   - test.scanoraai.com / staging.scanoraai.com / any other *.scanoraai.com
 *   - localhost / 127.0.0.1 / *.local
 *   - null / unknown → noindex (fail safe)
 */
export function isPreviewHostname(host: string | null): boolean {
  if (!host) return true; // unknown host → fail safe to noindex
  const h = host.toLowerCase();
  if (h.endsWith('.airoapp.ai') || h === 'airoapp.ai') return true;
  if (h === 'scanoraai.com' || h === 'www.scanoraai.com') return false;
  if (h.endsWith('.scanoraai.com')) return true;
  if (h === 'localhost' || h === '127.0.0.1' || h.endsWith('.local')) return true;
  return false;
}
