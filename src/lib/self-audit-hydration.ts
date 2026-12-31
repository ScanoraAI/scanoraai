/** Client-safe hydration data bridge for the one public full self-audit route.
 * StaticRouterProvider stays hydrate=false: using non-executable JSON instead
 * of its inline script is compatible with the existing strict CSP.
 */
import type { PublishedSelfAudit } from './self-audit-provenance';

export const SELF_AUDIT_ROUTE_ID = 'self-audit';
const ELEMENT_ID = 'ssr-self-audit-route-data';
type HydrationData = { loaderData: Record<typeof SELF_AUDIT_ROUTE_ID, PublishedSelfAudit | null> };

export function serializeSelfAuditHydration(data: PublishedSelfAudit | null | undefined): string {
  // undefined means this route wasn't rendered; null explicitly means no full report.
  if (data === undefined) return '';
  const payload: HydrationData = { loaderData: { [SELF_AUDIT_ROUTE_ID]: data } };
  const json = JSON.stringify(payload)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  return `<script id="${ELEMENT_ID}" type="application/json">${json}</script>`;
}

export function readSelfAuditHydration(): HydrationData | undefined {
  if (typeof document === 'undefined') return undefined;
  const element = document.getElementById(ELEMENT_ID);
  if (!element?.textContent) return undefined;
  try {
    const value = JSON.parse(element.textContent);
    if (value?.loaderData && Object.hasOwn(value.loaderData, SELF_AUDIT_ROUTE_ID)) {
      return { loaderData: { [SELF_AUDIT_ROUTE_ID]: value.loaderData[SELF_AUDIT_ROUTE_ID] } };
    }
  } catch { /* no valid seed; browser loader can retrieve the public report */ }
  return undefined;
}
