import { useState, useMemo, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import { Helmet } from 'react-helmet-async';
import {
  LayoutDashboard, Trash2, Pin, PinOff, Search, SortAsc, SortDesc,
  ArrowRight, TrendingUp, TrendingDown, Minus, Clock, Globe,
  BarChart2, Zap, AlertTriangle, CheckCircle2, RefreshCw,
  ChevronDown, ChevronUp, X, Star, LineChart,
} from 'lucide-react';
import { useDashboardStore, type SavedAudit } from '@/lib/dashboard-store';
import type { AuditSignal } from '@/lib/ai-engine';
import { useSession } from '@/lib/auth/auth-client';

// ── Animation variants ────────────────────────────────────────────────────────
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
};

const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function scoreColor(score: number): string {
  if (score >= 80) return '#10b981';
  if (score >= 60) return '#f59e0b';
  return '#ef4444';
}



function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

// ── Score ring ────────────────────────────────────────────────────────────────
function ScoreRing({ score, size = 52 }: { score: number; size?: number }) {
  const r = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  const fill = (score / 100) * circ;
  const color = scoreColor(score);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="flex-shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={4} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={4}
        strokeDasharray={`${fill} ${circ}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="50%" dominantBaseline="middle" textAnchor="middle"
        fill={color} fontSize={size < 50 ? 10 : 13} fontWeight="700" fontFamily="inherit">
        {score}
      </text>
    </svg>
  );
}

// ── Mini bar ──────────────────────────────────────────────────────────────────
function MiniBar({ label, score }: { label: string; score: number }) {
  const color = scoreColor(score);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wide" style={{ color: '#94a3b8' }}>{label}</span>
        <span className="text-xs font-bold" style={{ color }}>{score}</span>
      </div>
      <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <div className="h-full rounded-full" style={{ width: `${score}%`, background: color, transition: 'width 0.6s ease' }} />
      </div>
    </div>
  );
}

// ── Delta badge ───────────────────────────────────────────────────────────────
function Delta({ prev, curr }: { prev: number; curr: number }) {
  const diff = curr - prev;
  if (Math.abs(diff) < 1) return <Minus size={11} style={{ color: '#64748b' }} />;
  const up = diff > 0;
  return (
    <span className="flex items-center gap-0.5 text-xs font-bold"
      style={{ color: up ? '#10b981' : '#ef4444' }}>
      {up ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
      {up ? '+' : ''}{diff}
    </span>
  );
}

// ── Audit card ────────────────────────────────────────────────────────────────
function AuditCard({
  audit,
  prevAudit,
  onRemove,
  onPin,
  onRerun,
}: {
  audit: SavedAudit;
  prevAudit: SavedAudit | undefined;
  onRemove: () => void;
  onPin: () => void;
  onRerun: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const { report } = audit;
  const overall = report.scores.overall;

  return (
    <motion.div
      layout
      variants={fadeUp}
      className="rounded-2xl border overflow-hidden"
      style={{
        borderColor: audit.pinned ? 'rgba(99,102,241,0.35)' : 'rgba(99,102,241,0.1)',
        background: audit.pinned ? 'rgba(99,102,241,0.04)' : 'rgba(255,255,255,0.015)',
        boxShadow: audit.pinned ? '0 0 24px rgba(99,102,241,0.08)' : 'none',
      }}
    >
      {/* Card header */}
      <div className="flex items-start gap-4 p-4">
        {/* Score ring */}
        <ScoreRing score={overall} size={52} />

        {/* Domain + meta */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-sm text-white truncate max-w-[200px]">{report.domain}</span>
            {audit.pinned && (
              <span className="text-xs font-bold px-1.5 py-0.5 rounded-full"
                style={{ background: 'rgba(99,102,241,0.18)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.3)' }}>
                Pinned
              </span>
            )}
            {prevAudit && (
              <Delta prev={prevAudit.report.scores.overall} curr={overall} />
            )}
          </div>
          <p className="text-xs mt-0.5 truncate" style={{ color: '#94a3b8' }}>
            {report.url}
          </p>
          <div className="flex items-center gap-3 mt-1.5">
            <span className="flex items-center gap-1 text-xs" style={{ color: '#7c8fa3' }}>
              <Clock size={9} /> {timeAgo(audit.savedAt)}
            </span>
            <span className="flex items-center gap-1 text-xs" style={{ color: '#7c8fa3' }}>
              <Globe size={9} /> {report.reachable ? 'Reachable' : 'Unreachable'}
            </span>
            {report.responseTimeMs > 0 && (
              <span className="flex items-center gap-1 text-xs" style={{ color: '#7c8fa3' }}>
                <Zap size={9} /> {report.responseTimeMs}ms
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={onPin}
            title={audit.pinned ? 'Unpin' : 'Pin'}
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
            style={{
              background: audit.pinned ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.04)',
              color: audit.pinned ? '#818cf8' : '#94a3b8',
            }}
          >
            {audit.pinned ? <PinOff size={12} /> : <Pin size={12} />}
          </button>
          <button
            onClick={onRerun}
            title="Re-run audit"
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
            style={{ background: 'rgba(255,255,255,0.04)', color: '#94a3b8' }}
            onMouseEnter={e => { e.currentTarget.style.color = '#818cf8'; e.currentTarget.style.background = 'rgba(99,102,241,0.1)'; }}
            onMouseLeave={e => { e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
          >
            <RefreshCw size={12} />
          </button>
          <button
            onClick={onRemove}
            title="Remove"
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
            style={{ background: 'rgba(255,255,255,0.04)', color: '#94a3b8' }}
            onMouseEnter={e => { e.currentTarget.style.color = '#ef4444'; e.currentTarget.style.background = 'rgba(239,68,68,0.1)'; }}
            onMouseLeave={e => { e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
          >
            <Trash2 size={12} />
          </button>
          <button
            onClick={() => setExpanded(v => !v)}
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
            style={{ background: 'rgba(255,255,255,0.04)', color: '#94a3b8' }}
          >
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        </div>
      </div>

      {/* Score bars row */}
      <div className="grid grid-cols-4 gap-3 px-4 pb-3">
        <MiniBar label="SEO" score={report.scores.seo} />
        <MiniBar label="Perf" score={report.scores.performance} />
        <MiniBar label="UX" score={report.scores.ux} />
        <MiniBar label="Design" score={report.scores.design} />
      </div>

      {/* Expanded detail */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="detail"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' as const }}
            style={{ overflow: 'hidden' }}
          >
            <div className="border-t px-4 py-4" style={{ borderColor: 'rgba(99,102,241,0.1)' }}>
              {/* Top issues */}
              {(report.signals ?? []).slice(0, 3).map((sig: AuditSignal) => (
                <div key={sig.id} className="flex items-start gap-2 mb-2">
                  <AlertTriangle size={11} className="mt-0.5 flex-shrink-0"
                    style={{ color: sig.severity === 'Critical' ? '#ef4444' : '#f59e0b' }} />
                  <span className="text-xs" style={{ color: 'rgba(148,163,184,0.75)' }}>{sig.title}</span>
                </div>
              ))}
              <div className="flex items-center justify-between mt-3">
                <span className="text-xs" style={{ color: '#7c8fa3' }}>
                  Scanned {formatDate(audit.savedAt)} at {formatTime(audit.savedAt)}
                </span>
                <Link
                  to="/audit-results"
                  state={{ result: report }}
                  className="flex items-center gap-1 text-xs font-semibold"
                  style={{ color: '#818cf8' }}
                >
                  Full report <ArrowRight size={11} />
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Score History Chart ───────────────────────────────────────────────────────
type ScoreCategory = 'overall' | 'seo' | 'performance' | 'ux' | 'design';

const CATEGORY_META: Record<ScoreCategory, { label: string; color: string; dash?: string }> = {
  overall:     { label: 'Overall',     color: '#6366F1' },
  seo:         { label: 'SEO',         color: '#10b981' },
  performance: { label: 'Performance', color: '#f59e0b' },
  ux:          { label: 'UX',          color: '#a763f1' },
  design:      { label: 'Design',      color: '#38bdf8' },
};

const ALL_DOMAINS = '__all__';

function ScoreHistoryChart({ audits }: { audits: SavedAudit[] }) {
  const [activeCats, setActiveCats] = useState<Set<ScoreCategory>>(new Set(['overall']));
  const [domainFilter, setDomainFilter] = useState<string>(ALL_DOMAINS);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; audit: SavedAudit; score: number; cat: ScoreCategory } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const domains = useMemo(() => {
    const set = new Set(audits.map(a => a.report.domain));
    return Array.from(set).sort();
  }, [audits]);

  // Chronological, filtered by domain
  const points = useMemo(() => {
    const filtered = domainFilter === ALL_DOMAINS
      ? [...audits]
      : audits.filter(a => a.report.domain === domainFilter);
    return filtered.sort((a, b) => new Date(a.savedAt).getTime() - new Date(b.savedAt).getTime());
  }, [audits, domainFilter]);

  function toggleCat(cat: ScoreCategory) {
    setActiveCats(prev => {
      const next = new Set(prev);
      if (next.has(cat) && next.size === 1) return next; // keep at least one
      if (next.has(cat)) next.delete(cat); else next.add(cat);
      return next;
    });
  }

  if (audits.length === 0) {
    return (
      <div className="rounded-2xl border p-16 text-center"
        style={{ borderColor: 'rgba(99,102,241,0.1)', background: 'rgba(255,255,255,0.015)' }}>
        <LineChart size={28} className="mx-auto mb-3" style={{ color: 'rgba(99,102,241,0.3)' }} />
        <p className="text-sm font-semibold text-white mb-1">No data yet</p>
        <p className="text-xs" style={{ color: '#94a3b8' }}>
          Run audits and your score history will appear here.
        </p>
      </div>
    );
  }

  if (points.length < 2) {
    return (
      <div className="rounded-2xl border p-12 text-center"
        style={{ borderColor: 'rgba(99,102,241,0.1)', background: 'rgba(255,255,255,0.015)' }}>
        <LineChart size={28} className="mx-auto mb-3" style={{ color: 'rgba(99,102,241,0.3)' }} />
        <p className="text-sm font-semibold text-white mb-1">Need 2+ audits to draw a trend</p>
        <p className="text-xs" style={{ color: '#94a3b8' }}>
          {domainFilter !== ALL_DOMAINS
            ? `Only 1 audit for ${domainFilter}. Try "All domains" or run another audit.`
            : 'Run more audits and your score trend will appear here.'}
        </p>
      </div>
    );
  }

  // SVG layout constants
  const W = 800;
  const H = 260;
  const PAD = { top: 20, right: 24, bottom: 44, left: 40 };
  const chartW = W - PAD.left - PAD.right;
  const chartH = H - PAD.top - PAD.bottom;

  const n = points.length;
  const xOf = (i: number) => PAD.left + (i / (n - 1)) * chartW;
  const yOf = (score: number) => PAD.top + chartH - ((score / 100) * chartH);

  // Y-axis grid lines at 0, 25, 50, 75, 100
  const yTicks = [0, 25, 50, 75, 100];

  // Build SVG path for a category
  function buildPath(cat: ScoreCategory): string {
    return points.map((p, i) => {
      const x = xOf(i);
      const y = yOf(p.report.scores[cat]);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
  }

  // Build gradient area path
  function buildArea(cat: ScoreCategory): string {
    const line = points.map((p, i) => {
      const x = xOf(i);
      const y = yOf(p.report.scores[cat]);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    const lastX = xOf(n - 1).toFixed(1);
    const firstX = xOf(0).toFixed(1);
    const baseY = (PAD.top + chartH).toFixed(1);
    return `${line} L${lastX},${baseY} L${firstX},${baseY} Z`;
  }

  function handleMouseMove(e: React.MouseEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const scaleX = W / rect.width;
    const mx = (e.clientX - rect.left) * scaleX;
    // Find nearest point
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < n; i++) {
      const d = Math.abs(xOf(i) - mx);
      if (d < bestDist) { bestDist = d; best = i; }
    }
    const audit = points[best]!;
    const cat = Array.from(activeCats)[0] as ScoreCategory;
    const score = audit.report.scores[cat];
    setTooltip({
      x: xOf(best),
      y: yOf(score),
      audit,
      score,
      cat,
    });
  }

  const selectStyle: React.CSSProperties = {
    background: 'rgba(99,102,241,0.06)',
    border: '1px solid rgba(99,102,241,0.2)',
    borderRadius: '0.5rem',
    color: '#e2e8f0',
    fontSize: '0.7rem',
    padding: '0.3rem 0.5rem',
    outline: 'none',
  };

  return (
    <div className="rounded-2xl border overflow-hidden"
      style={{ borderColor: 'rgba(99,102,241,0.15)', background: 'rgba(255,255,255,0.015)' }}>

      {/* Header row */}
      <div className="flex flex-wrap items-center gap-3 px-5 pt-5 pb-3">
        <div className="flex items-center gap-2 mr-auto">
          <LineChart size={14} style={{ color: '#818cf8' }} />
          <h2 className="text-sm font-bold text-white">Score History</h2>
          <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
            style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.2)' }}>
            {points.length} data points
          </span>
        </div>

        {/* Domain filter */}
        {domains.length > 1 && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs uppercase tracking-wide" style={{ color: '#94a3b8' }}>Domain</span>
            <select value={domainFilter} onChange={e => setDomainFilter(e.target.value)} style={selectStyle}>
              <option value={ALL_DOMAINS} style={{ background: '#0d0f1a' }}>All domains</option>
              {domains.map(d => (
                <option key={d} value={d} style={{ background: '#0d0f1a' }}>{d}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Category toggles */}
      <div className="flex flex-wrap items-center gap-1.5 px-5 pb-4">
        {(Object.entries(CATEGORY_META) as [ScoreCategory, typeof CATEGORY_META[ScoreCategory]][]).map(([cat, meta]) => {
          const active = activeCats.has(cat);
          return (
            <button
              key={cat}
              onClick={() => toggleCat(cat)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all"
              style={{
                background: active ? `${meta.color}18` : 'rgba(255,255,255,0.03)',
                borderColor: active ? `${meta.color}55` : 'rgba(255,255,255,0.07)',
                color: active ? meta.color : '#94a3b8',
              }}
            >
              <span className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ background: active ? meta.color : '#374151' }} />
              {meta.label}
            </button>
          );
        })}
      </div>

      {/* SVG chart */}
      <div className="px-2 pb-4">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          style={{ overflow: 'visible', cursor: 'crosshair' }}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setTooltip(null)}
        >
          <defs>
            {(Object.entries(CATEGORY_META) as [ScoreCategory, typeof CATEGORY_META[ScoreCategory]][]).map(([cat, meta]) => (
              <linearGradient key={cat} id={`grad-${cat}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={meta.color} stopOpacity="0.18" />
                <stop offset="100%" stopColor={meta.color} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>

          {/* Y-axis grid lines */}
          {yTicks.map(tick => {
            const y = yOf(tick);
            return (
              <g key={tick}>
                <line
                  x1={PAD.left} y1={y} x2={PAD.left + chartW} y2={y}
                  stroke="rgba(255,255,255,0.05)" strokeWidth={1}
                  strokeDasharray={tick === 0 || tick === 100 ? undefined : '4 4'}
                />
                <text x={PAD.left - 6} y={y} textAnchor="end" dominantBaseline="middle"
                  fill="#7c8fa3" fontSize={10} fontFamily="inherit">
                  {tick}
                </text>
              </g>
            );
          })}

          {/* X-axis labels — show up to 8 evenly spaced */}
          {points.map((p, i) => {
            const step = Math.max(1, Math.floor(n / 8));
            if (i % step !== 0 && i !== n - 1) return null;
            const d = new Date(p.savedAt);
            const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            return (
              <text key={i} x={xOf(i)} y={H - 6} textAnchor="middle"
                fill="#7c8fa3" fontSize={10} fontFamily="inherit">
                {label}
              </text>
            );
          })}

          {/* Area fills (behind lines) */}
          {(Object.entries(CATEGORY_META) as [ScoreCategory, typeof CATEGORY_META[ScoreCategory]][]).map(([cat]) => {
            if (!activeCats.has(cat)) return null;
            return (
              <path key={`area-${cat}`} d={buildArea(cat)}
                fill={`url(#grad-${cat})`} />
            );
          })}

          {/* Lines */}
          {(Object.entries(CATEGORY_META) as [ScoreCategory, typeof CATEGORY_META[ScoreCategory]][]).map(([cat, meta]) => {
            if (!activeCats.has(cat)) return null;
            return (
              <path key={`line-${cat}`} d={buildPath(cat)}
                fill="none" stroke={meta.color} strokeWidth={2}
                strokeLinecap="round" strokeLinejoin="round" />
            );
          })}

          {/* Dots */}
          {(Object.entries(CATEGORY_META) as [ScoreCategory, typeof CATEGORY_META[ScoreCategory]][]).map(([cat, meta]) => {
            if (!activeCats.has(cat)) return null;
            return points.map((p, i) => (
              <circle key={`dot-${cat}-${i}`}
                cx={xOf(i)} cy={yOf(p.report.scores[cat])} r={3}
                fill={meta.color} stroke="rgba(13,15,26,0.9)" strokeWidth={1.5} />
            ));
          })}

          {/* Tooltip vertical line */}
          {tooltip && (
            <line
              x1={tooltip.x} y1={PAD.top} x2={tooltip.x} y2={PAD.top + chartH}
              stroke="rgba(255,255,255,0.12)" strokeWidth={1} strokeDasharray="3 3" />
          )}

          {/* Tooltip dot highlight */}
          {tooltip && (
            <circle cx={tooltip.x} cy={tooltip.y} r={5}
              fill={CATEGORY_META[tooltip.cat].color}
              stroke="rgba(13,15,26,0.9)" strokeWidth={2} />
          )}
        </svg>

        {/* Tooltip card */}
        <AnimatePresence>
          {tooltip && (
            <motion.div
              key="tooltip"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.12 }}
              className="mx-auto mt-1 rounded-xl border px-4 py-2.5 flex flex-wrap items-center gap-4 w-fit"
              style={{
                background: 'rgba(13,15,26,0.97)',
                borderColor: 'rgba(99,102,241,0.25)',
                boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
              }}
            >
              <div>
                <p className="text-xs uppercase tracking-wide mb-0.5" style={{ color: '#94a3b8' }}>Domain</p>
                <p className="text-xs font-semibold text-white">{tooltip.audit.report.domain}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide mb-0.5" style={{ color: '#94a3b8' }}>Date</p>
                <p className="text-xs font-semibold text-white">
                  {new Date(tooltip.audit.savedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </p>
              </div>
              {(Object.entries(CATEGORY_META) as [ScoreCategory, typeof CATEGORY_META[ScoreCategory]][])
                .filter(([cat]) => activeCats.has(cat))
                .map(([cat, meta]) => (
                  <div key={cat}>
                    <p className="text-xs uppercase tracking-wide mb-0.5" style={{ color: '#94a3b8' }}>{meta.label}</p>
                    <p className="text-xs font-bold" style={{ color: meta.color }}>
                      {tooltip.audit.report.scores[cat]}
                    </p>
                  </div>
                ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ── Comparison panel ───────────────────────────────────────────────────────────
function ComparePanel({ audits }: { audits: SavedAudit[] }) {
  const [aId, setAId] = useState<string>(audits[0]?.id ?? '');
  const [bId, setBId] = useState<string>(audits[1]?.id ?? '');

  const a = audits.find(x => x.id === aId);
  const b = audits.find(x => x.id === bId);

  const cats: { key: 'overall' | 'seo' | 'performance' | 'ux' | 'design'; label: string }[] = [
    { key: 'overall', label: 'Overall' },
    { key: 'seo', label: 'SEO' },
    { key: 'performance', label: 'Performance' },
    { key: 'ux', label: 'UX' },
    { key: 'design', label: 'Design' },
  ];

  if (audits.length < 2) {
    return (
      <div className="rounded-2xl border p-8 text-center"
        style={{ borderColor: 'rgba(99,102,241,0.1)', background: 'rgba(255,255,255,0.015)' }}>
        <BarChart2 size={28} className="mx-auto mb-3" style={{ color: 'rgba(99,102,241,0.3)' }} />
        <p className="text-sm font-semibold text-white mb-1">Need 2+ audits to compare</p>
        <p className="text-xs" style={{ color: '#94a3b8' }}>
          Run more audits and they'll appear here for side-by-side comparison.
        </p>
      </div>
    );
  }

  const selectStyle: React.CSSProperties = {
    background: 'rgba(99,102,241,0.06)',
    border: '1px solid rgba(99,102,241,0.2)',
    borderRadius: '0.5rem',
    color: '#e2e8f0',
    fontSize: '0.75rem',
    padding: '0.375rem 0.625rem',
    outline: 'none',
    width: '100%',
  };

  return (
    <div className="rounded-2xl border p-5"
      style={{ borderColor: 'rgba(99,102,241,0.15)', background: 'rgba(255,255,255,0.015)' }}>
      <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
        <BarChart2 size={14} style={{ color: '#818cf8' }} /> Side-by-side comparison
      </h2>

      {/* Selectors */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <div>
          <label className="text-xs uppercase tracking-wide mb-1 block" style={{ color: '#94a3b8' }}>Site A</label>
          <select value={aId} onChange={e => setAId(e.target.value)} style={selectStyle}>
            {audits.map(a => (
              <option key={a.id} value={a.id} style={{ background: '#0d0f1a' }}>
                {a.report.domain} — {timeAgo(a.savedAt)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs uppercase tracking-wide mb-1 block" style={{ color: '#94a3b8' }}>Site B</label>
          <select value={bId} onChange={e => setBId(e.target.value)} style={selectStyle}>
            {audits.map(b => (
              <option key={b.id} value={b.id} style={{ background: '#0d0f1a' }}>
                {b.report.domain} — {timeAgo(b.savedAt)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Comparison bars */}
      {a && b && cats.map(({ key, label }) => {
        const sa = a.report.scores[key];
        const sb = b.report.scores[key];
        const winner = sa > sb ? 'a' : sb > sa ? 'b' : 'tie';
        return (
          <div key={key} className="mb-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs uppercase tracking-wide" style={{ color: '#94a3b8' }}>{label}</span>
              <span className="text-xs" style={{ color: '#7c8fa3' }}>
                {sa} vs {sb}
                {winner !== 'tie' && (
                  <span className="ml-1 font-bold" style={{ color: '#10b981' }}>
                    {winner === 'a' ? 'A wins' : 'B wins'} (+{Math.abs(sa - sb)})
                  </span>
                )}
              </span>
            </div>
            <div className="flex gap-1 h-2">
              <div className="flex-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                <div className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${sa}%`, background: scoreColor(sa) }} />
              </div>
              <div className="flex-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                <div className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${sb}%`, background: scoreColor(sb) }} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
type SortKey = 'date' | 'score' | 'domain';
type SortDir = 'asc' | 'desc';

interface ScheduleRow {
  id: number;
  url: string;
  frequency: 'weekly' | 'monthly';
  active: boolean;
  lastRunAt: string | null;
  nextRunAt: string;
  lastScore: number | null;
  lastAuditId: string | null;
}

export default function DashboardPage() {
  const { audits: localAudits, removeAudit, togglePin, clearAll } = useDashboardStore();
  const { isAuthenticated, isPending } = useSession();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [activeTab, setActiveTab] = useState<'history' | 'trend' | 'compare' | 'schedules'>('history');
  const [confirmClear, setConfirmClear] = useState(false);
  const [dbAudits, setDbAudits] = useState<SavedAudit[]>([]);
  const [dbLoading, setDbLoading] = useState(false);
  const [schedules, setSchedules] = useState<ScheduleRow[]>([]);
  const [schedulesLoading, setSchedulesLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    setDbLoading(true);
    fetch('/api/my/audits?limit=100')
      .then(r => r.json())
      .then((data: { audits?: Array<{ id: string; url: string; overallScore: number | null; scannedAt: string; reportUrl: string; kind: string; scores?: { seo: number; performance: number; ux: number; design: number }; reachable?: boolean }> }) => {
        if (!data.audits) return;
        const mapped: SavedAudit[] = data.audits.map(a => ({
          id: a.id,
          savedAt: a.scannedAt,
          pinned: false,
          report: {
            url: a.url,
            domain: (() => { try { return new URL(a.url).hostname.replace(/^www\./, ''); } catch { return a.url; } })(),
            scores: {
              overall:     a.overallScore ?? 0,
              seo:         a.scores?.seo         ?? 0,
              performance: a.scores?.performance ?? 0,
              ux:          a.scores?.ux          ?? 0,
              design:      a.scores?.design      ?? 0,
            },
            reachable:       a.reachable ?? true,
            responseTimeMs:  0,
          } as SavedAudit['report'],
        }));
        setDbAudits(mapped);
        setDbLoading(false);
      })
      .catch(() => setDbLoading(false));
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    setSchedulesLoading(true);
    fetch('/api/schedules')
      .then(r => r.json())
      .then((data: { schedules?: ScheduleRow[] }) => {
        setSchedules(data.schedules ?? []);
        setSchedulesLoading(false);
      })
      .catch(() => setSchedulesLoading(false));
  }, [isAuthenticated]);

  async function handleCancelSchedule(id: number) {
    if (cancellingId) return;
    setCancellingId(id);
    try {
      const res = await fetch(`/api/schedules/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSchedules(prev => prev.map(s => s.id === id ? { ...s, active: false } : s));
      }
    } catch { /* non-fatal */ }
    setCancellingId(null);
  }

  // For logged-in users prefer DB audits; guests use localStorage
  const audits = isAuthenticated ? dbAudits : localAudits;

  // Sorted + filtered list
  const displayed = useMemo(() => {
    let list = [...audits];
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(a => a.report.domain.toLowerCase().includes(q) || a.report.url.toLowerCase().includes(q));
    }
    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'date') cmp = new Date(a.savedAt).getTime() - new Date(b.savedAt).getTime();
      if (sortKey === 'score') cmp = a.report.scores.overall - b.report.scores.overall;
      if (sortKey === 'domain') cmp = a.report.domain.localeCompare(b.report.domain);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    // Pinned always first
    return [...list.filter(a => a.pinned), ...list.filter(a => !a.pinned)];
  }, [audits, query, sortKey, sortDir]);

  // Stats
  const avgScore = audits.length
    ? Math.round(audits.reduce((s, a) => s + a.report.scores.overall, 0) / audits.length)
    : 0;
  const bestAudit = audits.length
    ? audits.reduce((best, a) => a.report.scores.overall > best.report.scores.overall ? a : best)
    : null;
  const recentTrend = audits.length >= 2
    ? (audits[0]!.report.scores.overall - audits[1]!.report.scores.overall)
    : null;

  function handleRerun(audit: SavedAudit) {
    navigate('/', { state: { prefillUrl: audit.report.url } });
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
  }

  if (isPending || dbLoading) return (
    <main className="min-h-screen flex items-center justify-center" style={{ background: '#0d0f1a' }}>
      <div className="text-sm" style={{ color: '#94a3b8' }}>Loading your audits…</div>
    </main>
  );

  return (
    <main className="min-h-screen" style={{ background: '#0d0f1a' }}>
      <Helmet>
        <title>Dashboard — ScanoraAI</title>
        <meta name="description" content="View your saved audits, track score history, and compare sites side by side." />
        <link rel="canonical" href="https://scanoraai.com/dashboard" />
        <meta name="robots" content="noindex" />
      </Helmet>

      {/* ── Session notice banner ── */}
      <div className="border-b px-4 py-2.5 flex items-center justify-center gap-2"
        style={{ background: 'rgba(99,102,241,0.07)', borderColor: 'rgba(99,102,241,0.18)' }}>
        <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: isAuthenticated ? '#10b981' : '#f59e0b' }} />
        <p className="text-xs font-medium text-center" style={{ color: '#94a3b8' }}>
          {isAuthenticated
            ? <>Showing your audit history synced across all devices. <a href="/" className="font-semibold hover:text-indigo-300 transition-colors" style={{ color: '#818cf8' }}>Run a new audit →</a></>
            : <>Audit history is stored in your browser session. <a href="/login" className="font-semibold hover:text-indigo-300 transition-colors" style={{ color: '#818cf8' }}>Sign in</a> to sync across devices.</>
          }
        </p>
      </div>

      {/* ── Page header ── */}
      <div className="relative overflow-hidden border-b" style={{ borderColor: 'rgba(99,102,241,0.1)' }}>
        {/* Grid texture */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true"
          style={{
            backgroundImage: 'linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }} />
        <div className="relative z-10 max-w-5xl mx-auto px-4 py-10">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', boxShadow: '0 0 16px rgba(99,102,241,0.3)' }}>
                  <LayoutDashboard size={16} color="white" />
                </div>
                <h1 className="text-2xl font-bold text-white tracking-tight">Dashboard</h1>
              </div>
              <p className="text-sm" style={{ color: '#94a3b8' }}>
                Your saved audits, score history, and site comparisons.
              </p>
            </div>
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white shrink-0 transition-transform hover:scale-[1.02]"
              style={{ background: 'linear-gradient(135deg, #00F2FE, #6366F1, #A855F7)' }}
            >
              Run New Audit →
            </Link>
          </motion.div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8">

        {/* ── Stats row ── */}
        {audits.length > 0 && (
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8"
          >
            {[
              {
                label: 'Total audits',
                value: audits.length,
                icon: BarChart2,
                color: '#6366F1',
              },
              {
                label: 'Avg. score',
                value: avgScore,
                icon: Star,
                color: scoreColor(avgScore),
              },
              {
                label: 'Best site',
                value: bestAudit ? bestAudit.report.scores.overall : '—',
                sub: bestAudit?.report.domain,
                icon: CheckCircle2,
                color: '#10b981',
              },
              {
                label: 'Recent trend',
                value: recentTrend !== null
                  ? (recentTrend >= 0 ? `+${recentTrend}` : `${recentTrend}`)
                  : '—',
                icon: recentTrend !== null && recentTrend >= 0 ? TrendingUp : TrendingDown,
                color: recentTrend !== null && recentTrend >= 0 ? '#10b981' : '#ef4444',
              },
            ].map(stat => (
              <motion.div
                key={stat.label}
                variants={fadeUp}
                className="rounded-xl border p-4"
                style={{ borderColor: 'rgba(99,102,241,0.12)', background: 'rgba(255,255,255,0.02)' }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <stat.icon size={13} style={{ color: stat.color }} />
                  <span className="text-xs uppercase tracking-wide" style={{ color: '#94a3b8' }}>
                    {stat.label}
                  </span>
                </div>
                <p className="text-xl font-bold" style={{ color: stat.color }}>{stat.value}</p>
                {stat.sub && (
                  <p className="text-xs truncate mt-0.5" style={{ color: '#7c8fa3' }}>{stat.sub}</p>
                )}
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* ── Tabs ── */}
        <div className="flex items-center gap-1 mb-5 p-1 rounded-xl border w-fit"
          style={{ borderColor: 'rgba(99,102,241,0.15)', background: 'rgba(99,102,241,0.04)' }}>
          {(isAuthenticated
            ? (['history', 'trend', 'compare', 'schedules'] as const)
            : (['history', 'trend', 'compare'] as const)
          ).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all"
              style={{
                background: activeTab === tab ? 'rgba(99,102,241,0.2)' : 'transparent',
                color: activeTab === tab ? '#e2e8f0' : '#64748b',
              }}
            >
              {tab === 'history' ? 'Audit History' : tab === 'trend' ? 'Score History' : tab === 'compare' ? 'Compare Sites' : 'Scheduled Audits'}
            </button>
          ))}
        </div>

        {/* ── History tab ── */}
        {activeTab === 'history' && (
          <>
            {audits.length === 0 ? (
              /* Empty state */
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border p-16 text-center"
                style={{ borderColor: 'rgba(99,102,241,0.1)', background: 'rgba(255,255,255,0.015)' }}
              >
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
                  style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.18)' }}>
                  <LayoutDashboard size={22} style={{ color: 'rgba(99,102,241,0.5)' }} />
                </div>
                <h2 className="text-lg font-bold text-white mb-2">No audits yet</h2>
                <p className="text-sm mb-6 max-w-xs mx-auto" style={{ color: '#94a3b8' }}>
                  Run your first audit and it'll be saved here automatically for tracking and comparison.
                </p>
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', boxShadow: '0 0 18px rgba(99,102,241,0.3)' }}
                >
                  <Zap size={13} fill="white" /> Audit My Site
                </Link>
              </motion.div>
            ) : (
              <>
                {/* Toolbar */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
                  {/* Search */}
                  <div className="relative flex-1 max-w-xs">
                    <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: '#64748b' }} />
                    <input
                      type="text"
                      placeholder="Filter by domain…"
                      aria-label="Filter audits by domain"
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 rounded-lg text-xs outline-none"
                      style={{
                        background: 'rgba(99,102,241,0.06)',
                        border: '1px solid rgba(99,102,241,0.18)',
                        color: '#e2e8f0',
                      }}
                    />
                    {query && (
                      <button onClick={() => setQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2">
                        <X size={11} style={{ color: '#94a3b8' }} />
                      </button>
                    )}
                  </div>

                  {/* Sort buttons */}
                  <div className="flex items-center gap-1">
                    {(['date', 'score', 'domain'] as SortKey[]).map(key => (
                      <button
                        key={key}
                        onClick={() => toggleSort(key)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors"
                        style={{
                          background: sortKey === key ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.04)',
                          color: sortKey === key ? '#818cf8' : '#94a3b8',
                        }}
                      >
                        {key}
                        {sortKey === key && (sortDir === 'asc' ? <SortAsc size={9} /> : <SortDesc size={9} />)}
                      </button>
                    ))}
                  </div>

                  {/* Clear all */}
                  {!confirmClear ? (
                    <button
                      onClick={() => setConfirmClear(true)}
                      className="ml-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                      style={{ color: '#94a3b8', border: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.03)' }}
                    >
                      <Trash2 size={10} /> Clear all
                    </button>
                  ) : (
                    <div className="ml-auto flex items-center gap-2">
                      <span className="text-xs" style={{ color: '#ef4444' }}>Delete all {audits.length} audits?</span>
                      <button
                        onClick={() => { clearAll(); setConfirmClear(false); }}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold"
                        style={{ background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)' }}
                      >
                        Yes, delete
                      </button>
                      <button
                        onClick={() => setConfirmClear(false)}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold"
                        style={{ background: 'rgba(255,255,255,0.04)', color: '#64748b', border: '1px solid rgba(255,255,255,0.06)' }}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>

                {/* Count */}
                <p className="text-xs mb-3" style={{ color: '#7c8fa3' }}>
                  {displayed.length} {displayed.length === 1 ? 'audit' : 'audits'}
                  {query && ` matching "${query}"`}
                </p>

                {/* Cards */}
                <motion.div
                  variants={stagger}
                  initial="hidden"
                  animate="visible"
                  className="flex flex-col gap-3"
                >
                  <AnimatePresence mode="popLayout">
                    {displayed.map((audit, i) => (
                      <AuditCard
                        key={audit.id}
                        audit={audit}
                        prevAudit={audits.find((a, idx) =>
                          a.report.domain === audit.report.domain && idx > audits.indexOf(audit)
                        )}
                        onRemove={() => removeAudit(audit.id)}
                        onPin={() => togglePin(audit.id)}
                        onRerun={() => handleRerun(audit)}
                      />
                    ))}
                  </AnimatePresence>
                  {displayed.length === 0 && (
                    <div className="text-center py-10">
                      <p className="text-xs" style={{ color: '#94a3b8' }}>No audits match your filter.</p>
                    </div>
                  )}
                </motion.div>
              </>
            )}
          </>
        )}

        {/* ── Score History tab ── */}
        {activeTab === 'trend' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            <ScoreHistoryChart audits={audits} />
          </motion.div>
        )}

        {/* ── Compare tab ── */}
        {activeTab === 'compare' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            <ComparePanel audits={audits} />
          </motion.div>
        )}

        {activeTab === 'schedules' && (
          <motion.div variants={stagger} initial="hidden" animate="visible" className="space-y-3">
            {schedulesLoading ? (
              <p className="text-sm" style={{ color: '#64748b' }}>Loading schedules…</p>
            ) : schedules.length === 0 ? (
              <div className="rounded-xl border p-8 text-center" style={{ borderColor: 'rgba(99,102,241,0.12)', background: 'rgba(255,255,255,0.02)' }}>
                <Clock size={24} style={{ color: '#475569', display: 'block', margin: '0 auto 12px' }} />
                <p className="text-sm font-medium mb-1" style={{ color: '#94a3b8' }}>No scheduled audits yet</p>
                <p className="text-xs" style={{ color: '#64748b' }}>
                  Open any audit report and click "Schedule" to get weekly score-change emails automatically.
                </p>
              </div>
            ) : (
              schedules.map(s => {
                const domain = (() => { try { return new URL(s.url).hostname.replace(/^www\./, ''); } catch { return s.url; } })();
                return (
                  <motion.div key={s.id} variants={fadeUp}
                    className="rounded-xl border p-4 flex items-center justify-between gap-4"
                    style={{
                      borderColor: s.active ? 'rgba(99,102,241,0.15)' : 'rgba(148,163,184,0.1)',
                      background: s.active ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.01)',
                      opacity: s.active ? 1 : 0.5,
                    }}>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: '#e2e8f0' }}>{domain}</p>
                      <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                        <span className="flex items-center gap-1 text-xs" style={{ color: '#7c8fa3' }}>
                          <RefreshCw size={9} /> {s.frequency === 'weekly' ? 'Weekly' : 'Monthly'}
                        </span>
                        {s.active && (
                          <span className="flex items-center gap-1 text-xs" style={{ color: '#7c8fa3' }}>
                            <Clock size={9} /> Next check {formatDate(s.nextRunAt)}
                          </span>
                        )}
                        {s.lastScore !== null && s.lastScore !== undefined && (
                          <span className="text-xs font-semibold" style={{ color: scoreColor(s.lastScore) }}>
                            Last score: {s.lastScore}
                          </span>
                        )}
                        {!s.active && (
                          <span className="text-xs font-medium" style={{ color: '#64748b' }}>Cancelled</span>
                        )}
                      </div>
                    </div>
                    {s.active && (
                      <button
                        onClick={() => handleCancelSchedule(s.id)}
                        disabled={cancellingId === s.id}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold flex-shrink-0 transition-all"
                        style={{ color: '#ef4444', border: '1px solid rgba(239,68,68,0.25)', background: 'rgba(239,68,68,0.05)' }}
                      >
                        <Trash2 size={11} /> {cancellingId === s.id ? 'Cancelling…' : 'Cancel'}
                      </button>
                    )}
                  </motion.div>
                );
              })
            )}
          </motion.div>
        )}

        {/* ── CTA if no audits ── */}
        {audits.length === 0 && (activeTab === 'compare' || activeTab === 'trend') && (
          <div className="mt-6 text-center">
            <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold" style={{ color: '#818cf8' }}>
              Run your first audit <ArrowRight size={13} />
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
