/**
 * RecentAuditsWidget
 * ──────────────────
 * Shows the last 5 audits for the currently logged-in user, right below the
 * hero scan form on the homepage. Guests see nothing (null render).
 *
 * Data source: GET /api/my/audits?limit=5
 * Auth check:  useSession() from auth-client — renders nothing while pending
 *              and nothing when unauthenticated, so there's zero layout shift
 *              for the majority of visitors who are not signed in.
 *
 * Design:
 *   - Dark card matching the homepage palette (#0d0f1a / indigo accents)
 *   - Score pill (green ≥80, amber 60–79, red <60)
 *   - Domain + relative time ("3 days ago")
 *   - "View report" link → /report/:id
 *   - "Re-audit" button → pre-fills the homepage input and triggers a scan
 *   - Skeleton loading state (3 placeholder rows)
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, ExternalLink, RefreshCw, History } from 'lucide-react';
import { useSession } from '@/lib/auth/auth-client';

// ─── Types ────────────────────────────────────────────────────────────────────

interface AuditRow {
  kind: 'single' | 'site';
  id: string;
  url: string;
  overallScore: number | null;
  pagesAudited?: number;
  scannedAt: string;
  expiresAt: string | null;
  reportUrl: string;
}

interface Props {
  /** Called when the user clicks "Re-audit" — pre-fills the hero input */
  onReaudit: (url: string) => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins  < 2)  return 'just now';
  if (mins  < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days  < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function scoreColor(score: number | null): string {
  if (score === null) return '#64748b';
  if (score >= 80) return '#22c55e';
  if (score >= 60) return '#f59e0b';
  return '#ef4444';
}

function stripProtocol(url: string): string {
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

// ─── Skeleton row ─────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-xl animate-pulse"
      style={{ background: 'rgba(255,255,255,0.03)' }}
    >
      <div className="w-9 h-9 rounded-lg flex-shrink-0" style={{ background: 'rgba(255,255,255,0.06)' }} />
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="h-3 rounded" style={{ background: 'rgba(255,255,255,0.07)', width: '55%' }} />
        <div className="h-2.5 rounded" style={{ background: 'rgba(255,255,255,0.04)', width: '30%' }} />
      </div>
      <div className="w-16 h-7 rounded-lg flex-shrink-0" style={{ background: 'rgba(255,255,255,0.05)' }} />
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function RecentAuditsWidget({ onReaudit }: Props) {
  const { isAuthenticated, isPending } = useSession();
  const [audits, setAudits]   = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch('/api/my/audits?limit=5')
      .then(r => r.json())
      .then((data: { audits?: AuditRow[]; error?: string }) => {
        if (cancelled) return;
        if (data.error) { setError(data.error); setLoading(false); return; }
        setAudits(data.audits ?? []);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load history.');
        setLoading(false);
      });

    return () => { cancelled = true; };
  }, [isAuthenticated]);

  // Don't render anything while auth is resolving or user is a guest
  if (isPending || !isAuthenticated) return null;

  // Don't render if no audits and not loading (first-time user)
  if (!loading && !error && audits.length === 0) return null;

  return (
    <AnimatePresence>
      <motion.section
        key="recent-audits"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        aria-label="Your recent audits"
        style={{
          maxWidth: 680,
          margin: '0 auto',
          padding: '0 16px 40px',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <History size={14} style={{ color: '#6366f1' }} />
            <span className="text-sm font-semibold" style={{ color: '#94a3b8' }}>
              Your recent audits
            </span>
          </div>
          <Link
            to="/dashboard"
            className="text-xs hover:underline flex items-center gap-1"
            style={{ color: '#6366f1' }}
          >
            View all
            <ExternalLink size={10} />
          </Link>
        </div>

        {/* Content */}
        <div
          className="rounded-2xl overflow-hidden"
          style={{
            background: 'rgba(13,15,26,0.85)',
            border: '1px solid rgba(99,102,241,0.15)',
            backdropFilter: 'blur(12px)',
          }}
        >
          {loading && (
            <div className="p-2 space-y-1.5">
              <SkeletonRow />
              <SkeletonRow />
              <SkeletonRow />
            </div>
          )}

          {error && !loading && (
            <p className="px-4 py-3 text-xs" style={{ color: '#f87171' }}>
              {error}
            </p>
          )}

          {!loading && !error && audits.length > 0 && (
            <ul className="divide-y" style={{ borderColor: 'rgba(99,102,241,0.08)' }}>
              {audits.map((audit, i) => {
                const color  = scoreColor(audit.overallScore);
                const domain = stripProtocol(audit.url);
                return (
                  <motion.li
                    key={audit.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.2, delay: i * 0.04 }}
                    className="flex items-center gap-3 px-4 py-3 group"
                  >
                    {/* Score pill */}
                    <div
                      className="w-10 h-10 rounded-xl flex-shrink-0 flex flex-col items-center justify-center"
                      style={{
                        background: `${color}14`,
                        border: `1.5px solid ${color}30`,
                      }}
                      aria-label={`Score: ${audit.overallScore ?? 'N/A'}`}
                    >
                      {audit.overallScore !== null ? (
                        <>
                          <span className="text-sm font-bold leading-none tabular-nums" style={{ color }}>
                            {audit.overallScore}
                          </span>
                          <span className="text-[9px] leading-none mt-0.5" style={{ color: '#64748b' }}>/100</span>
                        </>
                      ) : (
                        <span className="text-xs" style={{ color: '#64748b' }}>—</span>
                      )}
                    </div>

                    {/* Domain + time */}
                    <div className="flex-1 min-w-0">
                      <p
                        className="text-sm font-medium truncate"
                        style={{ color: '#e2e8f0' }}
                        title={audit.url}
                      >
                        {domain}
                      </p>
                      <p className="flex items-center gap-1 text-xs mt-0.5" style={{ color: '#64748b' }}>
                        <Clock size={10} />
                        {relativeTime(audit.scannedAt)}
                        {audit.kind === 'site' && audit.pagesAudited && (
                          <span style={{ color: '#475569' }}>· {audit.pagesAudited} pages</span>
                        )}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => onReaudit(audit.url)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors"
                        style={{
                          background: 'rgba(99,102,241,0.08)',
                          border: '1px solid rgba(99,102,241,0.2)',
                          color: '#818cf8',
                        }}
                        title="Re-audit this URL"
                        aria-label={`Re-audit ${domain}`}
                      >
                        <RefreshCw size={10} />
                        Re-audit
                      </button>
                      <Link
                        to={audit.reportUrl}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors"
                        style={{
                          background: 'rgba(255,255,255,0.04)',
                          border: '1px solid rgba(255,255,255,0.08)',
                          color: '#94a3b8',
                        }}
                        aria-label={`View report for ${domain}`}
                      >
                        <ExternalLink size={10} />
                        Report
                      </Link>
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          )}
        </div>
      </motion.section>
    </AnimatePresence>
  );
}
