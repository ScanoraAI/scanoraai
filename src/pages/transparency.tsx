/**
 * /transparency — ScanoraAI audits itself + full methodology documentation.
 *
 * Two sections:
 *  1. Live self-audit scores (fetched from /api/transparency)
 *  2. Methodology — how scores are computed, data sources, limitations
 */

import { useState, useRef } from 'react';
import { useLoaderData } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion, useInView } from 'motion/react';
import {
  RefreshCw, CheckCircle2, AlertTriangle, AlertCircle, ExternalLink,
  Clock, Shield, Database, Zap, Globe, BarChart3, Lock, Code2,
  ChevronDown, ChevronUp, Info, CheckCircle, Cpu, Search, GitBranch,
} from 'lucide-react';

interface SelfAuditData {
  pending?: boolean;
  scannedAt: string;
  engineVersion: string;
  gitSha: string;
  scores: {
    overall: number;
    performance: number;
    seo: number;
    ux: number;
    design: number;
  };
  cwv?: {
    lcpMs?: number;
    clsScore?: number;
    inpMs?: number;
  };
  unfixedIssues: Array<{
    title: string;
    reason: string;
    severity: 'Critical' | 'Medium' | 'Low';
  }>;
  metadata: {
    runCount: number;
    scoreRange: string;
  };
  history: Array<{
    scannedAt: string;
    engineVersion: string;
    overall: number;
    performance: number;
    seo: number;
    ux: number;
    design: number;
  }>;
}

function ScoreBar({ label, score, color, delay = 0 }: { label: string; score: number; color: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  return (
    <div ref={ref} className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium" style={{ color: '#94a3b8' }}>{label}</span>
        <span className="text-sm font-bold font-mono" style={{ color }}>{score}</span>
      </div>
      <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <motion.div
          className="h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: inView ? `${score}%` : 0 }}
          transition={{ duration: 1, ease: 'easeOut' as const, delay }}
          style={{ background: color }}
        />
      </div>
    </div>
  );
}

function severityColor(s: string) {
  if (s === 'Critical') return '#ef4444';
  if (s === 'Medium') return '#eab308';
  return '#818cf8';
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86_400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${days} days ago`;
}

// ─── Methodology accordion item ───────────────────────────────────────────────
function MethodItem({
  icon,
  iconColor,
  title,
  id,
  children,
}: {
  icon: React.ReactNode;
  iconColor: string;
  title: string;
  id?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div
      id={id}
      className="rounded-xl border overflow-hidden"
      style={{
        borderColor: open ? `${iconColor}30` : 'rgba(255,255,255,0.07)',
        background: open ? `${iconColor}04` : 'rgba(255,255,255,0.015)',
        transition: 'border-color 0.2s, background 0.2s',
      }}
    >
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-4 py-3.5 text-left"
        aria-expanded={open}
      >
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: `${iconColor}15` }}
        >
          {icon}
        </div>
        <span className="flex-1 text-sm font-semibold text-foreground">{title}</span>
        {open ? (
          <ChevronUp size={14} style={{ color: '#64748b' }} />
        ) : (
          <ChevronDown size={14} style={{ color: '#64748b' }} />
        )}
      </button>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="px-4 pb-4 text-sm leading-relaxed space-y-3"
          style={{ color: '#94a3b8' }}
        >
          {children}
        </motion.div>
      )}
    </div>
  );
}

// ─── Data source badge ─────────────────────────────────────────────────────────
function SourceBadge({ name, url, color }: { name: string; url: string; color: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-opacity hover:opacity-80"
      style={{
        background: `${color}12`,
        border: `1px solid ${color}30`,
        color,
      }}
    >
      <ExternalLink size={10} />
      {name}
    </a>
  );
}

export default function TransparencyPage() {
  const data = useLoaderData() as SelfAuditData;
  const [refreshing, setRefreshing] = useState(false);
  const [refreshMsg, setRefreshMsg] = useState<string | null>(null);

  async function triggerRefresh() {
    setRefreshing(true);
    setRefreshMsg(null);
    try {
      const secret = prompt('Enter refresh secret (admin only):');
      if (!secret) { setRefreshing(false); return; }
      const res = await fetch('/api/transparency/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret }),
      });
      if (res.ok) {
        setRefreshMsg('Self-audit triggered. Scores will update in ~60 seconds — reload the page to see results.');
      } else {
        const j = await res.json().catch(() => ({})) as { error?: string };
        setRefreshMsg(`Error: ${j.error ?? res.statusText}`);
      }
    } catch {
      setRefreshMsg('Network error — could not trigger refresh.');
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <>
      <Helmet>
        <title>Transparency &amp; Methodology — ScanoraAI | How We Score Your Site</title>
        <meta name="description" content="ScanoraAI publishes its own audit scores publicly and documents exactly how every score is computed — data sources, algorithms, and known limitations." />
        {/* Robots: emitted by RootLayout (host-aware). See index.tsx for rationale. */}
        <link rel="canonical" href="https://scanoraai.com/transparency" />
        <meta property="og:title" content="Transparency &amp; Methodology — ScanoraAI" />
        <meta property="og:description" content="We publish our own Lighthouse scores and document every scoring algorithm. No black boxes." />
        <meta property="og:url" content="https://scanoraai.com/transparency" />
        <meta property="og:type" content="website" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:site_name" content="ScanoraAI" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Transparency &amp; Methodology — ScanoraAI" />
        <meta name="twitter:description" content="We publish our own Lighthouse scores and document every scoring algorithm. No black boxes." />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: 'Transparency & Methodology — ScanoraAI',
          url: 'https://scanoraai.com/transparency',
          description: 'ScanoraAI publishes its own website audit scores publicly and documents how every score is computed.',
          publisher: { '@type': 'Organization', name: 'ScanoraAI', url: 'https://scanoraai.com' },
        })}</script>
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://scanoraai.com/' },
            { '@type': 'ListItem', position: 2, name: 'Transparency', item: 'https://scanoraai.com/transparency' },
          ],
        })}</script>
      </Helmet>

      <main style={{ background: '#0d0f1a', minHeight: '100vh' }}>
        <div className="max-w-3xl mx-auto px-4 py-16 space-y-16">

          {/* ── Hero ── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-4"
          >
            <div className="flex items-center gap-2">
              <Shield size={16} style={{ color: '#6366F1' }} />
              <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#6366F1' }}>
                Radical transparency
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-white leading-tight">
              How ScanoraAI scores your site
            </h1>
            <p className="text-base leading-relaxed" style={{ color: '#64748b' }}>
              No black boxes. We document every data source, every scoring algorithm, and every
              known limitation. We also run a full audit on our own site every 7 days and publish
              the results here — including issues we haven't fixed yet.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <SourceBadge name="Google PageSpeed Insights" url="https://pagespeed.web.dev" color="#10b981" />
              <SourceBadge name="Lighthouse" url="https://developer.chrome.com/docs/lighthouse" color="#f59e0b" />
              <SourceBadge name="Chrome UX Report (CrUX)" url="https://developer.chrome.com/docs/crux" color="#818cf8" />
              <SourceBadge name="HTTP Probe" url="https://scanoraai.com/transparency#probe" color="#6366F1" />
            </div>
          </motion.div>

          {/* ── Self-audit live scores ── */}
          <section id="self-audit" className="space-y-6">
            <div className="flex items-center gap-2">
              <div className="w-1 h-5 rounded-full" style={{ background: '#6366F1' }} />
              <h2 className="text-xl font-bold text-white">ScanoraAI audits itself</h2>
            </div>
            <p className="text-sm leading-relaxed" style={{ color: '#64748b' }}>
              We run a full ScanoraAI audit on <strong style={{ color: '#94a3b8' }}>scanoraai.com</strong> every
              7 days and publish the results here. This includes issues we haven't fixed yet — and why.
              The honesty is the product.
            </p>

            {/* Error handling for loader is done via RouteError */}

            {data && data.pending && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="space-y-5"
              >
                {/*
                  Pending state. We render this instead of literal 0/0/0/0/0
                  ScoreBars when no real self-audit has been stored yet — a
                  fresh deploy, a wiped persistent volume, or the very first
                  run before the 7-day scheduler has fired. Showing zeros here
                  was the bug the user flagged: it looked like ScanoraAI ran
                  on itself and scored 0/100 across the board, which is the
                  opposite of the message this page exists to deliver.
                */}
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{
                    background: 'rgba(245,158,11,0.10)',
                    color: '#fbbf24',
                    border: '1px solid rgba(245,158,11,0.30)',
                  }}>
                    First self-audit pending
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full" style={{
                    background: 'rgba(99,102,241,0.08)',
                    color: '#818cf8',
                    border: '1px solid rgba(99,102,241,0.2)',
                  }}>
                    Auto-generated · never manually edited
                  </span>
                  <a
                    href="/api/transparency"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full transition-colors"
                    style={{
                      background: 'rgba(34,197,94,0.1)',
                      color: '#22c55e',
                      border: '1px solid rgba(34,197,94,0.25)',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(34,197,94,0.18)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(34,197,94,0.1)'; }}
                    title="Open the raw JSON feed in a new tab"
                  >
                    <Code2 size={11} />
                    GET /api/transparency
                    <ExternalLink size={10} />
                  </a>
                </div>
                <div className="rounded-2xl p-6 space-y-3" style={{
                  background: 'rgba(245,158,11,0.04)',
                  border: '1px solid rgba(245,158,11,0.20)',
                }}>
                  <div className="flex items-start gap-3">
                    <Clock size={16} className="mt-0.5 flex-shrink-0" style={{ color: '#fbbf24' }} />
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold" style={{ color: '#fbbf24' }}>
                        Live scores will appear here after the first self-audit runs
                      </h3>
                      <p className="text-xs leading-relaxed" style={{ color: '#94a3b8' }}>
                        ScanoraAI runs a full audit on <strong>scanoraai.com</strong> every 7 days
                        using the same engine you can run on your URL. The first scheduled run
                        happens shortly after launch — until then, this section deliberately
                        shows no scores rather than placeholder zeros, because publishing fake
                        numbers on a transparency page would defeat the purpose.
                      </p>
                      <p className="text-xs leading-relaxed" style={{ color: '#64748b' }}>
                        Want to see what the audit actually outputs in the meantime? Run one
                        on your own site at{' '}
                        <a href="/" style={{ color: '#818cf8', textDecoration: 'underline' }}>scanoraai.com</a>
                        {' '}— the scoring algorithm, data sources, and report format are identical.
                      </p>
                      {/* Admin-only: trigger the first self-audit manually */}
                      <div className="pt-1">
                        <button
                          onClick={triggerRefresh}
                          disabled={refreshing}
                          className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-semibold transition-all"
                          style={{
                            background: refreshing ? 'rgba(99,102,241,0.05)' : 'rgba(99,102,241,0.12)',
                            color: '#818cf8',
                            border: '1px solid rgba(99,102,241,0.25)',
                            opacity: refreshing ? 0.6 : 1,
                          }}
                        >
                          <RefreshCw size={11} className={refreshing ? 'animate-spin' : ''} />
                          {refreshing ? 'Triggering…' : 'Trigger first self-audit (admin)'}
                        </button>
                        {refreshMsg && (
                          <p className="mt-2 text-xs" style={{ color: refreshMsg.startsWith('Error') ? '#f87171' : '#34d399' }}>
                            {refreshMsg}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {data && !data.pending && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="space-y-5"
              >
                {/* Audit metadata chips */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5 text-xs" style={{ color: '#64748b' }}>
                    <Clock size={12} />
                    Last audited: {timeAgo(data.scannedAt)} ({new Date(data.scannedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })})
                  </div>
                  {/* Admin refresh */}
                  <button
                    onClick={triggerRefresh}
                    disabled={refreshing}
                    title="Admin: trigger a fresh self-audit"
                    className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full transition-all"
                    style={{
                      background: 'rgba(99,102,241,0.08)',
                      color: '#818cf8',
                      border: '1px solid rgba(99,102,241,0.2)',
                      opacity: refreshing ? 0.6 : 1,
                    }}
                  >
                    <RefreshCw size={10} className={refreshing ? 'animate-spin' : ''} />
                    {refreshing ? 'Refreshing…' : 'Refresh (admin)'}
                  </button>
                  {refreshMsg && (
                    <span className="text-xs" style={{ color: refreshMsg.startsWith('Error') ? '#f87171' : '#34d399' }}>
                      {refreshMsg}
                    </span>
                  )}
                  {data.metadata.runCount > 1 && (
                    <span className="text-xs px-2 py-0.5 rounded-full" style={{
                      background: 'rgba(34,197,94,0.1)',
                      color: '#22c55e',
                      border: '1px solid rgba(34,197,94,0.2)',
                    }}>
                      Verified — median of {data.metadata.runCount} Lighthouse runs ({data.metadata.scoreRange})
                    </span>
                  )}
                  <span className="text-xs px-2 py-0.5 rounded-full" style={{
                    background: 'rgba(99,102,241,0.08)',
                    color: '#818cf8',
                    border: '1px solid rgba(99,102,241,0.2)',
                  }}>
                    Engine v{data.engineVersion}
                  </span>
                  {data.gitSha && data.gitSha !== 'pending' && (
                    <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full" style={{
                      background: 'rgba(245,158,11,0.08)',
                      color: '#fbbf24',
                      border: '1px solid rgba(245,158,11,0.2)',
                    }}>
                      <GitBranch size={10} />
                      {data.gitSha}
                    </span>
                  )}
                  <span className="text-xs px-2 py-0.5 rounded-full" style={{
                    background: 'rgba(99,102,241,0.08)',
                    color: '#818cf8',
                    border: '1px solid rgba(99,102,241,0.2)',
                  }}>
                    Auto-generated · never manually edited
                  </span>
                  <a
                    href="/api/transparency"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full transition-colors"
                    style={{
                      background: 'rgba(34,197,94,0.1)',
                      color: '#22c55e',
                      border: '1px solid rgba(34,197,94,0.25)',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(34,197,94,0.18)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(34,197,94,0.1)'; }}
                    title="Open the raw JSON feed in a new tab"
                  >
                    <Code2 size={11} />
                    GET /api/transparency
                    <ExternalLink size={10} />
                  </a>
                </div>

                {/* Score bars */}
                <div className="rounded-2xl p-6 space-y-4" style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}>
                  <h3 className="text-sm font-semibold" style={{ color: '#94a3b8' }}>
                    Our scores as of {new Date(data.scannedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                  </h3>
                  <div className="space-y-3">
                    <ScoreBar label="Overall" score={data.scores.overall} color="#6366F1" delay={0} />
                    <ScoreBar label="Performance" score={data.scores.performance} color="#22c55e" delay={0.1} />
                    <ScoreBar label="SEO" score={data.scores.seo} color="#818cf8" delay={0.2} />
                    <ScoreBar label="Accessibility / UX" score={data.scores.ux} color="#f59e0b" delay={0.3} />
                    <ScoreBar label="Design / Best Practices" score={data.scores.design} color="#a763f1" delay={0.4} />
                  </div>
                </div>

                {/* Unfixed issues */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold" style={{ color: '#94a3b8' }}>
                    Issues we haven't fixed yet
                  </h3>
                  {data.unfixedIssues.length === 0 ? (
                    <div className="flex items-center gap-2 p-4 rounded-xl text-sm" style={{
                      background: 'rgba(34,197,94,0.06)',
                      border: '1px solid rgba(34,197,94,0.2)',
                      color: '#22c55e',
                    }}>
                      <CheckCircle2 size={14} />
                      No known unfixed issues at this time.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {data.unfixedIssues.map((issue, i) => (
                        <div key={i} className="rounded-xl p-4 space-y-1.5" style={{
                          background: 'rgba(255,255,255,0.02)',
                          border: `1px solid ${severityColor(issue.severity)}22`,
                        }}>
                          <div className="flex items-center gap-2">
                            {issue.severity === 'Critical' ? (
                              <AlertCircle size={12} style={{ color: severityColor(issue.severity) }} />
                            ) : (
                              <AlertTriangle size={12} style={{ color: severityColor(issue.severity) }} />
                            )}
                            <span className="text-xs font-semibold" style={{ color: '#e2e8f0' }}>{issue.title}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full font-semibold" style={{
                              background: `${severityColor(issue.severity)}15`,
                              color: severityColor(issue.severity),
                              border: `1px solid ${severityColor(issue.severity)}30`,
                            }}>
                              {issue.severity}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed" style={{ color: '#64748b' }}>
                            <strong style={{ color: '#94a3b8' }}>Why we haven't fixed it:</strong> {issue.reason}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs" style={{ color: '#475569' }}>
                  <ExternalLink size={11} />
                  <span>
                    This data is generated automatically by ScanoraAI's audit engine — never manually edited.
                    Scores are medians of {data.metadata.runCount} Lighthouse runs.
                  </span>
                </div>
              </motion.div>
            )}

            {data && !data.pending && data.history && data.history.length > 0 && (
              <div className="pt-8 space-y-4">
                <h3 className="text-sm font-semibold" style={{ color: '#94a3b8' }}>Audit History</h3>
                <div className="overflow-x-auto rounded-xl" style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr style={{ background: 'rgba(255,255,255,0.03)', color: '#64748b' }}>
                        <th className="px-4 py-3 font-medium">Date</th>
                        <th className="px-4 py-3 font-medium">Engine</th>
                        <th className="px-4 py-3 font-medium">Overall</th>
                        <th className="px-4 py-3 font-medium">Perf</th>
                        <th className="px-4 py-3 font-medium">SEO</th>
                        <th className="px-4 py-3 font-medium">UX</th>
                        <th className="px-4 py-3 font-medium">Design</th>
                      </tr>
                    </thead>
                    <tbody style={{ color: '#94a3b8' }}>
                      {data.history.map((h, i) => (
                        <tr key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                          <td className="px-4 py-3">{new Date(h.scannedAt).toLocaleDateString()}</td>
                          <td className="px-4 py-3">v{h.engineVersion}</td>
                          <td className="px-4 py-3 text-white font-mono">{h.overall}</td>
                          <td className="px-4 py-3 font-mono">{h.performance}</td>
                          <td className="px-4 py-3 font-mono">{h.seo}</td>
                          <td className="px-4 py-3 font-mono">{h.ux}</td>
                          <td className="px-4 py-3 font-mono">{h.design}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {data && !data.pending && data.history && data.history.length > 0 && (
              <div className="pt-8 space-y-4">
                <h3 className="text-sm font-semibold" style={{ color: '#94a3b8' }}>Audit History</h3>
                <div className="overflow-x-auto rounded-xl" style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr style={{ background: 'rgba(255,255,255,0.03)', color: '#64748b' }}>
                        <th className="px-4 py-3 font-medium">Date</th>
                        <th className="px-4 py-3 font-medium">Engine</th>
                        <th className="px-4 py-3 font-medium">Overall</th>
                        <th className="px-4 py-3 font-medium">Perf</th>
                        <th className="px-4 py-3 font-medium">SEO</th>
                        <th className="px-4 py-3 font-medium">UX</th>
                        <th className="px-4 py-3 font-medium">Design</th>
                      </tr>
                    </thead>
                    <tbody style={{ color: '#94a3b8' }}>
                      {data.history.map((h, i) => (
                        <tr key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                          <td className="px-4 py-3">{new Date(h.scannedAt).toLocaleDateString()}</td>
                          <td className="px-4 py-3">v{h.engineVersion}</td>
                          <td className="px-4 py-3 text-white font-mono">{h.overall}</td>
                          <td className="px-4 py-3 font-mono">{h.performance}</td>
                          <td className="px-4 py-3 font-mono">{h.seo}</td>
                          <td className="px-4 py-3 font-mono">{h.ux}</td>
                          <td className="px-4 py-3 font-mono">{h.design}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* ── Methodology ── */}
          <section id="methodology" className="space-y-6">
            <div className="flex items-center gap-2">
              <div className="w-1 h-5 rounded-full" style={{ background: '#a763f1' }} />
              <h2 className="text-xl font-bold text-white">Scoring methodology</h2>
            </div>
            <p className="text-sm leading-relaxed" style={{ color: '#64748b' }}>
              Every score is computed from real, third-party-verifiable data. Here's exactly how
              each category works.
            </p>

            <div className="space-y-3">

              <MethodItem
                icon={<Zap size={14} style={{ color: '#10b981' }} />}
                iconColor="#10b981"
                title="Performance score — Google PageSpeed Insights + CrUX"
              >
                <p>
                  Performance is measured using the{' '}
                  <a href="https://pagespeed.web.dev" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#818cf8' }}>
                    Google PageSpeed Insights API
                  </a>{' '}
                  (PSI), which runs Lighthouse in a controlled environment on Google's servers.
                  We run <strong style={{ color: '#e2e8f0' }}>5 independent PageSpeed Insights audits</strong> and
                  take the <strong style={{ color: '#e2e8f0' }}>median score</strong> to reduce variance.
                </p>
                <p>
                  Core Web Vitals measured: <strong style={{ color: '#e2e8f0' }}>LCP</strong> (Largest
                  Contentful Paint), <strong style={{ color: '#e2e8f0' }}>FCP</strong> (First Contentful
                  Paint), <strong style={{ color: '#e2e8f0' }}>TBT</strong> (Total Blocking Time), and{' '}
                  <strong style={{ color: '#e2e8f0' }}>CLS</strong> (Cumulative Layout Shift).
                </p>
                <p>
                  We also pull <strong style={{ color: '#e2e8f0' }}>Chrome UX Report (CrUX)</strong> field
                  data when available — this shows real-user performance from Chrome users visiting
                  your site, not just lab conditions.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <SourceBadge name="PSI API" url="https://developers.google.com/speed/docs/insights/v5/get-started" color="#10b981" />
                  <SourceBadge name="CrUX" url="https://developer.chrome.com/docs/crux" color="#818cf8" />
                  <SourceBadge name="Lighthouse" url="https://developer.chrome.com/docs/lighthouse" color="#f59e0b" />
                </div>
              </MethodItem>

              <MethodItem
                icon={<Search size={14} style={{ color: '#818cf8' }} />}
                iconColor="#818cf8"
                title="SEO score — HTTP probe + Lighthouse SEO audit"
              >
                <p>
                  SEO is scored from two sources: our own{' '}
                  <strong style={{ color: '#e2e8f0' }}>HTTP probe</strong> (which fetches your page
                  and inspects the HTML) and the{' '}
                  <strong style={{ color: '#e2e8f0' }}>Lighthouse SEO category</strong>.
                </p>
                <p>Signals checked include:</p>
                <ul className="list-disc list-inside space-y-1 text-xs" style={{ color: '#94a3b8' }}>
                  <li>Title tag presence, length (10–60 chars), and uniqueness</li>
                  <li>Meta description presence and length (50–160 chars)</li>
                  <li>Canonical URL tag</li>
                  <li>Open Graph tags (og:title, og:description, og:image)</li>
                  <li>Structured data / JSON-LD schema</li>
                  <li>robots.txt accessibility and Sitemap declaration</li>
                  <li>XML sitemap presence and URL count</li>
                  <li>H1 tag count (exactly 1 expected)</li>
                  <li>noindex / nofollow directives</li>
                  <li>Image alt text coverage</li>
                </ul>
                <div className="flex flex-wrap gap-2 pt-1">
                  <SourceBadge name="HTTP Probe" url="https://scanoraai.com/transparency#probe" color="#818cf8" />
                  <SourceBadge name="Lighthouse SEO" url="https://developer.chrome.com/docs/lighthouse/seo" color="#f59e0b" />
                </div>
              </MethodItem>

              <MethodItem
                icon={<Globe size={14} style={{ color: '#f59e0b' }} />}
                iconColor="#f59e0b"
                title="UX / Accessibility score — Lighthouse + structural analysis"
              >
                <p>
                  UX is derived from the{' '}
                  <strong style={{ color: '#e2e8f0' }}>Lighthouse Accessibility score</strong> (which
                  uses axe-core rules) combined with structural signals from our HTTP probe.
                </p>
                <p>Signals include:</p>
                <ul className="list-disc list-inside space-y-1 text-xs" style={{ color: '#94a3b8' }}>
                  <li>Viewport meta tag (mobile-friendliness)</li>
                  <li>HTML lang attribute</li>
                  <li>Image alt text on all images</li>
                  <li>Lighthouse accessibility score (axe-core)</li>
                  <li>Response time (TTFB proxy)</li>
                  <li>HTTPS enforcement</li>
                </ul>
                <div className="flex flex-wrap gap-2 pt-1">
                  <SourceBadge name="Lighthouse Accessibility" url="https://developer.chrome.com/docs/lighthouse/accessibility" color="#f59e0b" />
                  <SourceBadge name="axe-core" url="https://github.com/dequelabs/axe-core" color="#818cf8" />
                </div>
              </MethodItem>

              <MethodItem
                icon={<BarChart3 size={14} style={{ color: '#a763f1' }} />}
                iconColor="#a763f1"
                title="Design / Best Practices score — Lighthouse + HTTP headers"
              >
                <p>
                  Design and best practices are scored from the{' '}
                  <strong style={{ color: '#e2e8f0' }}>Lighthouse Best Practices category</strong> plus
                  our own security header inspection.
                </p>
                <p>Signals include:</p>
                <ul className="list-disc list-inside space-y-1 text-xs" style={{ color: '#94a3b8' }}>
                  <li>Lighthouse Best Practices score</li>
                  <li>HTTPS redirect enforcement</li>
                  <li>Security headers (HSTS, CSP, X-Frame-Options, etc.)</li>
                  <li>Favicon presence</li>
                  <li>PWA manifest + theme-color</li>
                  <li>Redirect chain length</li>
                  <li>Response compression (gzip / brotli)</li>
                </ul>
                <div className="flex flex-wrap gap-2 pt-1">
                  <SourceBadge name="Lighthouse Best Practices" url="https://developer.chrome.com/docs/lighthouse/best-practices" color="#a763f1" />
                  <SourceBadge name="securityheaders.com" url="https://securityheaders.com" color="#6366F1" />
                </div>
              </MethodItem>

              <MethodItem
                icon={<Cpu size={14} style={{ color: '#6366F1' }} />}
                iconColor="#6366F1"
                title="Overall score — weighted composite"
              >
                <p>
                  The overall score is a{' '}
                  <strong style={{ color: '#e2e8f0' }}>weighted average</strong> of the four category
                  scores:
                </p>
                <div className="rounded-lg overflow-hidden" style={{ border: '1px solid rgba(99,102,241,0.2)' }}>
                  <table className="w-full text-xs">
                    <thead>
                      <tr style={{ background: 'rgba(99,102,241,0.08)' }}>
                        <th className="px-3 py-2 text-left font-semibold" style={{ color: '#818cf8' }}>Category</th>
                        <th className="px-3 py-2 text-right font-semibold" style={{ color: '#818cf8' }}>Weight</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { cat: 'Performance', w: '35%', color: '#10b981' },
                        { cat: 'SEO', w: '30%', color: '#818cf8' },
                        { cat: 'UX / Accessibility', w: '20%', color: '#f59e0b' },
                        { cat: 'Design / Best Practices', w: '15%', color: '#a763f1' },
                      ].map((r, i) => (
                        <tr key={r.cat} className={i > 0 ? 'border-t' : ''} style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
                          <td className="px-3 py-2" style={{ color: r.color }}>{r.cat}</td>
                          <td className="px-3 py-2 text-right font-mono font-bold" style={{ color: '#e2e8f0' }}>{r.w}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p>
                  Grades (A–F) map to: A ≥ 90, B ≥ 75, C ≥ 60, D ≥ 45, F &lt; 45.
                </p>
              </MethodItem>

              <MethodItem
                icon={<Database size={14} style={{ color: '#10b981' }} />}
                iconColor="#10b981"
                title="HTTP probe — what we fetch directly"
                id="probe"
              >
                <p>
                  Before calling the PSI API, we fetch your page directly from our server. This
                  gives us signals that Lighthouse doesn't expose:
                </p>
                <ul className="list-disc list-inside space-y-1 text-xs" style={{ color: '#94a3b8' }}>
                  <li>Response time (TTFB)</li>
                  <li>HTTP status code + redirect chain</li>
                  <li>All HTTP response headers (security, caching, compression)</li>
                  <li>HTML source: title, meta, h1, canonical, OG tags, schema, robots</li>
                  <li>robots.txt + sitemap.xml discovery</li>
                  <li>Image count + alt text coverage</li>
                  <li>External stylesheet + script counts</li>
                  <li>Inline script count + bytes</li>
                  <li>Resource hints (preconnect, preload)</li>
                  <li>Favicon, manifest, theme-color</li>
                </ul>
                <p>
                  The probe uses a 10-second timeout and follows up to 5 redirects. It sends a
                  standard Chrome user-agent so servers don't block it as a bot.
                </p>
              </MethodItem>

              <MethodItem
                icon={<Lock size={14} style={{ color: '#6366F1' }} />}
                iconColor="#6366F1"
                title="Security headers grade — 7-header checklist"
              >
                <p>
                  We check for 7 protective HTTP response headers, each worth ~14 points toward
                  the security grade (A–F):
                </p>
                <ul className="list-disc list-inside space-y-1 text-xs font-mono" style={{ color: '#94a3b8' }}>
                  <li>Strict-Transport-Security (HSTS)</li>
                  <li>Content-Security-Policy (CSP)</li>
                  <li>X-Frame-Options</li>
                  <li>X-Content-Type-Options</li>
                  <li>Referrer-Policy</li>
                  <li>Permissions-Policy</li>
                  <li>Cross-Origin-Opener-Policy</li>
                </ul>
                <p>
                  This mirrors the methodology used by{' '}
                  <a href="https://securityheaders.com" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#818cf8' }}>
                    securityheaders.com
                  </a>. The security grade is informational — it does not affect the overall score.
                </p>
              </MethodItem>

              <MethodItem
                icon={<Code2 size={14} style={{ color: '#94a3b8' }} />}
                iconColor="#94a3b8"
                title="Audit fingerprint — tamper-evident verification"
              >
                <p>
                  Every audit report includes a{' '}
                  <strong style={{ color: '#e2e8f0' }}>16-character SHA-256 fingerprint</strong> computed
                  from: URL + scannedAt timestamp + all five category scores + signal count.
                </p>
                <p>
                  This lets you verify that a report hasn't been edited after the fact. The
                  fingerprint is shown on the audit results page next to the scan timestamp.
                </p>
                <div className="rounded-lg overflow-hidden" style={{ border: '1px solid rgba(99,102,241,0.2)' }}>
                  <pre className="px-3 py-2 text-[10px] overflow-x-auto" style={{ background: 'rgba(0,0,0,0.3)', color: '#94a3b8' }}>
{`// Fingerprint input (JSON-serialised)
{
  "url": "https://example.com",
  "scannedAt": "2026-05-23T08:00:00.000Z",
  "scores": { "overall": 74, "seo": 81, ... },
  "signalCount": 12
}
// SHA-256 → first 16 hex chars → "a3f8c2d1e9b04712"`}
                  </pre>
                </div>
              </MethodItem>

              <MethodItem
                icon={<Database size={14} style={{ color: '#22c55e' }} />}
                iconColor="#22c55e"
                title="Machine-readable transparency feed"
              >
                <p>
                  Everything on this page — the live self-audit scores, the timestamp, the
                  unfixed-issue list, and the run metadata — is published as a public JSON
                  endpoint. No auth, no rate limit, no scraping required. Hit it from a script,
                  a monitoring tool, or your browser:
                </p>
                <div className="rounded-lg overflow-hidden" style={{ border: '1px solid rgba(34,197,94,0.25)' }}>
                  <div className="flex items-center justify-between px-3 py-2 text-[11px] font-mono" style={{ background: 'rgba(34,197,94,0.08)' }}>
                    <span style={{ color: '#86efac' }}>GET /api/transparency</span>
                    <a
                      href="/api/transparency"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider transition-colors"
                      style={{ background: 'rgba(34,197,94,0.15)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.4)' }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(34,197,94,0.25)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(34,197,94,0.15)'; }}
                    >
                      Open JSON <ExternalLink size={10} />
                    </a>
                  </div>
                  <pre className="px-3 py-2 text-[10px] overflow-x-auto" style={{ background: 'rgba(0,0,0,0.3)', color: '#94a3b8' }}>
{`Content-Type: application/json; charset=utf-8
Cache-Control: public, max-age=3600, stale-while-revalidate=86400

{
  "scannedAt": "${data?.scannedAt ?? '2026-05-27T03:01:20.020Z'}",
  "scores": { "overall": ${data?.scores.overall ?? 25}, "performance": ${data?.scores.performance ?? 71}, "seo": ${data?.scores.seo ?? 0}, "ux": ${data?.scores.ux ?? 0}, "design": ${data?.scores.design ?? 0} },
  "unfixedIssues": [ ... ],
  "metadata": { "runCount": ${data?.metadata.runCount ?? 1}, "scoreRange": "${data?.metadata.scoreRange ?? '25'}" }
}`}
                  </pre>
                </div>
                <p>
                  Refreshed automatically every 7 days from a real audit run — same engine, same
                  data sources, same scoring rules as any audit you run on this site. If we
                  silently game our own numbers, this endpoint is where you'd catch it.
                </p>
              </MethodItem>

            </div>
          </section>

          {/* ── Known limitations ── */}
          <section id="limitations" className="space-y-5">
            <div className="flex items-center gap-2">
              <div className="w-1 h-5 rounded-full" style={{ background: '#f59e0b' }} />
              <h2 className="text-xl font-bold text-white">Known limitations</h2>
            </div>
            <div className="space-y-3">
              {[
                {
                  icon: <Info size={13} style={{ color: '#f59e0b' }} />,
                  color: '#f59e0b',
                  title: 'Lab data vs real-user experience',
                  body: 'Lighthouse runs in a controlled lab environment (throttled CPU, simulated 4G). Real users on fast connections will see better performance. We show CrUX field data alongside lab data when available so you can compare.',
                },
                {
                  icon: <AlertTriangle size={13} style={{ color: '#f59e0b' }} />,
                  color: '#f59e0b',
                  title: 'Single-page scan',
                  body: 'We audit your homepage (or the URL you provide). Internal pages, blog posts, and product pages may have different scores. A full site audit would require crawling every page.',
                },
                {
                  icon: <Globe size={13} style={{ color: '#818cf8' }} />,
                  color: '#818cf8',
                  title: 'Server location bias',
                  body: 'Our probe server runs from a single region (visible at the top of every audit report — it\'s detected at runtime, not assumed). Response times and TTFB you see in the report reflect that one vantage point and will differ from what users in other regions experience. Lighthouse and Core Web Vitals run on Google\'s infrastructure, which is independent of our probe location.',
                },
                {
                  icon: <Lock size={13} style={{ color: '#94a3b8' }} />,
                  color: '#94a3b8',
                  title: 'Login-gated pages',
                  body: 'We cannot audit pages that require authentication. If your important content is behind a login wall, the audit will only reflect the public-facing pages.',
                },
                {
                  icon: <Cpu size={13} style={{ color: '#6366F1' }} />,
                  color: '#6366F1',
                  title: 'Score variance between runs',
                  body: 'Lighthouse scores can naturally vary between runs due to network conditions and server load. We run 5 independent PSI audits and take the median to reduce this variance. The stability panel on your results page shows the score range.',
                },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: i * 0.06 }}
                  className="flex gap-3 p-4 rounded-xl"
                  style={{
                    background: `${item.color}06`,
                    border: `1px solid ${item.color}18`,
                  }}
                >
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                    style={{ background: `${item.color}15` }}
                  >
                    {item.icon}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground mb-1">{item.title}</p>
                    <p className="text-xs leading-relaxed" style={{ color: '#64748b' }}>{item.body}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>

          {/* ── Data retention + privacy ── */}
          <section id="privacy" className="space-y-5">
            <div className="flex items-center gap-2">
              <div className="w-1 h-5 rounded-full" style={{ background: '#10b981' }} />
              <h2 className="text-xl font-bold text-white">Data retention &amp; privacy</h2>
            </div>
            <div className="rounded-2xl p-6 space-y-4" style={{
              background: 'rgba(16,185,129,0.04)',
              border: '1px solid rgba(16,185,129,0.15)',
            }}>
              {[
                { icon: <CheckCircle size={13} style={{ color: '#10b981' }} />, text: 'Audit results are stored server-side, keyed by a SHA-256 hash of your URL. No personal data is stored alongside audit results.' },
                { icon: <CheckCircle size={13} style={{ color: '#10b981' }} />, text: 'We do not store the full HTML of your page — only the extracted signals (title, meta, header counts, etc.).' },
                { icon: <CheckCircle size={13} style={{ color: '#10b981' }} />, text: 'Audit history is retained for up to 90 days. After that, old records are automatically purged.' },
                { icon: <CheckCircle size={13} style={{ color: '#10b981' }} />, text: 'We never sell audit data to third parties. Aggregate, anonymised statistics may be used to improve the engine.' },
                { icon: <CheckCircle size={13} style={{ color: '#10b981' }} />, text: 'The "email when done" feature stores your email only until the audit completes, then it is deleted.' },
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-2.5">
                  <div className="flex-shrink-0 mt-0.5">{item.icon}</div>
                  <p className="text-sm leading-relaxed" style={{ color: '#94a3b8' }}>{item.text}</p>
                </div>
              ))}
            </div>
            <p className="text-xs" style={{ color: '#475569' }}>
              For full details, see our{' '}
              <a href="/privacy" className="underline" style={{ color: '#818cf8' }}>Privacy Policy</a>.
            </p>
          </section>

          {/* ── Footer CTA ── */}
          <div className="rounded-2xl p-6 text-center" style={{
            background: 'linear-gradient(135deg, rgba(99,102,241,0.1), rgba(167,99,241,0.06))',
            border: '1px solid rgba(99,102,241,0.25)',
          }}>
            <p className="text-sm font-semibold text-foreground mb-1">Ready to audit your site?</p>
            <p className="text-xs text-muted-foreground mb-4">
              Free, instant, no signup required.
            </p>
            <a
              href="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white"
              style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)' }}
            >
              <Zap size={13} />
              Analyze my site free
            </a>
          </div>

        </div>
      </main>
    </>
  );
}
