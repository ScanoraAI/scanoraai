/**
 * URL validation for the audit endpoint.
 *
 * Pure, dependency-free, unit-testable. Extracted from src/server/api/audit/POST.ts
 * so the rules are visible, documented, and verifiable without spinning up Express.
 *
 * Contract:
 *   - Returns { valid: true,  normalized: <url> } when the input is a plausible
 *     public web URL.
 *   - Returns { valid: false, normalized: '', reason: <user-message> } otherwise.
 *
 * Normalization rules:
 *   - Adds `https://` when no protocol is present.
 *   - Lower-cases the hostname.
 *   - Strips a trailing `/` from the pathname (so "https://x.com/" → "https://x.com").
 *   - Rejects any port other than 80 and 443. This is deliberate (see the
 *     guard commit 4999f3a): the audit fetches user-supplied targets, and a
 *     restricted port set keeps it from probing arbitrary services. The
 *     address pin in the pinned connector is what stops SSRF; the port rule is
 *     a second, independent limit, and this docstring used to claim the
 *     opposite.
 *   - Preserves search and non-root pathnames as given.
 */

// Reserved / fake TLDs that must never reach the audit pipeline.
// NOTE: '.dev' is intentionally excluded — it is a real ICANN-delegated TLD
// (delegated 2019, widely used e.g. web.dev, vite.dev) and must be auditable.
export const FAKE_TLDS: ReadonlySet<string> = new Set([
  'test', 'local', 'invalid', 'example', 'internal', 'localhost',
  'lan', 'home', 'corp', 'intranet', 'private',
]);

// Single dictionary words that aren't real domains when used without a subdomain.
// (e.g. "hello.com" typed as a test, but NOT "google.com" which is a real site).
export const SINGLE_WORD_BLOCKLIST: ReadonlySet<string> = new Set([
  'hello', 'world', 'test', 'foo', 'bar', 'baz', 'asdf', 'qwerty',
  'random', 'website', 'site', 'page', 'domain', 'url', 'link',
  'check', 'audit', 'analyze', 'scan',
]);

export interface UrlValidationResult {
  valid: boolean;
  normalized: string;
  reason?: string;
}

export function isValidWebUrl(raw: string): UrlValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, normalized: '', reason: 'Enter a website URL to analyze (e.g. example.com).' };
  }

  // Reject if it looks like a sentence / multiple words with spaces
  if (/\s/.test(trimmed.replace(/^https?:\/\//, ''))) {
    return { valid: false, normalized: '', reason: "That doesn't look like a URL. Try something like example.com." };
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    return { valid: false, normalized: '', reason: 'Enter a valid website URL (e.g. example.com or https://example.com).' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, normalized: '', reason: 'Only http:// and https:// URLs are supported.' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, normalized: '', reason: 'Credentials inside the URL are not allowed.' };
  }

  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    return { valid: false, normalized: '', reason: 'Only standard web ports (80 and 443) are supported.' };
  }

  const hostname = parsed.hostname.toLowerCase();

  // Reject IPv4, IPv6 brackets/colons, and hex/octal/integer IP encodings
  if (
    hostname.startsWith('[') ||
    hostname.includes(':') ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) ||
    /^0x[0-9a-f]+$/i.test(hostname) ||
    /^\d+$/.test(hostname) ||
    /^(0[0-7]+|0x[0-9a-f]+|\d+)(\.(0[0-7]+|0x[0-9a-f]+|\d+)){1,3}$/i.test(hostname)
  ) {
    return { valid: false, normalized: '', reason: 'Enter a domain name, not an IP address (e.g. example.com).' };
  }

  // Must have at least one dot
  if (!hostname.includes('.')) {
    return { valid: false, normalized: '', reason: 'Enter a full domain name including the extension (e.g. example.com).' };
  }

  const parts = hostname.split('.');
  const tld = parts[parts.length - 1] ?? '';
  const sld = parts[parts.length - 2] ?? '';

  if (tld.length < 2) {
    return { valid: false, normalized: '', reason: 'Enter a valid domain extension (e.g. .com, .org, .net).' };
  }
  if (FAKE_TLDS.has(tld)) {
    return { valid: false, normalized: '', reason: `".${tld}" is not a real domain extension. Try a live website like example.com.` };
  }

  // Reject single dictionary words as the SLD only when no subdomain is present
  if (SINGLE_WORD_BLOCKLIST.has(sld) && parts.length === 2) {
    return { valid: false, normalized: '', reason: 'Enter a real website you want to analyze.' };
  }

  // Reject localhost variants
  if (hostname === 'localhost' || hostname.endsWith('.localhost')) {
    return { valid: false, normalized: '', reason: 'Localhost is not a public website. Enter a live domain.' };
  }

  // Normalize: lower-case hostname, strip trailing root '/', preserve port/path/search.
  const normalized = `${parsed.protocol}//${hostname}${parsed.port ? ':' + parsed.port : ''}${parsed.pathname === '/' ? '' : parsed.pathname}${parsed.search}`;

  return { valid: true, normalized: normalized || withProtocol };
}
