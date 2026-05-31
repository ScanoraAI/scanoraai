/**
 * Provider: Mozilla Observatory (HTTP security headers grader).
 *
 * Endpoint: POST https://observatory-api.mdn.mozilla.net/api/v2/scan?host=<host>
 *
 * Returns an A+ → F letter grade and a 0-135 score derived from per-header
 * passes/fails (HSTS, CSP, X-Frame-Options, Referrer-Policy,
 * Permissions-Policy, X-Content-Type-Options, Cross-Origin-* family,
 * Subresource Integrity, Cookies, etc).
 *
 * Why it's credible:
 *   - Mozilla brand recognition.
 *   - User can verify our exact score at https://developer.mozilla.org/en-US/observatory/analyze?host=<host>
 *   - Score is reproducible — same headers always produce the same grade.
 *
 * Honesty contract:
 *   - We surface the upstream grade verbatim — no remapping, no rounding,
 *     no editorial interpretation.
 *   - Per-header signals fire ONLY when the upstream `tests` map explicitly
 *     marks that header as failing. We do not infer failures from absence.
 *   - Failures (network error, 5xx, malformed JSON) return null. The caller
 *     surfaces this as "Mozilla Observatory unavailable" — never as "passed".
 */
import type { Provider, ProviderResult } from './types.js';
import { fetchWithProviderTimeout } from './types.js';
import type { AuditSignal, RealProbeData } from '../ai-engine.js';

const OBSERVATORY_API = 'https://observatory-api.mdn.mozilla.net/api/v2/scan';
const OBSERVATORY_PUBLIC = 'https://developer.mozilla.org/en-US/observatory/analyze';
const OBSERVATORY_HOMEPAGE = 'https://developer.mozilla.org/en-US/observatory';

/**
 * Subset of the Observatory v2 response we depend on. Every field is
 * `unknown` at the wire and validated below — we never assume the upstream
 * shape so a contract change can't crash an audit.
 */
interface ObservatoryRaw {
  grade?: unknown;
  score?: unknown;
  tests_passed?: unknown;
  tests_failed?: unknown;
  tests_quantity?: unknown;
  scanned_at?: unknown;
  status_code?: unknown;
  /**
   * v2 surfaces detailed test results under `tests`, keyed by test name.
   * Each entry has `pass: boolean`, `score_modifier: number`, `name: string`.
   */
  tests?: Record<string, unknown>;
}

interface ParsedObservatory {
  grade: string;
  score: number;
  passed: number;
  failed: number;
  total: number;
  /** Per-test pass/fail for the security headers we care about. */
  tests: Array<{ id: string; label: string; pass: boolean; modifier: number }>;
}

/** Map upstream test ids to user-facing labels. Keys we don't recognise are passed through with their raw id. */
const TEST_LABELS: Record<string, string> = {
  'content-security-policy': 'Content-Security-Policy',
  'strict-transport-security': 'Strict-Transport-Security (HSTS)',
  'x-content-type-options': 'X-Content-Type-Options',
  'x-frame-options': 'X-Frame-Options',
  'referrer-policy': 'Referrer-Policy',
  'cross-origin-resource-policy': 'Cross-Origin-Resource-Policy',
  'subresource-integrity': 'Subresource Integrity (SRI)',
  cookies: 'Cookies (Secure / HttpOnly / SameSite)',
  redirection: 'HTTPS redirection',
};

function parseObservatory(raw: ObservatoryRaw): ParsedObservatory | null {
  if (typeof raw.grade !== 'string') return null;
  if (typeof raw.score !== 'number' || !Number.isFinite(raw.score)) return null;

  const tests: ParsedObservatory['tests'] = [];
  if (raw.tests && typeof raw.tests === 'object') {
    for (const [id, entry] of Object.entries(raw.tests)) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      // pass is sometimes upstream's `result === 'passed'` or `pass: true`
      const pass = e.pass === true || e.result === 'passed' || e.score_modifier === 0;
      const modifier =
        typeof e.score_modifier === 'number' && Number.isFinite(e.score_modifier) ? e.score_modifier : 0;
      tests.push({
        id,
        label: TEST_LABELS[id] ?? id,
        pass,
        modifier,
      });
    }
  }

  return {
    grade: raw.grade,
    score: raw.score,
    passed: typeof raw.tests_passed === 'number' ? raw.tests_passed : 0,
    failed: typeof raw.tests_failed === 'number' ? raw.tests_failed : 0,
    total: typeof raw.tests_quantity === 'number' ? raw.tests_quantity : tests.length,
    tests,
  };
}

/** Map an Observatory grade to a severity. Conservative — we never invent severity. */
function severityForFailure(modifier: number): 'Critical' | 'Medium' | 'Low' {
  // Observatory modifiers are NEGATIVE numbers for failures (e.g. -25 for missing CSP).
  // -20 or worse = critical, -10 to -19 = medium, anything lighter = low.
  const m = Math.abs(modifier);
  if (m >= 20) return 'Critical';
  if (m >= 10) return 'Medium';
  return 'Low';
}

export const mozillaObservatoryProvider: Provider = {
  id: 'mozilla-observatory',
  name: 'Mozilla Observatory',
  defaultTimeoutMs: 12_000,

  async run(url: string, _probe: RealProbeData | undefined, signal: AbortSignal): Promise<ProviderResult | null> {
    const start = Date.now();
    let host: string;
    try {
      host = new URL(url).hostname;
    } catch {
      return null;
    }

    const apiUrl = `${OBSERVATORY_API}?host=${encodeURIComponent(host)}`;
    let raw: ObservatoryRaw;
    try {
      const res = await fetchWithProviderTimeout(
        apiUrl,
        {
          method: 'POST',
          headers: { 'accept': 'application/json' },
        },
        12_000,
        signal,
      );
      if (!res.ok) return null;
      const json = (await res.json()) as unknown;
      if (!json || typeof json !== 'object') return null;
      raw = json as ObservatoryRaw;
    } catch {
      return null;
    }

    const parsed = parseObservatory(raw);
    if (!parsed) return null;

    // ── Build signals from the upstream's failed tests ────────────────────
    // We ONLY emit a signal when the upstream explicitly marked a test as
    // failing. Absence in the response = no signal. This avoids the trap
    // where we'd invent a finding because a test name was missing.
    const signals: AuditSignal[] = [];
    const citationUrl = `${OBSERVATORY_PUBLIC}?host=${encodeURIComponent(host)}`;
    const observedAt = new Date().toISOString();

    for (const t of parsed.tests) {
      if (t.pass) continue; // upstream said it passed — we trust them
      const sev = severityForFailure(t.modifier);
      // Penalty cap: even if Observatory says -45, we never deduct more than 12 from
      // a single header signal — keeps one third party from dominating the score.
      const penalty = Math.min(12, Math.max(2, Math.round(Math.abs(t.modifier) / 3)));
      signals.push({
        id: `mozilla-observatory:${t.id}`,
        category: 'security',
        title: `${t.label} not configured`,
        description: `Mozilla Observatory flagged "${t.label}" as failing.`,
        severity: sev,
        impact: 'Reduces your security posture against header-based attacks (clickjacking, MIME sniffing, XSS).',
        detail:
          `Mozilla Observatory grade: ${parsed.grade} (score ${parsed.score}/135). ` +
          `This specific test failed and contributed ${t.modifier} to your score. ` +
          `Verify independently at ${citationUrl}.`,
        fixTime: '15-30 min',
        scoreDeduction: penalty,
        confidence: 'verified',
        confidenceLabel: 'VERIFIED',
        confidenceReason:
          'Score reported directly by Mozilla Observatory. Reproducible at observatory.mozilla.org.',
        impactScore: sev === 'Critical' ? 8 : sev === 'Medium' ? 5 : 3,
        effortScore: 3, // most header fixes are low-effort web-server config
        priorityScore: 0, // orchestrator computes this consistently
        sourceUrl: citationUrl,
        sourceLabel: 'Mozilla Observatory',
      });
    }

    // ── Headline grade signal — always emit so the user sees the source ──
    // This signal is `Pass`-severity if the grade is A/B (no deduction),
    // or scaled severity for C/D/F. Importantly: we DO NOT also deduct
    // here — per-test signals already deducted. This is informational.
    const headlineSev: 'Pass' | 'Low' | 'Medium' | 'Critical' =
      parsed.grade.startsWith('A') ? 'Pass' :
      parsed.grade.startsWith('B') ? 'Low' :
      parsed.grade.startsWith('C') ? 'Medium' : 'Critical';
    signals.push({
      id: 'mozilla-observatory:grade',
      category: 'security',
      title: `Mozilla Observatory: ${parsed.grade}`,
      description: `${parsed.passed}/${parsed.total} security-header tests passed.`,
      severity: headlineSev,
      impact:
        headlineSev === 'Pass'
          ? 'No action needed — your headers meet Mozilla\'s recommended baseline.'
          : 'Improving the failing headers below will lift this grade.',
      detail:
        `Score ${parsed.score}/135 from Mozilla Observatory. ` +
        `This is the same engine that powers MDN's web-security audits. ` +
        `Verify at ${citationUrl}.`,
      fixTime: 'N/A',
      scoreDeduction: 0,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'Direct API response from Mozilla Observatory v2.',
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
      sourceUrl: citationUrl,
      sourceLabel: 'Mozilla Observatory',
    });

    return {
      signals,
      facts: [
        { label: 'Mozilla Observatory grade', value: parsed.grade, observedAt },
        { label: 'Mozilla Observatory score', value: parsed.score, observedAt },
        { label: 'Header tests passed', value: `${parsed.passed}/${parsed.total}`, observedAt },
      ],
      grade: {
        letter: parsed.grade,
        numeric: parsed.score,
        summary: `${parsed.passed}/${parsed.total} security-header tests passed`,
      },
      raw,
      category: 'security',
      source: {
        name: 'Mozilla Observatory',
        homepage: OBSERVATORY_HOMEPAGE,
        citationUrl,
        licenseNote: 'Free · No API key',
      },
      durationMs: Date.now() - start,
    };
  },
};
