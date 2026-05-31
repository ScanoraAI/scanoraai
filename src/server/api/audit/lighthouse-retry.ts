/**
 * lighthouse-retry.ts — Thin wrapper around fetchLighthouse with one retry.
 *
 * Extracted from POST.ts so runner.ts can import it without circular deps.
 * POST.ts also imports this module (replacing its inline function).
 */

import { fetchLighthouse } from '../../../lib/pagespeed.js';
import type { LighthouseMetrics } from '../../../lib/pagespeed.js';

export async function fetchLighthouseWithRetry(
  url: string,
  psiApiKey?: string,
): Promise<LighthouseMetrics | null> {
  const first = await fetchLighthouse(url, 'desktop', psiApiKey);
  if (first !== null) return first;

  console.log(`[pagespeed] All 5 runs returned null for ${url} — retrying once more…`);
  await new Promise<void>(resolve => setTimeout(resolve, 5_000));

  const second = await fetchLighthouse(url, 'desktop', psiApiKey);
  if (second !== null) return second;

  console.warn(`[pagespeed] Retry also failed for ${url} — no Lighthouse data available`);
  return null;
}
