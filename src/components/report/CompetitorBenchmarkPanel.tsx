/**
 * CompetitorBenchmarkPanel
 * ────────────────────────
 * Renders a "Compare to a rival URL" widget on the audit-results page.
 *
 * UX flow:
 *   1. Collapsed by default — a single "Compare to a competitor" button.
 *      Users who don't care never see it.
 *   2. Expand → text input for the rival URL + "Run comparison" button.
 *   3. Loading state while POST /api/competitor-benchmark runs (~10–15s
 *      because it fires 10 PSI calls internally).
 *   4. Results: score strip + 6-row metric table with verdict badges.
 *   5. Error state: clear message + retry.
 *
 * Honesty surface:
 *   - "incomparable" rows are shown as "—" with a tooltip explaining why
 *     (missing CrUX data, PSI unavailable, etc.).
 *   - "tie" rows show "≈ Tie" in neutral grey — not a win for either side.
 *   - Rate-limit 429 shows a human-readable "try again in X minutes" message.
 *   - We never claim a winner when the gap is within the noise floor.
 *
 * Why a separate component file:
 *   audit-results.tsx is already 167 KB. Adding another 200+ lines inline
 *   would push it past the 500-line guideline for a single component. This
 *   file is self-contained and lazy-loaded via the parent's <LazyPanel>.
 */
import { useState, useRef } from 'react';
import type { ReactElement } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronDown,
  ChevronUp,
  TrendingUp,
  TrendingDown,
  Minus,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  BarChart2,
} from 'lucide-react';

// ── Types (mirrors competitor-benchmark.ts output) ────────────────────────────

type Verdict = 'user-wins' | 'rival-wins' | 'tie' | 'incomparable';

interface MetricRow {
  metric: string;
  label: string;
  units: string;
  userValue: number | null;
  rivalValue: number | null;
  delta: number | null;
  deltaPct: number | null;
  lowerIsBetter: boolean;
  verdict: Verdict;
}

interface BenchmarkResult {
  userUrl: string;
  rivalUrl: string;
  scoredAt: string;
  metrics: MetricRow[];
  headline: string;
  userOverallWinner: boolean;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtValue(v: number | null, units: string, metric: string): string {
  if (v == null) return '—';
  if (metric === 'CLS') return v.toFixed(3);
  if (metric === 'Score') return String(Math.round(v));
  // ms values: show as seconds when ≥ 1000
  if (units === 'ms' && v >= 1000) return `${(v / 1000).toFixed(2)} s`;
  if (units === 'ms') return `${Math.round(v)} ms`;
  return String(v);
}

function verdictBadge(row: MetricRow): ReactElement {
  const { verdict, delta, deltaPct, lowerIsBetter, units, metric } = row;

  if (verdict === 'incomparable') {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full"
        style={{ background: 'rgba(100,116,139,0.12)', color: '#64748b', border: '1px solid rgba(100,116,139,0.2)' }}
        title="One or both sides are missing this metric — we can't make a fair comparison."
      >
        <HelpCircle size={10} /> N/A
      </span>
    );
  }

  if (verdict === 'tie') {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full"
        style={{ background: 'rgba(100,116,139,0.12)', color: '#94a3b8', border: '1px solid rgba(100,116,139,0.2)' }}
        title="Gap is within the noise floor — effectively tied."
      >
        <Minus size={10} /> ≈ Tie
      </span>
    );
  }

  const userWins = verdict === 'user-wins';
  const color = userWins ? '#86efac' : '#fca5a5';
  const bg = userWins ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)';
  const border = userWins ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)';
  const Icon = userWins ? TrendingUp : TrendingDown;

  // Format the gap for the tooltip
  let gapStr = '';
  if (delta != null && deltaPct != null) {
    const absVal = Math.abs(delta);
    const absPct = Math.abs(deltaPct);
    if (metric === 'CLS') {
      gapStr = `gap: ${absVal.toFixed(3)} (${absPct.toFixed(1)}%)`;
    } else if (units === 'ms' && absVal >= 1000) {
      gapStr = `gap: ${(absVal / 1000).toFixed(2)} s (${absPct.toFixed(1)}%)`;
    } else if (units === 'ms') {
      gapStr = `gap: ${Math.round(absVal)} ms (${absPct.toFixed(1)}%)`;
    } else {
      gapStr = `gap: ${absPct.toFixed(1)}%`;
    }
  }
  const direction = lowerIsBetter
    ? userWins ? 'Your site is faster' : 'Rival site is faster'
    : userWins ? 'Your score is higher' : 'Rival score is higher';

  return (
    <span
      className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full"
      style={{ background: bg, color, border: `1px solid ${border}` }}
      title={`${direction}${gapStr ? ` — ${gapStr}` : ''}`}
    >
      <Icon size={10} />
      {userWins ? 'You win' : 'Rival wins'}
    </span>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface Props {
  /** The URL that was just audited — pre-fills the "your site" side. */
  auditedUrl: string;
}

export default function CompetitorBenchmarkPanel({ auditedUrl }: Props): ReactElement {
  const [open, setOpen] = useState(false);
  const [rivalUrl, setRivalUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BenchmarkResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function runBenchmark(): Promise<void> {
    const trimmed = rivalUrl.trim();
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }
    // Basic client-side URL check before burning a server round-trip
    try {
      const u = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('bad protocol');
    } catch {
      setError('Please enter a valid URL (e.g. https://competitor.com).');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch('/api/competitor-benchmark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userUrl: auditedUrl, rivalUrl: trimmed.startsWith('http') ? trimmed : `https://${trimmed}` }),
      });
      const body = (await res.json()) as { benchmark?: BenchmarkResult; error?: string; retryAfterSecs?: number };

      if (res.status === 429) {
        const mins = body.retryAfterSecs ? Math.ceil(body.retryAfterSecs / 60) : 10;
        setError(`Rate limited — benchmarking uses 10 PageSpeed calls per request. Please try again in ${mins} minute${mins === 1 ? '' : 's'}.`);
        setLoading(false);
        return;
      }
      if (!res.ok || !body.benchmark) {
        setError(body.error ?? `Server returned ${res.status}.`);
        setLoading(false);
        return;
      }
      setResult(body.benchmark);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  }

  // Score delta for the headline strip
  const scoreRow = result?.metrics.find((m) => m.metric === 'Score');
  const userScore = scoreRow?.userValue ?? null;
  const rivalScore = scoreRow?.rivalValue ?? null;

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: '#1a1a2e', border: '1px solid #2d2d4e' }}
    >
      {/* ── Header / toggle ── */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.02]"
        aria-expanded={open}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.25)' }}
          >
            <BarChart2 size={15} style={{ color: '#818cf8' }} />
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: '#f1f5f9' }}>
              Compare to a competitor
            </p>
            <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>
              Side-by-side LCP, CLS, INP, TBT, FCP &amp; performance score
            </p>
          </div>
        </div>
        {open ? (
          <ChevronUp size={16} style={{ color: '#64748b', flexShrink: 0 }} />
        ) : (
          <ChevronDown size={16} style={{ color: '#64748b', flexShrink: 0 }} />
        )}
      </button>

      {/* ── Expandable body ── */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' as const }}
            style={{ overflow: 'hidden' }}
          >
            <div className="px-5 pb-5 pt-1">
              {/* Divider */}
              <div className="mb-4" style={{ borderTop: '1px solid #2d2d4e' }} />

              {/* Input row */}
              <div className="flex gap-2 mb-4">
                <div className="flex-1 relative">
                  <input
                    ref={inputRef}
                    type="url"
                    value={rivalUrl}
                    onChange={(e) => setRivalUrl(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') void runBenchmark(); }}
                    placeholder="https://competitor.com"
                    className="w-full h-9 px-3 rounded-lg text-sm outline-none transition-colors"
                    style={{
                      background: '#0d0f1a',
                      border: '1px solid #2d2d4e',
                      color: '#f1f5f9',
                    }}
                    disabled={loading}
                    aria-label="Competitor URL"
                  />
                </div>
                <button
                  onClick={() => void runBenchmark()}
                  disabled={loading || !rivalUrl.trim()}
                  className="h-9 px-4 rounded-lg text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  style={{ background: '#6366f1', color: '#fff' }}
                >
                  {loading ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      Running…
                    </>
                  ) : (
                    'Compare'
                  )}
                </button>
              </div>

              {/* Loading hint */}
              {loading && (
                <p className="text-xs mb-4" style={{ color: '#64748b' }}>
                  Running 10 PageSpeed calls (5 per site, mobile) — this takes ~15 seconds…
                </p>
              )}

              {/* Error */}
              {error && !loading && (
                <div
                  className="flex items-start gap-2 p-3 rounded-lg mb-4 text-sm"
                  style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', color: '#fca5a5' }}
                  role="alert"
                >
                  <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{error}</span>
                </div>
              )}

              {/* Results */}
              {result && !loading && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  {/* Headline */}
                  <div
                    className="flex items-center gap-3 p-3 rounded-xl mb-4"
                    style={{
                      background: result.userOverallWinner
                        ? 'rgba(34,197,94,0.07)'
                        : 'rgba(99,102,241,0.07)',
                      border: `1px solid ${result.userOverallWinner ? 'rgba(34,197,94,0.2)' : 'rgba(99,102,241,0.2)'}`,
                    }}
                  >
                    {result.userOverallWinner ? (
                      <CheckCircle2 size={16} style={{ color: '#86efac', flexShrink: 0 }} />
                    ) : (
                      <AlertTriangle size={16} style={{ color: '#fcd34d', flexShrink: 0 }} />
                    )}
                    <p className="text-sm font-medium" style={{ color: '#e2e8f0' }}>
                      {result.headline}
                    </p>
                  </div>

                  {/* Score strip */}
                  {userScore != null && rivalScore != null && (
                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div
                        className="p-3 rounded-xl text-center"
                        style={{ background: '#0d0f1a', border: '1px solid #2d2d4e' }}
                      >
                        <p className="text-[10px] uppercase tracking-wide mb-1" style={{ color: '#64748b' }}>
                          Your site
                        </p>
                        <p
                          className="text-2xl font-bold tabular-nums"
                          style={{ color: userScore >= rivalScore ? '#86efac' : '#fca5a5' }}
                        >
                          {Math.round(userScore)}
                        </p>
                        <p className="text-[10px] mt-0.5 truncate" style={{ color: '#475569' }}>
                          {result.userUrl.replace(/^https?:\/\//, '')}
                        </p>
                      </div>
                      <div
                        className="p-3 rounded-xl text-center"
                        style={{ background: '#0d0f1a', border: '1px solid #2d2d4e' }}
                      >
                        <p className="text-[10px] uppercase tracking-wide mb-1" style={{ color: '#64748b' }}>
                          Rival site
                        </p>
                        <p
                          className="text-2xl font-bold tabular-nums"
                          style={{ color: rivalScore > userScore ? '#86efac' : '#fca5a5' }}
                        >
                          {Math.round(rivalScore)}
                        </p>
                        <p className="text-[10px] mt-0.5 truncate" style={{ color: '#475569' }}>
                          {result.rivalUrl.replace(/^https?:\/\//, '')}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Metric table */}
                  <div
                    className="rounded-xl overflow-hidden"
                    style={{ border: '1px solid #2d2d4e' }}
                  >
                    {/* Table header */}
                    <div
                      className="grid grid-cols-4 gap-2 px-3 py-2 text-[10px] uppercase tracking-wide"
                      style={{ background: '#0d0f1a', color: '#475569', borderBottom: '1px solid #2d2d4e' }}
                    >
                      <span>Metric</span>
                      <span className="text-right">Your site</span>
                      <span className="text-right">Rival</span>
                      <span className="text-right">Verdict</span>
                    </div>

                    {result.metrics.map((row, i) => (
                      <div
                        key={row.metric}
                        className="grid grid-cols-4 gap-2 items-center px-3 py-2.5 text-sm"
                        style={{
                          borderBottom: i < result.metrics.length - 1 ? '1px solid #1e2035' : 'none',
                          background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
                        }}
                      >
                        {/* Metric name */}
                        <div>
                          <p className="font-medium text-xs" style={{ color: '#e2e8f0' }}>
                            {row.metric}
                          </p>
                          <p className="text-[10px] leading-tight mt-0.5" style={{ color: '#475569' }}>
                            {row.label}
                          </p>
                        </div>

                        {/* Your value */}
                        <p
                          className="text-right text-xs font-mono tabular-nums"
                          style={{ color: row.verdict === 'user-wins' ? '#86efac' : row.verdict === 'rival-wins' ? '#fca5a5' : '#94a3b8' }}
                        >
                          {fmtValue(row.userValue, row.units, row.metric)}
                        </p>

                        {/* Rival value */}
                        <p
                          className="text-right text-xs font-mono tabular-nums"
                          style={{ color: row.verdict === 'rival-wins' ? '#86efac' : row.verdict === 'user-wins' ? '#fca5a5' : '#94a3b8' }}
                        >
                          {fmtValue(row.rivalValue, row.units, row.metric)}
                        </p>

                        {/* Verdict badge */}
                        <div className="flex justify-end">
                          {verdictBadge(row)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Honesty footer */}
                  <p className="text-[10px] mt-3 leading-relaxed" style={{ color: '#475569' }}>
                    Mobile PageSpeed Insights · 5-run median · gaps below 5% (time) / 0.01 (CLS) / 3 pts (score) shown as ties · INP from CrUX field data only
                  </p>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
