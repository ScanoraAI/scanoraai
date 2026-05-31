/**
 * Provider: Google Safe Browsing v4 (malware / phishing / unwanted-software check)
 *
 * Endpoint: POST https://safebrowsing.googleapis.com/v4/threatMatches:find
 *
 * Uses the existing PSI API key. The Safe Browsing API has to be enabled
 * on the same Google Cloud project as the PageSpeed Insights API. If it
 * isn't, we get a 403 — and we treat that exactly like any other failure
 * (return null, never assume safe).
 *
 * Free tier: 10,000 requests/day. We send one request per audit, so a
 * site running 100 audits a day uses 1% of the free quota.
 *
 * Critical honesty rule: if the API call fails for ANY reason, we MUST
 * return null. We must NEVER infer "site is clean" from a failed call.
 * That would be the worst possible kind of false negative.
 *
 * Verify URL: https://transparencyreport.google.com/safe-browsing/search?url=<url>
 */
import type { Provider, ProviderResult } from './types.js';
import { fetchWithProviderTimeout } from './types.js';
import type { AuditSignal, RealProbeData } from '../ai-engine.js';

const SAFE_BROWSING_API = 'https://safebrowsing.googleapis.com/v4/threatMatches:find';
const VERIFY_URL = 'https://transparencyreport.google.com/safe-browsing/search';

interface ThreatMatch {
  threatType?: unknown;
  platformType?: unknown;
  threat?: { url?: unknown };
}

interface SafeBrowsingResponse {
  matches?: unknown;
}

/** Read the Safe Browsing key. Reuses the PSI key by default. */
async function getSafeBrowsingKey(): Promise<string | null> {
  try {
    const { getSecret } = await import('@/lib/secrets');
    return (
      getSecret('SAFE_BROWSING_API_KEY') ??
      getSecret('PAGESPEED_API_KEY') ??
      null
    ) as string | null;
  } catch {
    return null;
  }
}

export const safeBrowsingProvider: Provider = {
  id: 'safe-browsing',
  name: 'Google Safe Browsing',
  defaultTimeoutMs: 8_000,

  async run(url: string, _probe: RealProbeData | undefined, signal: AbortSignal): Promise<ProviderResult | null> {
    const start = Date.now();
    const key = await getSafeBrowsingKey();
    // No key configured at all → graceful no-data. The PSI key is sometimes
    // not enabled for the Safe Browsing API in Google Cloud Console; that's
    // a user-side configuration choice, not an infrastructure failure.
    if (!key) return null;

    const body = {
      client: { clientId: 'scanoraai', clientVersion: '7.0.0' },
      threatInfo: {
        threatTypes: [
          'MALWARE',
          'SOCIAL_ENGINEERING',     // = phishing
          'UNWANTED_SOFTWARE',
          'POTENTIALLY_HARMFUL_APPLICATION',
        ],
        platformTypes: ['ANY_PLATFORM'],
        threatEntryTypes: ['URL'],
        threatEntries: [{ url }],
      },
    };

    let raw: SafeBrowsingResponse;
    try {
      const res = await fetchWithProviderTimeout(
        `${SAFE_BROWSING_API}?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify(body),
        },
        8_000,
        signal,
      );
      if (!res.ok) {
        // A 4xx/5xx is an infrastructure problem (key not enabled for
        // Safe Browsing API, quota exhausted, network failure). Throw so
        // the orchestrator classifies this as 'error' rather than the
        // softer 'no-data', and the UnavailableCard explains accurately.
        throw new Error(`Safe Browsing HTTP ${res.status}`);
      }
      const json = (await res.json()) as unknown;
      if (!json || typeof json !== 'object') {
        throw new Error('Safe Browsing returned non-JSON response');
      }
      raw = json as SafeBrowsingResponse;
    } catch (err) {
      // Re-throw so orchestrator records failureReason='error' with the
      // actual error message surfaced in the UnavailableCard.
      if (err instanceof Error) throw err;
      throw new Error('Safe Browsing fetch failed');
    }

    const matches: ThreatMatch[] = Array.isArray(raw.matches) ? (raw.matches as ThreatMatch[]) : [];
    const observedAt = new Date().toISOString();
    const citationUrl = `${VERIFY_URL}?url=${encodeURIComponent(url)}`;
    const signals: AuditSignal[] = [];

    if (matches.length === 0) {
      // Clean — emit a single Pass signal so the user sees the source ran.
      signals.push({
        id: 'safe-browsing:clean',
        category: 'security',
        title: 'Google Safe Browsing: clean',
        description: 'No malware, phishing, or unwanted-software signatures match this URL.',
        severity: 'Pass',
        impact: 'Browsers (Chrome, Firefox, Safari) will not show interstitial warnings for this URL.',
        detail: `Verify at ${citationUrl}.`,
        fixTime: 'N/A',
        scoreDeduction: 0,
        confidence: 'verified',
        confidenceLabel: 'VERIFIED',
        confidenceReason: 'Empty matches[] from Google Safe Browsing v4 = no listed threats.',
        impactScore: 0,
        effortScore: 0,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: 'Google Safe Browsing',
      });
    } else {
      // Threats found — this is the highest-severity finding the engine can emit.
      // Each match becomes a Critical signal with raw threat type cited.
      for (const m of matches) {
        const tt = typeof m.threatType === 'string' ? m.threatType : 'UNKNOWN';
        const label =
          tt === 'MALWARE' ? 'Malware'
          : tt === 'SOCIAL_ENGINEERING' ? 'Phishing / social engineering'
          : tt === 'UNWANTED_SOFTWARE' ? 'Unwanted software'
          : tt === 'POTENTIALLY_HARMFUL_APPLICATION' ? 'Potentially harmful application'
          : `Threat: ${tt}`;
        signals.push({
          id: `safe-browsing:${tt.toLowerCase()}`,
          category: 'security',
          title: `${label} flagged by Google Safe Browsing`,
          description: 'This URL is on Google Safe Browsing\'s threat list.',
          severity: 'Critical',
          impact:
            'Chrome, Firefox, and Safari will show a full-page red warning to every visitor. ' +
            'Search rankings collapse. Email clients will block links to the domain.',
          detail:
            `Threat type: ${tt}. Once cleaned, request a review at https://search.google.com/search-console/security-issues. ` +
            `Verify at ${citationUrl}.`,
          fixTime: 'Urgent — see Search Console',
          scoreDeduction: 50, // dominates the score
          confidence: 'verified',
          confidenceLabel: 'VERIFIED',
          confidenceReason: 'Direct match in Google Safe Browsing v4 threat list.',
          impactScore: 10,
          effortScore: 7,
          priorityScore: 0,
          sourceUrl: citationUrl,
          sourceLabel: 'Google Safe Browsing',
        });
      }
    }

    return {
      signals,
      facts: [
        {
          label: 'Google Safe Browsing',
          value: matches.length === 0 ? 'Clean' : `${matches.length} threat${matches.length === 1 ? '' : 's'} matched`,
          observedAt,
        },
      ],
      raw,
      category: 'security',
      source: {
        name: 'Google Safe Browsing',
        homepage: 'https://safebrowsing.google.com/',
        citationUrl,
        licenseNote: 'Free · 10k req/day · Uses your PSI API key',
      },
      durationMs: Date.now() - start,
    };
  },
};
