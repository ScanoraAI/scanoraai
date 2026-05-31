/**
 * server-location.ts — Detect where this audit server actually runs.
 *
 * For a long time we hard-coded "Mumbai, India" as the displayed server
 * location. That was wrong: the audit container can be anywhere, and we
 * have no business asserting a city we never verified. Showing a fake
 * location undermines every other honesty claim in the audit.
 *
 * What this module does
 * ─────────────────────
 *   - On first call, hits a free IP geolocation service to discover the
 *     egress city + country of the process.
 *   - Caches the result for the lifetime of the process. Containers are
 *     short-lived; re-fetching on every audit would be wasteful and
 *     fragile.
 *   - Has an aggressive timeout (3s) and falls back to a clearly-labelled
 *     "Unknown" string if the API is unreachable. Never throws.
 *
 * Why ipapi.co
 * ─────────────
 *   No auth, generous free tier (1000/day, we use ~1/day), returns city +
 *   country in a single GET. We're not married to it — if it ever
 *   degrades, swap the URL constant for ip-api.com or ipinfo.io.
 *
 * Override
 * ────────
 *   Setting SERVER_LOCATION env var bypasses geolocation entirely. Useful
 *   for local dev, tests, and any deployment where you'd rather hard-code
 *   the city (e.g. on a fixed-region serverless platform).
 */

const GEOLOCATION_URL = 'https://ipapi.co/json/';
const FETCH_TIMEOUT_MS = 3_000;

let cachedLocation: string | null = null;
let inflight: Promise<string> | null = null;

interface IpApiResponse {
  city?: string;
  region?: string;
  country_name?: string;
  country?: string;
  error?: boolean;
}

/**
 * Returns a human-readable location string for the audit server.
 *
 * Examples of what callers might see:
 *   - "Singapore, Singapore"     (geolocation succeeded)
 *   - "Mumbai, India"            (geolocation succeeded OR override env)
 *   - "Unknown location"         (geolocation failed and no override set)
 *
 * Always resolves; never throws. Caches the first successful answer for
 * the lifetime of the process.
 */
export async function getServerLocation(): Promise<string> {
  // Explicit override wins over everything. Operators who deploy to a
  // known fixed region can short-circuit the lookup entirely.
  const override = process.env['SERVER_LOCATION'];
  if (override && override.trim().length > 0) {
    return override.trim();
  }

  if (cachedLocation) return cachedLocation;
  if (inflight) return inflight;

  inflight = (async () => {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
      try {
        const res = await fetch(GEOLOCATION_URL, {
          signal: ctrl.signal,
          headers: {
            // Identify ourselves so the upstream operator can throttle us
            // if we ever start abusing their free tier.
            'User-Agent': 'ScanoraAI-ServerLocator/1.0 (+https://scanoraai.com)',
            Accept: 'application/json',
          },
        });
        clearTimeout(t);
        if (!res.ok) {
          // 429s are common on the free tier under load; we just give up
          // for this process lifetime rather than retry storm them.
           
          console.warn('[server-location.lookup.failed]', JSON.stringify({
            status: res.status,
            statusText: res.statusText,
          }));
          cachedLocation = 'Unknown location';
          return cachedLocation;
        }
        const body = (await res.json()) as IpApiResponse;
        if (body.error) {
          cachedLocation = 'Unknown location';
          return cachedLocation;
        }
        // Compose a friendly display string. We prefer "City, Country"
        // when both are present; fall back to whichever we got.
        const city = (body.city ?? '').trim();
        const country = (body.country_name ?? body.country ?? '').trim();
        if (city && country) {
          cachedLocation = `${city}, ${country}`;
        } else if (country) {
          cachedLocation = country;
        } else if (city) {
          cachedLocation = city;
        } else {
          cachedLocation = 'Unknown location';
        }
        // eslint-disable-next-line no-console
        console.log('[server-location.detected]', JSON.stringify({ location: cachedLocation }));
        return cachedLocation;
      } finally {
        clearTimeout(t);
      }
    } catch (err) {
      // Network down, DNS issue, abort — any of these mean we just don't
      // know the location, and saying so is more honest than guessing.
       
      console.warn('[server-location.lookup.error]', JSON.stringify({
        error: err instanceof Error ? err.message : String(err),
      }));
      cachedLocation = 'Unknown location';
      return cachedLocation;
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

/**
 * Returns the cached location synchronously, or null if not yet detected.
 * Use this only when you're sure getServerLocation() has been called at
 * least once during this process. The audit handler awaits the async
 * version, so this is mostly useful for tests and admin endpoints.
 */
export function getCachedServerLocation(): string | null {
  return cachedLocation;
}

/**
 * Test-only: clear the cache so tests can simulate a fresh process.
 * Production code should never call this.
 */
export function _resetServerLocationCacheForTests(): void {
  cachedLocation = null;
  inflight = null;
}
