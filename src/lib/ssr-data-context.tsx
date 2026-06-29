/**
 * SSR data context — threads server-resolved page data (currently the
 * self-audit payload for /transparency) from the SSR render into React
 * components so they render real content in the initial HTML, before any
 * JavaScript runs.
 *
 * Why this exists: /transparency fetched /api/transparency in a useEffect, so
 * a direct or JS-disabled load only ever saw the "Loading self-audit data…"
 * spinner — it never resolved without client JS. This context lets
 * entry-server seed the data so the SSR snapshot shows real scores (or an
 * honest pending / last-run-failed message — never invented numbers).
 *
 * IMPORTANT: this module is client-safe (no `fs`). The server reads the file
 * via src/server/lib/self-audit-data.ts and passes the plain object in here.
 *
 * Hydration: entry-server also serializes the payload to
 * `window.__SSR_SELF_AUDIT__` and into the head, so the client's first render
 * uses the same data as the SSR output (no hydration mismatch). The page then
 * re-fetches /api/transparency on mount to pick up fresher data — existing
 * client behaviour is preserved.
 */
import { createContext, useContext, type ReactNode } from 'react';

/** Shape mirrors src/server/lib/self-audit-data.ts SelfAuditData. Kept as a
 *  structural type here so this client module has no server import. */
export interface SSRSelfAuditData {
  pending?: boolean;
  lastRunFailedAt?: string;
  scannedAt: string;
  scores: {
    overall: number;
    performance: number;
    seo: number;
    ux: number;
    design: number;
  };
  unfixedIssues: Array<{
    title: string;
    reason: string;
    severity: 'Critical' | 'Medium' | 'Low';
  }>;
  metadata: { runCount: number; scoreRange: string };
}

export interface SSRData {
  selfAudit?: SSRSelfAuditData | null;
}

/** Global key used to bridge SSR-serialized data into the client's first render. */
export const SSR_SELF_AUDIT_WINDOW_KEY = '__SSR_SELF_AUDIT__';

const SSRDataContext = createContext<SSRData>({});

export function SSRDataProvider({ value, children }: { value: SSRData; children: ReactNode }) {
  return <SSRDataContext.Provider value={value}>{children}</SSRDataContext.Provider>;
}

/**
 * Returns the server-seeded self-audit payload for the initial render.
 *
 *  - On the server: comes from the SSRDataProvider (entry-server).
 *  - On the client first render: falls back to `window.__SSR_SELF_AUDIT__`,
 *    which entry-server injected into the document head, so hydration matches.
 *  - Returns `null` when neither is present (e.g. a route that wasn't seeded),
 *    in which case the page should fetch client-side as before.
 */
export function useInitialSelfAudit(): SSRSelfAuditData | null {
  const ctx = useContext(SSRDataContext);
  if (ctx.selfAudit) return ctx.selfAudit;
  if (typeof window !== 'undefined') {
    const w = window as unknown as Record<string, SSRSelfAuditData | undefined>;
    if (w[SSR_SELF_AUDIT_WINDOW_KEY]) return w[SSR_SELF_AUDIT_WINDOW_KEY] as SSRSelfAuditData;
  }
  return null;
}

/**
 * Serialize a payload for safe embedding inside an inline <script> in the
 * document head. Escapes `<` so a `</script>` (or `<!--`) inside the JSON
 * can't break out of the script element. Server-side use only.
 */
export function serializeSSRSelfAudit(data: SSRSelfAuditData | null | undefined): string {
  if (!data) return '';
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return `<script>window.${SSR_SELF_AUDIT_WINDOW_KEY}=${json}</script>`;
}
