/** Retry ordinary PSI unavailability once, but never a verified access challenge. */
import { fetchLighthouseOutcome } from '../../../lib/pagespeed.js';
import type { LighthouseMetrics, LighthouseOutcome } from '../../../lib/pagespeed.js';

export async function fetchLighthouseWithRetryOutcome(
  url: string,
  psiApiKey?: string,
): Promise<LighthouseOutcome> {
  const first = await fetchLighthouseOutcome(url, 'desktop', psiApiKey);
  if (first.kind !== 'unavailable') return first;
  console.log(`[pagespeed] Desktop PSI unavailable for ${url} — retrying once more…`);
  await new Promise<void>(resolve => setTimeout(resolve, 5_000));
  return fetchLighthouseOutcome(url, 'desktop', psiApiKey);
}

export async function fetchLighthouseWithRetry(url: string, psiApiKey?: string): Promise<LighthouseMetrics | null> {
  const outcome = await fetchLighthouseWithRetryOutcome(url, psiApiKey);
  return outcome.kind === 'measured' ? outcome.metrics : null;
}
