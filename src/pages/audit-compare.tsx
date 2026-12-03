/**
 * /audit-compare?prev=<id>&curr=<id>
 *
 * Standalone diff viewer: takes two audit IDs in the query string and
 * renders the structured diff returned by GET /api/audit-diff.
 *
 * Why a dedicated page rather than inline in /profile:
 *   - The diff payload is large (resolved + introduced + severity changes
 *     + score deltas + coverage changes). Inlining it inside the audit-
 *     history list would crowd a row that's currently a single-line click
 *     target. A separate page lets each diff get the breathing room it
 *     needs and gives users a real shareable URL ("here's the receipt
 *     for what we fixed between May 1 and May 15").
 *   - It's reachable from anywhere — the profile audit list, an email
 *     receipt, the methodology page — so gating it behind any single
 *     entry-point would limit reach.
 *   - Auth-free by design: both report IDs are already public-link
 *     tokens (anyone with /report/:id can view them). Diffing two public
 *     reports adds no exposure; we don't need to gate it.
 *
 * UX layout:
 *   1. Headline summary ("3 issues resolved · +15 overall · 14 days apart")
 *   2. Score-delta strip (5 chips: overall + 4 categories)
 *   3. Resolved section (green check rows)
 *   4. Introduced section (red triangle rows) — only if non-empty
 *   5. Severity changes section — only if non-empty
 *   6. Coverage caveats — only if non-empty, surfaced as an info banner
 *      so users understand why some categories aren't directly comparable
 */
import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSearchParams, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Minus,
  Info,
  Loader2,
  ExternalLink,
  ArrowLeft,
  ShieldAlert,
} from 'lucide-react';

interface SignalEntry {
  id: string;
  category: 'seo' | 'design' | 'ux' | 'performance';
  title: string;
  severity: 'Critical' | 'Medium' | 'Low';
}

interface SeverityChangeEntry extends SignalEntry {
  previousSeverity: 'Critical' | 'Medium' | 'Low';
  newSeverity: 'Critical' | 'Medium' | 'Low';
  improved: boolean;
}

interface CategoryDelta {
  category: 'overall' | 'seo' | 'design' | 'ux' | 'performance';
  previousScore: number;
  currentScore: number;
  delta: number;
  improved: boolean;
}

interface CoverageChange {
  category: 'seo' | 'design' | 'ux' | 'performance';
  previousSources: string[];
  currentSources: string[];
  coverageDegraded: boolean;
}

interface DiffPayload {
  diff: {
    previousScannedAt: string;
    currentScannedAt: string;
    daysBetween: number;
    scoreDeltas: CategoryDelta[];
    resolved: SignalEntry[];
    introduced: SignalEntry[];
    severityChanges: SeverityChangeEntry[];
    coverageChanges: CoverageChange[];
    hasMeaningfulChange: boolean;
    summary: string;
  };
  prev: { id: string; url: string; scannedAt: string };
  curr: { id: string; url: string; scannedAt: string };
}

const ID_RE = /^[A-Za-z0-9]{16}$/;

function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return iso;
  }
}

function categoryLabel(cat: CategoryDelta['category']): string {
  if (cat === 'overall') return 'Overall';
  return cat.charAt(0).toUpperCase() + cat.slice(1);
}

function severityColor(sev: SignalEntry['severity']): string {
  if (sev === 'Critical') return '#ef4444';
  if (sev === 'Medium')   return '#f59e0b';
  return '#94a3b8';
}

export default function AuditComparePage() {
  const [params, setParams] = useSearchParams();
  const prevId = params.get('prev') ?? '';
  const currId = params.get('curr') ?? '';

  const [prevInput, setPrevInput] = useState(prevId);
  const [currInput, setCurrInput] = useState(currId);
  const [data, setData] = useState<DiffPayload | null>(null);
  const [loading, setLoading] = useState(Boolean(prevId || currId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPrevInput(prevId);
    setCurrInput(currId);
  }, [prevId, currId]);

  useEffect(() => {
    let cancelled = false;
    async function load(): Promise<void> {
      if (!prevId && !currId) {
        setData(null);
        setError(null);
        setLoading(false);
        return;
      }
      // Validate the IDs in the browser before hitting the server — saves
      // a round-trip and gives the user a meaningful error immediately.
      if (!ID_RE.test(prevId) || !ID_RE.test(currId)) {
        setError('Both report IDs must be 16 alphanumeric characters.');
        setLoading(false);
        return;
      }
      if (prevId === currId) {
        setError('Cannot compare a report against itself.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/audit-diff?prev=${encodeURIComponent(prevId)}&curr=${encodeURIComponent(currId)}`);
        const body = (await res.json()) as Partial<DiffPayload> & { error?: string };
        if (cancelled) return;
        if (!res.ok || !body.diff) {
          setError(body.error ?? `Server returned ${res.status}.`);
          setLoading(false);
          return;
        }
        setData(body as DiffPayload);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load comparison.');
        setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [prevId, currId]);

  return (
    <main className="min-h-screen" style={{ background: '#0f0f1a', color: '#e2e8f0' }}>
      <Helmet>
        <title>Audit comparison — ScanoraAI</title>
        <meta
          name="description"
          content="Side-by-side comparison of two ScanoraAI audit reports — what was resolved, what was introduced, and how the score changed."
        />
        <meta name="robots" content="noindex, follow" />
      </Helmet>

      <div className="max-w-5xl mx-auto px-6 py-12">
        <Link
          to="/profile"
          className="inline-flex items-center gap-1.5 text-sm mb-6 hover:underline"
          style={{ color: '#a5b4fc' }}
        >
          <ArrowLeft size={14} />
          Back to profile
        </Link>

        <h1 className="text-3xl md:text-4xl font-bold mb-2" style={{ color: '#f1f5f9' }}>
          Audit comparison
        </h1>
        <p className="text-sm mb-6" style={{ color: '#94a3b8' }}>
          Compare any two 16-character ScanoraAI report IDs side-by-side to see resolved issues, regressions, and score changes.
        </p>

        {(!prevId || !currId) && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const extractId = (v: string) => {
                const m = v.trim().match(/([A-Za-z0-9]{16})/);
                return m ? m[1] : v.trim();
              };
              setParams({ prev: extractId(prevInput), curr: extractId(currInput) });
            }}
            className="mt-4 p-6 rounded-2xl border space-y-4"
            style={{ background: 'rgba(13,18,31,0.9)', borderColor: 'rgba(99,102,241,0.25)' }}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prev-report-id" className="block text-xs font-semibold mb-1.5" style={{ color: '#cbd5e1' }}>
                  Baseline Report ID (or /report/ URL)
                </label>
                <input
                  id="prev-report-id"
                  type="text"
                  value={prevInput}
                  onChange={(e) => setPrevInput(e.target.value)}
                  placeholder="e.g. CVPxHPQXT6cGFUuK"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white/5 border border-white/10 text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label htmlFor="curr-report-id" className="block text-xs font-semibold mb-1.5" style={{ color: '#cbd5e1' }}>
                  Newer Report ID (or /report/ URL)
                </label>
                <input
                  id="curr-report-id"
                  type="text"
                  value={currInput}
                  onChange={(e) => setCurrInput(e.target.value)}
                  placeholder="e.g. 2d98e4eb4bdbad26"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white/5 border border-white/10 text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-white"
                style={{ background: 'linear-gradient(135deg, #00F2FE, #6366F1, #A855F7)' }}
              >
                Compare Reports →
              </button>
              <Link to="/" className="text-xs font-semibold hover:underline" style={{ color: '#00F2FE' }}>
                Need a report ID? Run a free audit first →
              </Link>
            </div>
          </form>
        )}

        {loading && (
          <div className="flex items-center gap-2 mt-12 text-sm" style={{ color: '#94a3b8' }}>
            <Loader2 size={16} className="animate-spin" />
            Loading comparison&hellip;
          </div>
        )}

        {error && !loading && (
          <div
            className="mt-6 p-4 rounded-lg flex items-start gap-3"
            style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)' }}
            role="alert"
          >
            <ShieldAlert size={18} style={{ color: '#fca5a5', flexShrink: 0, marginTop: 2 }} />
            <div>
              <p className="font-semibold" style={{ color: '#fecaca' }}>Could not load comparison</p>
              <p className="text-sm mt-1" style={{ color: '#fca5a5' }}>{error}</p>
            </div>
          </div>
        )}

        {data && !loading && (
          <DiffView data={data} />
        )}
      </div>
    </main>
  );
}

function DiffView({ data }: { data: DiffPayload }): React.JSX.Element {
  const { diff, prev, curr } = data;
  const overall = diff.scoreDeltas.find((s) => s.category === 'overall')!;

  return (
    <>
      <p className="text-sm mb-2" style={{ color: '#94a3b8' }}>
        <a
          href={`/report/${prev.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono hover:underline"
          style={{ color: '#a5b4fc' }}
        >
          {fmtDate(prev.scannedAt)}
        </a>{' '}
        <span aria-hidden="true">&rarr;</span>{' '}
        <a
          href={`/report/${curr.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono hover:underline"
          style={{ color: '#a5b4fc' }}
        >
          {fmtDate(curr.scannedAt)}
        </a>{' '}
        <span style={{ color: '#64748b' }}>· {diff.daysBetween} day{diff.daysBetween === 1 ? '' : 's'} apart · {prev.url}</span>
      </p>

      {/* Headline summary */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mb-8 mt-6 p-5 rounded-xl"
        style={{
          background: overall.improved
            ? 'linear-gradient(135deg, rgba(34,197,94,0.10), rgba(34,197,94,0.04))'
            : overall.delta < 0
              ? 'linear-gradient(135deg, rgba(239,68,68,0.10), rgba(239,68,68,0.04))'
              : '#1a1a2e',
          border: `1px solid ${overall.improved ? 'rgba(34,197,94,0.3)' : overall.delta < 0 ? 'rgba(239,68,68,0.3)' : '#2d2d4e'}`,
        }}
      >
        <div className="flex items-baseline gap-3 flex-wrap">
          <span className="text-3xl font-bold tabular-nums" style={{ color: '#f1f5f9' }}>
            {overall.previousScore} <span style={{ color: '#64748b' }}>&rarr;</span> {overall.currentScore}
          </span>
          <DeltaBadge delta={overall.delta} />
        </div>
        <p className="text-sm mt-2" style={{ color: '#cbd5e1' }}>{diff.summary}</p>
      </motion.div>

      {/* Score-delta strip */}
      <section className="mb-10" aria-labelledby="score-deltas-h">
        <h2 id="score-deltas-h" className="text-lg font-semibold mb-3" style={{ color: '#f1f5f9' }}>
          Score by category
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {diff.scoreDeltas.map((d) => (
            <div
              key={d.category}
              className="p-3 rounded-lg"
              style={{ background: '#1a1a2e', border: '1px solid #2d2d4e' }}
            >
              <p className="text-xs uppercase tracking-wide mb-1" style={{ color: '#94a3b8' }}>
                {categoryLabel(d.category)}
              </p>
              <p className="text-xl font-bold tabular-nums" style={{ color: '#f1f5f9' }}>
                {d.currentScore}
              </p>
              <DeltaBadge delta={d.delta} small />
            </div>
          ))}
        </div>
      </section>

      {/* Coverage caveats — show first when present so users see the
          honesty caveat before reading "resolved" claims. */}
      {diff.coverageChanges.length > 0 && (
        <section
          className="mb-10 p-4 rounded-lg flex items-start gap-3"
          style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.25)' }}
        >
          <Info size={18} style={{ color: '#fcd34d', flexShrink: 0, marginTop: 2 }} />
          <div className="text-sm">
            <p className="font-semibold mb-1" style={{ color: '#fde68a' }}>
              Some categories aren&rsquo;t directly comparable
            </p>
            <ul className="list-disc pl-5 space-y-1" style={{ color: '#fef3c7' }}>
              {diff.coverageChanges.map((c) => (
                <li key={c.category}>
                  <strong>{categoryLabel(c.category)}</strong>:{' '}
                  {c.coverageDegraded
                    ? `${c.previousSources.join(', ')} → ${c.currentSources.join(', ')} (a data source from the previous run was unavailable this time, so we don't claim signals are "resolved" in this category).`
                    : `coverage changed (${c.previousSources.join(', ')} → ${c.currentSources.join(', ')})`}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Resolved */}
      <DiffSection
        title={`${diff.resolved.length} issue${diff.resolved.length === 1 ? '' : 's'} resolved`}
        emptyText="No issues from the previous audit were resolved."
        accent="#22c55e"
        Icon={CheckCircle2}
        items={diff.resolved}
        renderItem={(s) => (
          <span style={{ color: '#cbd5e1' }}>
            {s.title}{' '}
            <span className="text-xs px-1.5 py-0.5 rounded ml-1" style={{ background: '#0d0f1a', color: severityColor(s.severity) }}>
              {s.severity} · {s.category}
            </span>
          </span>
        )}
      />

      {/* Introduced */}
      {diff.introduced.length > 0 && (
        <DiffSection
          title={`${diff.introduced.length} new issue${diff.introduced.length === 1 ? '' : 's'}`}
          emptyText=""
          accent="#ef4444"
          Icon={AlertTriangle}
          items={diff.introduced}
          renderItem={(s) => (
            <span style={{ color: '#cbd5e1' }}>
              {s.title}{' '}
              <span className="text-xs px-1.5 py-0.5 rounded ml-1" style={{ background: '#0d0f1a', color: severityColor(s.severity) }}>
                {s.severity} · {s.category}
              </span>
            </span>
          )}
        />
      )}

      {/* Severity changes */}
      {diff.severityChanges.length > 0 && (
        <DiffSection
          title={`${diff.severityChanges.length} severity change${diff.severityChanges.length === 1 ? '' : 's'}`}
          emptyText=""
          accent="#a763f1"
          Icon={TrendingUp}
          items={diff.severityChanges}
          renderItem={(s) => (
            <span style={{ color: '#cbd5e1' }}>
              {s.title}{' '}
              <span className="text-xs">
                <span style={{ color: severityColor(s.previousSeverity) }}>{s.previousSeverity}</span>
                <span style={{ color: '#64748b' }}> &rarr; </span>
                <span style={{ color: severityColor(s.newSeverity) }}>{s.newSeverity}</span>
              </span>{' '}
              <span className="text-xs px-1.5 py-0.5 rounded ml-1" style={{ background: '#0d0f1a', color: s.improved ? '#86efac' : '#fca5a5' }}>
                {s.improved ? 'improved' : 'regressed'}
              </span>
            </span>
          )}
        />
      )}

      <div className="mt-12 pt-6 border-t" style={{ borderColor: '#2d2d4e' }}>
        <p className="text-xs" style={{ color: '#64748b' }}>
          Both reports are linked above. Each link opens the full audit in a new tab —{' '}
          <a href={`/report/${prev.id}`} target="_blank" rel="noopener noreferrer"
             className="hover:underline inline-flex items-center gap-0.5" style={{ color: '#a5b4fc' }}>
            previous <ExternalLink size={9} />
          </a>{' '}·{' '}
          <a href={`/report/${curr.id}`} target="_blank" rel="noopener noreferrer"
             className="hover:underline inline-flex items-center gap-0.5" style={{ color: '#a5b4fc' }}>
            current <ExternalLink size={9} />
          </a>.
        </p>
      </div>
    </>
  );
}

function DeltaBadge({ delta, small = false }: { delta: number; small?: boolean }): React.JSX.Element {
  if (delta === 0) {
    return (
      <span
        className={`inline-flex items-center gap-0.5 ${small ? 'text-xs' : 'text-sm'} font-mono`}
        style={{ color: '#64748b' }}
      >
        <Minus size={small ? 11 : 13} /> 0
      </span>
    );
  }
  const positive = delta > 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 ${small ? 'text-xs' : 'text-sm'} font-mono px-1.5 py-0.5 rounded`}
      style={{
        color: positive ? '#86efac' : '#fca5a5',
        background: positive ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
      }}
    >
      {positive ? <TrendingUp size={small ? 11 : 13} /> : <TrendingDown size={small ? 11 : 13} />}
      {positive ? '+' : ''}{delta}
    </span>
  );
}

interface DiffSectionProps<T> {
  title: string;
  emptyText: string;
  accent: string;
  Icon: typeof CheckCircle2;
  items: T[];
  renderItem: (item: T) => React.JSX.Element;
}

function DiffSection<T>({ title, emptyText, accent, Icon, items, renderItem }: DiffSectionProps<T>): React.JSX.Element {
  return (
    <section className="mb-8">
      <h2 className="text-lg font-semibold mb-3 flex items-center gap-2" style={{ color: '#f1f5f9' }}>
        <Icon size={18} style={{ color: accent }} />
        {title}
      </h2>
      {items.length === 0 ? (
        <p className="text-sm" style={{ color: '#64748b' }}>{emptyText}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item, i) => (
            <li
              key={i}
              className="p-3 rounded-lg flex items-start gap-2"
              style={{ background: '#1a1a2e', border: '1px solid #2d2d4e' }}
            >
              <Icon size={14} style={{ color: accent, flexShrink: 0, marginTop: 3 }} />
              <div className="text-sm">{renderItem(item)}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
