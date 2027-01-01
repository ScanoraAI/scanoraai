/**
 * /report/:token — Shared report page
 *
 * Two flows, dispatched on the token shape:
 *
 * 1. PERSISTENT REPORT (16-char base62 ID)
 *    Loads the saved audit from /api/report/:id and renders the FULL audit
 *    results UI (the same component used at /audit-results, but reading
 *    from the API instead of sessionStorage). Reports persist for 90 days
 *    by default; longer for paid audits.
 *
 * 2. LEGACY SHARE TOKEN (anything else, e.g. "example-com-72-lx3k9")
 *    Synthesised tokens from older versions of the share modal. We can't
 *    show the report (we never saved it) so we redirect home with the
 *    domain pre-filled and explain. This is the honest version of what
 *    the old page did silently.
 *
 * The 16-char base62 detection is precise — generateAuditId() in
 * server/audit-store.ts produces exactly that shape.
 */

import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Zap, Globe, ArrowRight, AlertTriangle, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import AuditResultsPage from './audit-results';

// 16 chars from our generator's alphabet (A-Z a-z 0-9, no 0/O/1/l/I).
const PERSISTENT_ID_RE = /^[A-Za-z0-9]{16}$/;

function isPersistentId(token: string): boolean {
  return PERSISTENT_ID_RE.test(token);
}

function decodeLegacyToken(token: string): { domain: string; score: number } | null {
  try {
    const parts = token.split('-');
    if (parts.length < 3) return null;
    const score = parseInt(parts[parts.length - 2] ?? '0', 10);
    const domainParts = parts.slice(0, parts.length - 2);
    const domain = domainParts.join('.').replace(/\.$/, '');
    if (!domain || isNaN(score)) return null;
    return { domain, score };
  } catch {
    return null;
  }
}

export default function ReportPage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();

  // ─── Persistent report flow ──────────────────────────────────────────────
  // For 16-char IDs we hand off to the actual audit-results renderer, which
  // accepts a `persistentId` prop and fetches /api/report/:id. This keeps a
  // single source of truth for the UI and avoids duplicating the report page.
  if (token && isPersistentId(token)) {
    return <PersistentReportLoader id={token} />;
  }

  // ─── Legacy share token flow ─────────────────────────────────────────────
  return <LegacyTokenView token={token} navigate={navigate} />;
}

// ─── Persistent report loader ────────────────────────────────────────────────

interface ReportPayload {
  id: string;
  url: string;
  report: {
    auditId?: string;
    auditFingerprint?: string;
    url?: string;
    [k: string]: unknown;
  };
  rawPsiResponse: unknown;
  scannedAt: string;
  expiresAt: string | null;
  createdAt: string;
}

function PersistentReportLoader({ id }: { id: string }) {
  const [state, setState] = useState<
    | { kind: 'loading' }
    | { kind: 'error'; status: number; message: string; hint?: string }
    | { kind: 'ready'; data: ReportPayload }
  >({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/report/${encodeURIComponent(id)}`);
        const body = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) {
          const errBody = body as { error?: string; hint?: string };
          setState({
            kind: 'error',
            status: res.status,
            message: errBody.error ?? `Request failed (${res.status})`,
            ...(errBody.hint ? { hint: errBody.hint } : {}),
          });
          return;
        }
        setState({ kind: 'ready', data: body as ReportPayload });
      } catch (err) {
        if (cancelled) return;
        setState({
          kind: 'error',
          status: 0,
          message: err instanceof Error ? err.message : 'Network error.',
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (state.kind === 'loading') {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Helmet>
          <title>Loading audit report — ScanoraAI</title>
          <meta name="robots" content="noindex" />
        </Helmet>
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 size={28} className="animate-spin" style={{ color: '#818cf8' }} />
          <p className="text-sm">Loading saved audit report…</p>
        </div>
      </div>
    );
  }

  if (state.kind === 'error') {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
        <Helmet>
          <title>Report not found — ScanoraAI</title>
          <meta name="robots" content="noindex" />
        </Helmet>
        <AlertTriangle size={32} style={{ color: '#f59e0b' }} className="mb-3" />
        <h1 className="text-xl font-bold text-foreground mb-2">
          {state.status === 404 ? 'Report not found' : 'Could not load report'}
        </h1>
        <p className="text-sm text-muted-foreground max-w-md mb-2">{state.message}</p>
        {state.hint && (
          <p className="text-xs text-muted-foreground max-w-md mb-6 opacity-75">{state.hint}</p>
        )}
        <button
          onClick={() => (window.location.href = '/')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
          style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)' }}
        >
          Run a new audit <ArrowRight size={14} />
        </button>
      </div>
    );
  }

  // The audit-results page reads from sessionStorage by default. We hand it
  // the loaded report through a one-shot sessionStorage seed and a flag in
  // location state so the page reads from the seed instead of polling.
  // This keeps the heavy report-rendering logic in one place.
  const domain = state.data.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const score = (state.data.report as any)?.scores?.performance as number | undefined;

  const ogUrl = new URL('https://scanoraai.com/api/og');
  ogUrl.searchParams.set('title', `Website Audit for ${domain}`);
  ogUrl.searchParams.set('description', 'Full website audit report. Performance, SEO, and Accessibility scores.');
  ogUrl.searchParams.set('url', domain);
  if (score !== undefined) {
    ogUrl.searchParams.set('score', String(score));
  }

  // Reports produced before the 1 Jan 2027 measurement change were scored with the
  // desktop-inclusive Lighthouse fallback and the 8-96 clamp. Their figures are real
  // for their date but are not comparable with audits run after it, so they are
  // labelled on the page rather than silently re-presented as current.
  const MEASUREMENT_CHANGE_AT = Date.parse('2027-01-01T00:00:00Z');
  const scannedMs = Date.parse(state.data.scannedAt);
  const isHistoricReport = Number.isFinite(scannedMs) && scannedMs < MEASUREMENT_CHANGE_AT;

  return (
    <>
      <Helmet>
        <title>Audit Report for {domain} — ScanoraAI</title>
        <meta property="og:title" content={`Website Audit for ${domain}`} />
        <meta property="og:description" content="Full website audit report. Performance, SEO, and Accessibility scores." />
        <meta property="og:image" content={ogUrl.toString()} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>
      {isHistoricReport && (
        <div
          role="note"
          className="mx-auto max-w-7xl px-4 pt-4"
        >
          <div
            className="rounded-xl border px-4 py-3 text-sm"
            style={{ borderColor: 'rgba(251,191,36,0.35)', background: 'rgba(251,191,36,0.08)', color: '#fde68a' }}
          >
            <strong>Historic report.</strong> Measured on{' '}
            {new Date(state.data.scannedAt).toISOString().slice(0, 10)} under the previous method —
            Lighthouse performance could come from the desktop run, and category scores were clamped to
            8–96. The report is kept exactly as it was published; its figures are the ones recorded on
            that date and are not comparable with audits run after 1 January 2027, which use the mobile
            Lighthouse score only. Run a fresh audit for a current score.
          </div>
        </div>
      )}
      <AuditResultsPage historic={isHistoricReport} persistentReport={state.data.report as unknown as import('@/lib/ai-engine').AuditReport} />
    </>
  );
}

// ─── Legacy share token (best-effort redirect) ───────────────────────────────

function LegacyTokenView({
  token,
  navigate,
}: {
  token: string | undefined;
  navigate: ReturnType<typeof useNavigate>;
}) {
  const decoded = token ? decodeLegacyToken(token) : null;

  useEffect(() => {
    const t = setTimeout(() => {
      if (decoded?.domain) {
        navigate('/', { state: { prefillUrl: `https://${decoded.domain}` } });
      } else {
        navigate('/');
      }
    }, 4000);
    return () => clearTimeout(t);
  }, [decoded, navigate]);

  const domain = decoded?.domain ?? 'this site';
  const score = decoded?.score;
  const scoreColor =
    score !== undefined
      ? score >= 80
        ? '#10b981'
        : score >= 60
        ? '#f59e0b'
        : '#ef4444'
      : '#818cf8';

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4" style={{ background: '#0d0f1a' }}>
      <Helmet>
        <title>Shared Audit Report — ScanoraAI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[500px] h-[300px] rounded-full"
          style={{
            background: 'radial-gradient(ellipse, rgba(99,102,241,0.12) 0%, transparent 70%)',
            filter: 'blur(60px)',
          }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55 }}
        className="relative z-10 text-center max-w-md"
      >
        <div className="flex items-center justify-center gap-2 mb-8">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)' }}
          >
            <Zap size={14} className="text-white" fill="white" />
          </div>
          <span className="text-sm font-bold text-foreground">ScanoraAI</span>
        </div>

        {score !== undefined && (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.15, duration: 0.45, type: 'spring', stiffness: 200 }}
            className="inline-flex flex-col items-center px-8 py-5 rounded-2xl border mb-6"
            style={{ background: `${scoreColor}08`, borderColor: `${scoreColor}30` }}
          >
            <span className="text-5xl font-bold font-mono" style={{ color: scoreColor }}>
              {score}
            </span>
            <span className="text-sm text-muted-foreground mt-1">/100 overall score</span>
          </motion.div>
        )}

        <div className="flex items-center justify-center gap-2 mb-3">
          <Globe size={14} style={{ color: '#818cf8' }} />
          <span className="text-sm font-mono text-foreground">{domain}</span>
        </div>

        <h1 className="text-xl font-bold text-foreground mb-2">Someone shared an audit summary with you</h1>
        <p className="text-sm text-muted-foreground mb-8 leading-relaxed">
          This is a legacy share link — the full report data isn&apos;t available, but you can run a fresh audit on{' '}
          {decoded?.domain ?? 'any site'} in 10&ndash;25 seconds.
        </p>

        <motion.button
          onClick={() => navigate('/', { state: decoded?.domain ? { prefillUrl: `https://${decoded.domain}` } : undefined })}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-sm font-bold text-white"
          style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', boxShadow: '0 0 20px rgba(99,102,241,0.3)' }}
        >
          Analyze {decoded?.domain ? 'this site' : 'My Site'} <ArrowRight size={14} />
        </motion.button>

        <p className="text-xs text-muted-foreground mt-4" style={{ color: '#94a3b8' }}>
          Redirecting automatically in a moment…
        </p>
      </motion.div>
    </div>
  );
}
