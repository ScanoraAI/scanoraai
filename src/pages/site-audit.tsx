/**
 * /site-audit — Multi-page site audit results page.
 *
 * Shows:
 *   - Live progress during the audit (per-page status list)
 *   - Site-level aggregate scores once complete
 *   - Shared issues (template/CMS problems — fix once)
 *   - Per-page score breakdown (accordion)
 *   - Honest scope disclaimer
 *
 * Design: reuses existing audit-results visual language (same color palette,
 * same score gauge component pattern, same signal severity colors).
 * No new design system — just new layout for multi-page data.
 */

import { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2, AlertCircle, AlertTriangle, Clock,
  ChevronDown, ArrowLeft, ExternalLink, Info, Layers,
  TrendingUp, TrendingDown,
} from 'lucide-react';
import type { SiteAggregate, PageSummary, SharedIssue } from '../lib/site-aggregate';

// ─── Types (mirrors server-side SiteAuditJob) ─────────────────────────────────

interface PageLogEntry {
  url: string;
  status: 'pending' | 'running' | 'done' | 'error';
  score?: number;
  error?: string;
}

interface CrawlResult {
  rootUrl: string;
  urls: Array<{ url: string; source: string; linkCount: number }>;
  totalInternalLinks: number;
  sitemapUrlCount: number;
  usedSitemapFallback: boolean;
  discoveryNote: string;
}

interface SiteAuditJobStatus {
  jobId: string;
  rootUrl: string;
  status: 'pending' | 'running' | 'done' | 'error';
  pagesComplete: number;
  pagesTotal: number;
  pageLog: PageLogEntry[];
  crawlResult?: CrawlResult;
  result?: SiteAggregate;
  siteAuditId?: string;
  error?: string;
  startedAt: string;
  completedAt?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function scoreColor(score: number): string {
  if (score >= 80) return '#22c55e';
  if (score >= 60) return '#f59e0b';
  return '#ef4444';
}

function shortUrl(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname + (u.pathname !== '/' ? u.pathname : '');
  } catch {
    return url;
  }
}

const POLL_INTERVAL_MS = 4_000;

// ─── Sub-components ───────────────────────────────────────────────────────────

function MiniGauge({ score, label, color }: { score: number; label: string; color: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative w-14 h-14">
        <svg viewBox="0 0 56 56" className="w-full h-full -rotate-90">
          <circle cx="28" cy="28" r="22" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="5" />
          <circle
            cx="28" cy="28" r="22" fill="none"
            stroke={color} strokeWidth="5"
            strokeDasharray={`${(score / 100) * 138.2} 138.2`}
            strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 0.8s ease-out' }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-xs font-bold font-mono"
          style={{ color }}>
          {score}
        </span>
      </div>
      <span className="text-[10px] font-medium" style={{ color: '#94a3b8' }}>{label}</span>
    </div>
  );
}

function PageStatusRow({ entry, index }: { entry: PageLogEntry; index: number }) {
  const icon = entry.status === 'done'
    ? <CheckCircle2 size={14} style={{ color: '#22c55e' }} />
    : entry.status === 'error'
    ? <AlertCircle size={14} style={{ color: '#ef4444' }} />
    : entry.status === 'running'
    ? <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        className="w-3.5 h-3.5 rounded-full border-2 border-t-transparent"
        style={{ borderColor: '#6366f1', borderTopColor: 'transparent' }} />
    : <Clock size={14} style={{ color: '#64748b' }} />;

  return (
    <div className="flex items-center gap-3 py-2 px-3 rounded-lg"
    style={{ background: entry.status === 'running' ? 'rgba(99,102,241,0.06)' : 'transparent' }}>
      <span className="text-xs font-mono tabular-nums w-5 text-right flex-shrink-0"
        style={{ color: '#64748b' }}>{index + 1}</span>
      <div className="flex-shrink-0">{icon}</div>
      <span className="flex-1 text-xs truncate" style={{ color: '#cbd5e1' }}>{shortUrl(entry.url)}</span>
      {entry.status === 'done' && entry.score !== undefined && (
        <span className="text-xs font-mono font-bold flex-shrink-0"
          style={{ color: scoreColor(entry.score) }}>{entry.score}</span>
      )}
      {entry.status === 'error' && (
        <span className="text-[10px] flex-shrink-0" style={{ color: '#ef4444' }}>failed</span>
      )}
    </div>
  );
}

function SharedIssueRow({ issue }: { issue: SharedIssue }) {
  const [open, setOpen] = useState(false);
  const severityColor = issue.severity === 'Critical' ? '#ef4444'
    : issue.severity === 'Medium' ? '#f59e0b' : '#818cf8';

  return (
    <div className="rounded-lg border overflow-hidden"
    style={{ borderColor: 'rgba(99,102,241,0.12)', background: 'rgba(99,102,241,0.02)' }}>
      <button type="button" onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-white/[0.02] transition-colors">
        <div className="flex-shrink-0 w-2 h-2 rounded-full" style={{ background: severityColor }} />
        <span className="flex-1 text-xs font-medium leading-snug" style={{ color: '#e2e8f0' }}>
          {issue.title}
        </span>
        <span className="text-[10px] px-1.5 py-0.5 rounded flex-shrink-0"
          style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8' }}>
          {issue.pageCount} pages
        </span>
        <ChevronDown size={12} style={{
          color: '#64748b',
          transform: open ? 'rotate(180deg)' : 'none',
          transition: 'transform 150ms ease-out',
        }} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.15, ease: 'easeOut' }}
            style={{ overflow: 'hidden' }}>
            <div className="px-3 pb-3 pt-1 border-t space-y-1"
            style={{ borderColor: 'rgba(99,102,241,0.08)' }}>
              {issue.affectedUrls.map((url) => (
                <div key={url} className="flex items-center gap-2 text-[11px]" style={{ color: '#94a3b8' }}>
                  <span className="w-1 h-1 rounded-full flex-shrink-0" style={{ background: '#64748b' }} />
                  <span className="truncate">{shortUrl(url)}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PageAccordionRow({ page, rank }: { page: PageSummary; rank: number }) {
  const [open, setOpen] = useState(rank === 0); // worst page open by default

  return (
    <div className="rounded-xl border overflow-hidden"
    style={{ borderColor: 'rgba(99,102,241,0.15)', background: 'rgba(13,15,26,0.5)' }}>
      <button type="button" onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/[0.02] transition-colors">
        <span className="text-xs font-mono tabular-nums w-5 text-right flex-shrink-0"
          style={{ color: '#64748b' }}>{rank + 1}</span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate" style={{ color: '#e2e8f0' }}>{shortUrl(page.url)}</p>
          <p className="text-[10px] mt-0.5" style={{ color: '#64748b' }}>
            {page.criticalCount} critical · {page.signalCount} signals
          </p>
        </div>
        <span className="text-lg font-bold font-mono flex-shrink-0"
          style={{ color: scoreColor(page.scores.overall) }}>
          {page.scores.overall}
        </span>
        <ChevronDown size={14} style={{
          color: '#64748b',
          transform: open ? 'rotate(180deg)' : 'none',
          transition: 'transform 150ms ease-out',
          flexShrink: 0,
        }} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.18, ease: 'easeOut' }}
            style={{ overflow: 'hidden' }}>
            <div className="px-4 pb-4 pt-2 border-t"
            style={{ borderColor: 'rgba(99,102,241,0.08)' }}>
              <div className="grid grid-cols-4 gap-3 mb-3">
                <MiniGauge score={page.scores.seo} label="SEO" color="#a763f1" />
                <MiniGauge score={page.scores.performance} label="Perf" color="#f59e0b" />
                <MiniGauge score={page.scores.ux} label="UX" color="#818cf8" />
                <MiniGauge score={page.scores.design} label="Design" color="#6366F1" />
              </div>
              <div className="flex items-center gap-2">
                <a href={page.url} target="_blank" rel="noopener noreferrer"
                  className="text-[11px] flex items-center gap-1 hover:underline"
                  style={{ color: '#6366f1' }}>
                  <ExternalLink size={10} />
                  View page
                </a>
                {page.auditId && (
                  <a href={`/report/${page.auditId}`} target="_blank" rel="noopener noreferrer"
                    className="text-[11px] flex items-center gap-1 hover:underline"
                    style={{ color: '#6366f1' }}>
                    <ExternalLink size={10} />
                    Full report
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


function StartSiteAuditForm({ compact = false }: { compact?: boolean }) {
  const navigate = useNavigate();
  const [url, setUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = url.trim();
    if (!value) { setFormError('Enter your website URL to start.'); return; }
    setSubmitting(true); setFormError(null);
    try {
      const res = await fetch('/api/site-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: value }),
      });
      const data = await res.json().catch(() => ({})) as { success?: boolean; jobId?: string; error?: string };
      if (!res.ok || !data.success || !data.jobId) {
        setFormError(data.error ?? 'We could not start that audit. Check the URL and try again.');
        return;
      }
      navigate(`/site-audit?jobId=${encodeURIComponent(data.jobId)}`);
    } catch {
      setFormError('Network error — please try again in a moment.');
    } finally { setSubmitting(false); }
  }

  return (
    <form onSubmit={onSubmit} className="w-full">
      <div className={`flex flex-col sm:flex-row gap-2 ${compact ? '' : 'max-w-xl mx-auto'}`}>
        <label className="sr-only" htmlFor={compact ? 'site-audit-url-retry' : 'site-audit-url'}>Website URL</label>
        <input
          id={compact ? 'site-audit-url-retry' : 'site-audit-url'}
          type="text" inputMode="url" autoComplete="url" placeholder="yourwebsite.com"
          value={url} onChange={(e) => setUrl(e.target.value)}
          className="flex-1 rounded-lg px-4 py-3 text-sm outline-none"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(99,102,241,0.3)', color: '#e2e8f0' }}
        />
        <button type="submit" disabled={submitting}
          className="px-5 py-3 rounded-lg text-sm font-bold disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg, #6366f1, #a763f1)', color: '#fff' }}>
          {submitting ? 'Starting…' : 'Start Site Audit'}
        </button>
      </div>
      {formError && <p className="text-xs mt-2" style={{ color: '#fca5a5' }}>{formError}</p>}
    </form>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function SiteAuditPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const jobId = (location.state as { jobId?: string } | null)?.jobId
    ?? new URLSearchParams(location.search).get('jobId');

  const [jobStatus, setJobStatus] = useState<SiteAuditJobStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!jobId) {
      // Landing state: show the start form, never a raw job error.
      setError(null); setJobStatus(null);
      return;
    }

    const poll = async () => {
      try {
        const res = await fetch(`/api/site-audit/${jobId}`);
        if (!res.ok) {
          setError(res.status === 404
            ? 'That audit link has expired or was not found. Start a fresh site audit below.'
            : 'We could not load that audit. Start a fresh site audit below.');
          if (pollRef.current) clearInterval(pollRef.current);
          return;
        }
        const data = await res.json() as { success: boolean } & SiteAuditJobStatus;
        if (!data.success) {
          setError('That audit link has expired or was not found. Start a fresh site audit below.');
          if (pollRef.current) clearInterval(pollRef.current);
          return;
        }
        setJobStatus(data);
        if (data.status === 'done' || data.status === 'error') {
          if (pollRef.current) clearInterval(pollRef.current);
        }
      } catch {
        setError('Network error while loading that audit. Start a fresh site audit below.');
      }
    };

    void poll();
    pollRef.current = setInterval(() => { void poll(); }, POLL_INTERVAL_MS);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [jobId]);

  const isRunning = jobStatus?.status === 'pending' || jobStatus?.status === 'running';
  const isDone = jobStatus?.status === 'done';
  const isError = jobStatus?.status === 'error';
  const result = jobStatus?.result;

  return (
    <>
      <Helmet>
        <title>Multi-Page Site Audit Tool — Free SEO & Speed Crawl | ScanoraAI</title>
        <meta name="description" content="Audit your whole site free: crawl up to 10 pages, find site-wide SEO and speed issues, and get per-page scores with a ranked fix plan. No signup, no card." />
        <link rel="canonical" href="https://scanoraai.com/site-audit" />
        <meta property="og:title" content="Multi-Page Site Audit Tool — Free SEO & Speed Crawl | ScanoraAI" />
        <meta property="og:description" content="Crawl up to 10 pages free, find site-wide issues, and get per-page SEO and speed scores. No signup, no card." />
        <meta property="og:url" content="https://scanoraai.com/site-audit" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Multi-Page Site Audit Tool — Free SEO & Speed Crawl | ScanoraAI" />
        <meta name="twitter:description" content="Crawl up to 10 pages free and find the issues affecting your whole site." />
      </Helmet>

      <div className="bx-scope bx-page bx-page--site-audit min-h-screen" style={{ background: 'var(--bx-bg)' }}>
        {/* Header */}
        <div className="border-b px-4 py-3 sticky top-[68px] md:top-[84px] z-30"
        style={{ borderColor: 'rgba(129,140,248,0.18)', background: 'rgba(5,7,15,0.92)', backdropFilter: 'blur(12px)' }}>
          <div className="container mx-auto max-w-5xl flex items-center gap-3">
            <button onClick={() => navigate('/')}
              className="flex items-center gap-1.5 text-xs hover:text-white transition-colors min-h-[40px]"
              style={{ color: '#93a3bf' }}>
              <ArrowLeft size={14} />
              New audit
            </button>
            <div className="flex-1 flex items-center gap-2 min-w-0">
              <Layers size={14} style={{ color: '#22d3ee', flexShrink: 0 }} />
              <span className="text-sm font-semibold truncate" style={{ color: '#f1f5ff' }}>
                Site Audit
              </span>
              {jobStatus && (
                <span className="text-xs truncate hidden sm:inline" style={{ color: '#93a3bf' }}>
                  — {shortUrl(jobStatus.rootUrl ?? '')}
                </span>
              )}
            </div>
            {isRunning && (
              <div className="flex items-center gap-2">
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                  className="w-3.5 h-3.5 rounded-full border-2"
                  style={{ borderColor: '#6366f1', borderTopColor: 'transparent' }} />
                <span className="text-xs" style={{ color: '#6366f1' }}>
                  {jobStatus.pagesComplete}/{jobStatus.pagesTotal} pages
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="container mx-auto max-w-5xl px-4 py-8 space-y-6">

          {/* Landing state — no job yet */}
          {!jobId && !error && (
            <div className="bx-page-hero bx-page-hero-grid bx-panel p-6 sm:p-10 text-center">
              <div className="bx-eyebrow bx-eyebrow-cyan mb-5">
                <Layers size={12} /> Multi-page crawler
              </div>
              <h1 className="bx-display bx-hero-title mb-3">Audit your whole site</h1>
              <p className="bx-hero-sub mx-auto mb-7">
                Paste your URL and we crawl up to 10 pages free — site-wide issues that
                affect every page, plus per-page SEO, performance, UX and design scores.
                No signup, no card.
              </p>
              <StartSiteAuditForm />
            </div>
          )}

          {/* Friendly recovery state */}
          {(error || isError) && (
            <div className="rounded-2xl border p-6 text-center"
            style={{ borderColor: 'rgba(99,102,241,0.2)', background: 'rgba(99,102,241,0.05)' }}>
              <AlertCircle size={32} className="mx-auto mb-3" style={{ color: '#818cf8' }} />
              <p className="text-sm font-semibold mb-1" style={{ color: '#e2e8f0' }}>Let&apos;s run a fresh audit</p>
              <p className="text-xs mb-5" style={{ color: '#94a3b8' }}>
                {error ?? 'That audit did not finish. Start a fresh site audit below.'}
              </p>
              <StartSiteAuditForm compact />
            </div>
          )}

          {/* Progress panel */}
          {!error && (isRunning || (jobStatus && !isDone)) && (
            <div className="rounded-2xl border p-5"
            style={{ borderColor: 'rgba(99,102,241,0.18)', background: 'rgba(13,15,26,0.6)' }}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-bold" style={{ color: '#e2e8f0' }}>
                    {isRunning ? 'Auditing pages…' : 'Audit complete'}
                  </h2>
                  {jobStatus?.crawlResult && (
                    <p className="text-[11px] mt-0.5" style={{ color: '#64748b' }}>
                      {jobStatus.crawlResult.discoveryNote}
                    </p>
                  )}
                </div>
                <span className="text-xs font-mono" style={{ color: '#6366f1' }}>
                  {jobStatus?.pagesComplete ?? 0} / {jobStatus?.pagesTotal ?? '?'}
                </span>
              </div>

              {/* Progress bar */}
              <div className="h-1.5 rounded-full overflow-hidden mb-4"
              style={{ background: 'rgba(255,255,255,0.06)' }}>
                <motion.div className="h-full rounded-full"
                  style={{ background: 'linear-gradient(90deg, #6366f1, #a763f1)' }}
                  animate={{
                    width: `${jobStatus ? (jobStatus.pagesComplete / Math.max(jobStatus.pagesTotal, 1)) * 100 : 0}%`
                  }}
                  transition={{ duration: 0.4, ease: 'easeOut' }} />
              </div>

              {/* Per-page log */}
              <div className="space-y-0.5">
                {(jobStatus?.pageLog ?? []).map((entry, i) => (
                  <PageStatusRow key={entry.url} entry={entry} index={i} />
                ))}
              </div>
            </div>
          )}

          {/* Results */}
          {isDone && result && (
            <>
              {/* Scope disclaimer — always visible */}
              <div className="rounded-xl border px-4 py-3 flex items-start gap-3"
              style={{ borderColor: 'rgba(99,102,241,0.15)', background: 'rgba(99,102,241,0.04)' }}>
                <Info size={14} className="flex-shrink-0 mt-0.5" style={{ color: '#818cf8' }} />
                <p className="text-[11px] leading-relaxed" style={{ color: '#94a3b8' }}>
                  <strong style={{ color: '#cbd5e1' }}>
                    Audited {result.pagesAudited} page{result.pagesAudited === 1 ? '' : 's'}.
                  </strong>{' '}
                  {jobStatus?.crawlResult?.discoveryNote}{' '}
                  For a full-site crawl of every URL, use{' '}
                  <a href="https://www.screamingfrog.co.uk/seo-spider/" target="_blank" rel="noopener noreferrer"
                    className="underline" style={{ color: '#818cf8' }}>Screaming Frog</a>{' '}
                  or{' '}
                  <a href="https://sitebulb.com" target="_blank" rel="noopener noreferrer"
                    className="underline" style={{ color: '#818cf8' }}>Sitebulb</a>.
                </p>
              </div>

              {/* Site-level score summary */}
              <div className="rounded-2xl border p-5"
              style={{ borderColor: 'rgba(99,102,241,0.18)', background: 'rgba(13,15,26,0.6)' }}>
                <h2 className="text-sm font-bold mb-1" style={{ color: '#e2e8f0' }}>
                  Site-wide average scores
                </h2>
                <p className="text-[11px] mb-4" style={{ color: '#64748b' }}>
                  Arithmetic mean across all {result.pagesAudited} audited pages.
                </p>
                <div className="grid grid-cols-5 gap-4">
                  <MiniGauge score={result.averageScores.overall} label="Overall" color="#6366f1" />
                  <MiniGauge score={result.averageScores.seo} label="SEO" color="#a763f1" />
                  <MiniGauge score={result.averageScores.performance} label="Perf" color="#f59e0b" />
                  <MiniGauge score={result.averageScores.ux} label="UX" color="#818cf8" />
                  <MiniGauge score={result.averageScores.design} label="Design" color="#6366F1" />
                </div>

                {/* Best / worst callout */}
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div className="rounded-lg p-3 border"
                  style={{ borderColor: 'rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.04)' }}>
                    <div className="flex items-center gap-1.5 mb-1">
                      <TrendingDown size={12} style={{ color: '#ef4444' }} />
                      <span className="text-[10px] font-semibold uppercase tracking-wide"
                        style={{ color: '#ef4444' }}>Needs most work</span>
                    </div>
                    <p className="text-xs font-medium truncate" style={{ color: '#fca5a5' }}>
                      {shortUrl(result.worstPage.url)}
                    </p>
                    <p className="text-lg font-bold font-mono mt-0.5"
                      style={{ color: scoreColor(result.worstPage.scores.overall) }}>
                      {result.worstPage.scores.overall}
                    </p>
                  </div>
                  <div className="rounded-lg p-3 border"
                  style={{ borderColor: 'rgba(34,197,94,0.2)', background: 'rgba(34,197,94,0.04)' }}>
                    <div className="flex items-center gap-1.5 mb-1">
                      <TrendingUp size={12} style={{ color: '#22c55e' }} />
                      <span className="text-[10px] font-semibold uppercase tracking-wide"
                        style={{ color: '#22c55e' }}>Best performing</span>
                    </div>
                    <p className="text-xs font-medium truncate" style={{ color: '#86efac' }}>
                      {shortUrl(result.bestPage.url)}
                    </p>
                    <p className="text-lg font-bold font-mono mt-0.5"
                      style={{ color: scoreColor(result.bestPage.scores.overall) }}>
                      {result.bestPage.scores.overall}
                    </p>
                  </div>
                </div>
              </div>

              {/* Shared issues */}
              {result.sharedIssues.length > 0 && (
                <div className="rounded-2xl border p-5"
                style={{ borderColor: 'rgba(245,158,11,0.18)', background: 'rgba(13,15,26,0.6)' }}>
                  <div className="flex items-start gap-3 mb-4">
                    <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" style={{ color: '#f59e0b' }} />
                    <div>
                      <h2 className="text-sm font-bold" style={{ color: '#e2e8f0' }}>
                        Site-wide issues — fix once, fix everywhere
                      </h2>
                      <p className="text-[11px] mt-0.5" style={{ color: '#64748b' }}>
                        These {result.sharedIssues.length} issue{result.sharedIssues.length === 1 ? '' : 's'} appear
                        on 3 or more pages. They likely come from your template, CMS theme, or shared components.
                        One fix propagates to every page.
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {result.sharedIssues.map((issue) => (
                      <SharedIssueRow key={issue.id} issue={issue} />
                    ))}
                  </div>
                </div>
              )}

              {/* Per-page breakdown */}
              <div className="rounded-2xl border p-5"
              style={{ borderColor: 'rgba(99,102,241,0.18)', background: 'rgba(13,15,26,0.6)' }}>
                <h2 className="text-sm font-bold mb-1" style={{ color: '#e2e8f0' }}>
                  Per-page scores
                </h2>
                <p className="text-[11px] mb-4" style={{ color: '#64748b' }}>
                  Sorted by overall score, lowest first. Click any page to see its category breakdown.
                </p>
                <div className="space-y-2">
                  {result.pages.map((page, i) => (
                    <PageAccordionRow key={page.url} page={page} rank={i} />
                  ))}
                </div>
              </div>

              {/* Unique issues */}
              {result.uniqueIssues.length > 0 && (
                <div className="rounded-2xl border p-5"
                style={{ borderColor: 'rgba(99,102,241,0.18)', background: 'rgba(13,15,26,0.6)' }}>
                  <h2 className="text-sm font-bold mb-1" style={{ color: '#e2e8f0' }}>
                    Page-specific issues
                  </h2>
                  <p className="text-[11px] mb-4" style={{ color: '#64748b' }}>
                    These issues appear on only one page — they're content gaps, not template problems.
                  </p>
                  <div className="space-y-1.5">
                    {result.uniqueIssues.slice(0, 20).map((issue) => (
                      <SharedIssueRow key={issue.id + issue.affectedUrls[0]} issue={issue} />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Loading skeleton */}
          {jobId && !error && !jobStatus && (
            <div className="space-y-3" role="status" aria-live="polite">
              <p className="text-sm" style={{ color: 'var(--color-muted)' }}>Starting crawl… discovering pages and running audits. A multi-page audit can take a few minutes — keep this tab open.</p>
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-2xl border h-24 animate-pulse"
                style={{ borderColor: 'rgba(99,102,241,0.1)', background: 'rgba(99,102,241,0.03)' }} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
