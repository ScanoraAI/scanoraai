/**
 * ThirdPartySourcesPanel — Engine 7.0
 *
 * Displays the results from all third-party providers in a compact grid.
 * Each card shows:
 *   - Provider name + grade (if available)
 *   - Status: available / unavailable
 *   - Key facts (CO₂, cert expiry, etc.)
 *   - "Verify yourself" link to the provider's public UI
 *
 * This panel is the credibility anchor: users can click any card and
 * independently verify our number against the provider's own interface.
 */
import { ExternalLink, CheckCircle2, XCircle, Clock } from 'lucide-react';

interface ProviderFact {
  label: string;
  value: string | number | boolean | null;
  observedAt: string;
}

interface ThirdPartyResult {
  providerId: string;
  providerName: string;
  available: boolean;
  durationMs: number;
  signalCount: number;
  grade?: { letter: string; numeric?: number; summary: string };
  facts: ProviderFact[];
  source: {
    name: string;
    homepage: string;
    citationUrl: string;
    licenseNote: string;
  };
  error?: string;
  failureReason?: 'no-data' | 'timeout' | 'error' | 'disabled';
}

interface Props {
  results: ThirdPartyResult[];
}

const GRADE_COLORS: Record<string, string> = {
  'A+': '#22c55e',
  'A': '#22c55e',
  'A-': '#4ade80',
  'B+': '#86efac',
  'B': '#a3e635',
  'B-': '#bef264',
  'C+': '#fbbf24',
  'C': '#f59e0b',
  'C-': '#f97316',
  'D+': '#fb923c',
  'D': '#ef4444',
  'D-': '#dc2626',
  'E': '#dc2626',
  'F': '#b91c1c',
  'PASS': '#22c55e',
  'FAIL': '#ef4444',
  'M': '#9ca3af',
  'T': '#9ca3af',
};

function gradeColor(letter: string): string {
  return GRADE_COLORS[letter] ?? '#6366f1';
}

function formatValue(value: string | number | boolean | null): string {
  if (value === null) return 'N/A';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

export default function ThirdPartySourcesPanel({ results }: Props) {
  const available = results.filter((r) => r.available);
  const unavailable = results.filter((r) => !r.available);

  if (results.length === 0) return null;

  return (
    <div className="mt-8">
      <div className="flex items-center gap-3 mb-4">
        <h2 className="text-base font-semibold" style={{ color: '#e2e8f0' }}>
          Third-party verified sources
        </h2>
        <span
          className="text-xs px-2 py-0.5 rounded-full font-medium"
          style={{ background: 'rgba(99,102,241,0.15)', color: '#a5b4fc' }}
        >
          {available.length}/{results.length} ran
        </span>
      </div>
      <p className="text-xs mb-5" style={{ color: '#64748b' }}>
        Each result is independently verifiable — click &ldquo;Verify&rdquo; to see the same data in the
        provider&apos;s own interface.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {available.map((r) => (
          <ProviderCard key={r.providerId} result={r} />
        ))}
        {unavailable.map((r) => (
          <UnavailableCard key={r.providerId} result={r} />
        ))}
      </div>
    </div>
  );
}

function ProviderCard({ result }: { result: ThirdPartyResult }) {
  const topFacts = result.facts.slice(0, 3);

  return (
    <div
      className="rounded-xl border p-4 flex flex-col gap-3"
      style={{
        borderColor: 'rgba(255,255,255,0.08)',
        background: 'rgba(255,255,255,0.03)',
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <CheckCircle2 className="shrink-0 w-3.5 h-3.5" style={{ color: '#22c55e' }} />
          <span className="text-xs font-medium truncate" style={{ color: '#e2e8f0' }}>
            {result.providerName}
          </span>
        </div>
        {result.grade && (
          <span
            className="shrink-0 text-sm font-bold px-2 py-0.5 rounded"
            style={{
              color: gradeColor(result.grade.letter),
              background: `${gradeColor(result.grade.letter)}18`,
            }}
          >
            {result.grade.letter}
          </span>
        )}
      </div>

      {/* Grade summary */}
      {result.grade?.summary && (
        <p className="text-[11px] leading-relaxed" style={{ color: '#94a3b8' }}>
          {result.grade.summary}
        </p>
      )}

      {/* Facts */}
      {topFacts.length > 0 && (
        <div className="space-y-1.5">
          {topFacts.map((fact, i) => (
            <div key={i} className="flex items-center justify-between gap-2">
              <span className="text-[11px]" style={{ color: '#64748b' }}>
                {fact.label}
              </span>
              <span className="text-[11px] font-medium" style={{ color: '#cbd5e1' }}>
                {formatValue(fact.value)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 mt-auto pt-2 border-t" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-1">
          <Clock className="w-3 h-3" style={{ color: '#475569' }} />
          <span className="text-[10px]" style={{ color: '#475569' }}>
            {result.durationMs < 1000
              ? `${result.durationMs}ms`
              : `${(result.durationMs / 1000).toFixed(1)}s`}
          </span>
        </div>
        {result.source.citationUrl && (
          <a
            href={result.source.citationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-[10px] hover:opacity-80 transition-opacity"
            style={{ color: '#6366f1' }}
          >
            Verify
            <ExternalLink className="w-2.5 h-2.5" />
          </a>
        )}
      </div>
    </div>
  );
}

/**
 * Map known error signatures to a one-click remediation hint.
 *
 * The vast majority of "infrastructure" failures we see in production
 * fall into a small handful of fixable buckets — most commonly, an
 * upstream API that requires a separate enablement step in Google Cloud
 * Console even though the API key itself is valid. Surfacing a direct
 * deep-link saves the operator the round-trip of recognising what an
 * HTTP 403 on a specific endpoint actually means.
 *
 * Returns null when the error has no known remediation — in that case
 * the UI falls back to the plain text reason.
 */
function getRemediationHint(
  providerId: string,
  errorMessage: string | undefined,
): { label: string; href: string; helpText: string } | null {
  if (!errorMessage) return null;
  // Safe Browsing returns HTTP 403 when the PSI key exists but the
  // Safe Browsing API hasn't been enabled on the same Google Cloud
  // project. The fix is a single click in Cloud Console.
  if (providerId === 'safe-browsing' && /HTTP 403/i.test(errorMessage)) {
    return {
      label: 'Enable Safe Browsing API',
      href: 'https://console.cloud.google.com/apis/library/safebrowsing.googleapis.com',
      helpText: 'Free, 10k queries/day. Enable on the same project as your PageSpeed key.',
    };
  }
  return null;
}

function UnavailableCard({ result }: { result: ThirdPartyResult }) {
  // Honest disclosure: tell the user *why* this source didn't run.
  // 'no-data' = expected (e.g. low-traffic CrUX, no archive snapshots,
  // optional API key not configured). 'timeout' / 'error' = infrastructure
  // hiccup. Shown plainly so users don't conflate the two.
  const reasonText: Record<NonNullable<ThirdPartyResult['failureReason']>, string> = {
    'no-data': 'Ran, but had no data to report for this site.',
    'timeout': 'Upstream took too long — provider timed out.',
    'error': 'Upstream returned an error or was unreachable.',
    'disabled': 'Independent rendered accessibility was not measured.',
  };
  const message = result.failureReason
    ? reasonText[result.failureReason]
    : 'Unavailable this run — result not cached or upstream rate-limited.';

  return (
    <div
      className="rounded-xl border p-4 flex flex-col gap-2 opacity-50"
      style={{
        borderColor: 'rgba(255,255,255,0.05)',
        background: 'rgba(255,255,255,0.01)',
      }}
    >
      <div className="flex items-center gap-2">
        <XCircle className="shrink-0 w-3.5 h-3.5" style={{ color: '#475569' }} />
        <span className="text-xs font-medium" style={{ color: '#64748b' }}>
          {result.providerName}
        </span>
      </div>
      <p className="text-[11px]" style={{ color: '#475569' }}>
        {message}
      </p>
      {/*
        Show the upstream error message when we have one — the orchestrator
        captures it for 'timeout' and 'error' cases. Helps operators tell
        "API key not enabled" from "network timeout" without digging into
        server logs.
      */}
      {result.failureReason !== 'no-data' && result.error && (
        <p className="text-[10px] font-mono" style={{ color: '#64748b' }}>
          {result.failureReason === 'disabled' ? result.error : result.error.length > 120 ? result.error.slice(0, 120) + '…' : result.error}
        </p>
      )}
      {/*
        One-click remediation when we recognise a fixable error
        (currently: Safe Browsing API not enabled on Cloud Console).
        Bumps opacity back up so the actionable element doesn't fight
        the dimmed unavailable styling.
      */}
      {(() => {
        const hint = getRemediationHint(result.providerId, result.error);
        if (!hint) return null;
        return (
          <a
            href={hint.href}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium rounded px-2 py-1 transition-colors hover:opacity-100"
            style={{
              color: '#a5b4fc',
              background: 'rgba(99,102,241,0.10)',
              border: '1px solid rgba(99,102,241,0.25)',
              opacity: 1, // override parent opacity-50
              alignSelf: 'flex-start',
            }}
            title={hint.helpText}
          >
            <ExternalLink className="w-3 h-3" />
            {hint.label}
          </a>
        );
      })()}
      {result.source.licenseNote && (
        <p className="text-[10px]" style={{ color: '#334155' }}>
          {result.source.licenseNote}
        </p>
      )}
    </div>
  );
}
