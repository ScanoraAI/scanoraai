import "@/styles/print-report.css";
import { useEffect, useLayoutEffect, useRef, useState, type ElementType } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useInView } from 'motion/react';
import { Helmet } from 'react-helmet-async';
import {
  ArrowLeft, ArrowRight, CheckCircle2, AlertCircle, AlertTriangle,
  Zap, Globe, Clock, Smartphone, TrendingUp,
  BarChart3, RefreshCw, ExternalLink, Activity,
  FileSearch, Timer, Info, Wifi, WifiOff,
  ChevronDown, ChevronUp, Lightbulb, Target, Gauge, ListChecks,
  LayoutDashboard, Bug, BookOpen, CheckCircle, Download, Share2, MessageSquare,
  Lock, Code2, Copy, Check, Shield, Mail
} from
  'lucide-react';
import { lazy, Suspense } from 'react';
import type { AuditReport, AuditSignal } from '@/lib/ai-engine';
import { StackHealthSection } from '@/components/audit/StackHealthSection';
import DifficultyBadge from '@/components/report/DifficultyBadge';
import { EvidenceLabel } from '@/components/EvidenceLabel';
import { useCart } from '@/contexts/use-cart';
import { CART_PRODUCTS } from '@/lib/evidence-labels';

// ─── Lazy-loaded heavy sub-components ────────────────────────────────────────
// These are code-split so they don't inflate the initial JS parse budget.
// Each gets a minimal inline skeleton fallback — no layout shift.
const UpgradeModal = lazy(() => import('@/components/UpgradeModal'));
const PrintableReport = lazy(() => import('@/components/PrintableReport'));
const ShareModal = lazy(() => import('@/components/ShareModal'));
const AuditChatSidebar = lazy(() => import('@/components/chat/AuditChatSidebar'));
const ScoreStabilityPanel = lazy(() => import('@/components/report/ScoreStabilityPanel'));
const FieldLabToggle = lazy(() => import('@/components/report/FieldLabToggle'));
const LcpElementCard = lazy(() => import('@/components/report/LcpElementCard'));
const ThirdPartyBreakdown = lazy(() => import('@/components/report/ThirdPartyBreakdown'));
const SiteFactsCard = lazy(() => import('@/components/report/SiteFactsCard'));
const WhatWeCannotCheck = lazy(() => import('@/components/report/WhatWeCannotCheck'));
const HistoryDeltaBanner = lazy(() => import('@/components/report/HistoryDeltaBanner'));
const ScoreSparkline = lazy(() => import('@/components/report/ScoreSparkline'));
const PageWeightDonut = lazy(() => import('@/components/report/PageWeightDonut'));
const LayoutIssuesPanel = lazy(() => import('@/components/report/LayoutIssuesPanel'));
const ThirdPartySourcesPanel = lazy(() => import('@/components/ThirdPartySourcesPanel'));
const WhatChangedBanner = lazy(() => import('@/components/report/WhatChangedBanner'));
const CompetitorBenchmarkPanel = lazy(() => import('@/components/report/CompetitorBenchmarkPanel'));
const CwvHistoryChart = lazy(() => import('@/components/report/CwvHistoryChart'));
const ScoreBadgePanel = lazy(() => import('@/components/report/ScoreBadgePanel'));
const LeadCaptureModal = lazy(() => import('@/components/LeadCaptureModal'));

/** Thin skeleton used as Suspense fallback for report sub-panels */
function PanelSkeleton() {
  return (
    <div
      className="rounded-2xl animate-pulse"
      style={{
        height: 80,
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(99,102,241,0.08)',
      }}
    />
  );
}

/** Suspense wrapper for report sub-panels */
function LazyPanel({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<PanelSkeleton />}>{children}</Suspense>;
}
import { useMobile } from '@/lib/use-mobile';
import { trackAuditComplete, trackAIChatOpen } from '@/lib/analytics';
import '@/styles/print-report.css';

// ─── Animated counter (RAF-based, runs once) ──────────────────────────────────
function useCountUp(target: number, inView: boolean, delay = 0, duration = 1.4) {
  const [count, setCount] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const hasRun = useRef(false);

  useEffect(() => {
    // Always start after a short delay — don't rely solely on IntersectionObserver
    const autoStart = setTimeout(() => {
      if (hasRun.current) return;
      hasRun.current = true;
      startRef.current = null;
      function tick(now: number) {
        if (startRef.current === null) startRef.current = now;
        const elapsed = now - startRef.current;
        const progress = Math.min(elapsed / (duration * 1000), 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setCount(Math.round(eased * target));
        if (progress < 1) rafRef.current = requestAnimationFrame(tick); else
          setCount(target);
      }
      rafRef.current = requestAnimationFrame(tick);
    }, delay + 400);
    return () => {
      clearTimeout(autoStart);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  // Also trigger immediately if inView fires
  useEffect(() => {
    if (!inView || hasRun.current) return;
    hasRun.current = true;
    startRef.current = null;
    const t = setTimeout(() => {
      function tick(now: number) {
        if (startRef.current === null) startRef.current = now;
        const elapsed = now - startRef.current;
        const progress = Math.min(elapsed / (duration * 1000), 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setCount(Math.round(eased * target));
        if (progress < 1) rafRef.current = requestAnimationFrame(tick); else
          setCount(target);
      }
      rafRef.current = requestAnimationFrame(tick);
    }, delay);
    return () => clearTimeout(t);
  }, [inView, target, delay, duration]);

  return count;
}

// ─── Score Gauge ──────────────────────────────────────────────────────────────
function ScoreGauge({ label, score, color, inView, delay = 0, size = 'sm'

}: { label: string; score: number; color: string; inView: boolean; delay?: number; size?: 'sm' | 'lg'; }) {
  const [started, setStarted] = useState(false);
  useEffect(() => {
    // Always start after mount — don't rely solely on IntersectionObserver
    const t = setTimeout(() => setStarted(true), delay + 300);
    return () => clearTimeout(t);
  }, [delay]);
  useEffect(() => {
    if (inView) setStarted(true);
  }, [inView]);
  const count = useCountUp(score, started);
  const isLg = size === 'lg';
  const dim = isLg ? 144 : 112;
  const r = isLg ? 62 : 48;
  const circumference = 2 * Math.PI * r;
  const progress = started ? score / 100 * circumference : 0;
  const cx = dim / 2;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: dim, height: dim }}>
        <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${dim} ${dim}`}>
          <circle cx={cx} cy={cx} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={isLg ? 10 : 8} />
          <circle
            cx={cx} cy={cx} r={r} fill="none"
            stroke={color} strokeWidth={isLg ? 10 : 8}
            strokeDasharray={circumference}
            strokeDashoffset={circumference - progress}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 1.4s cubic-bezier(0.4,0,0.2,1)', filter: `drop-shadow(0 0 8px ${color}80)` }} />

        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-bold ${isLg ? 'text-4xl' : 'text-xl'}`} style={{ fontFamily: 'monospace', color }}>{count}</span>
          <span className="text-xs" style={{ color: '#94a3b8' }}>/100</span>
        </div>
      </div>
      <span className="text-xs font-semibold" style={{ color: '#e2e8f0' }}>{label}</span>
    </div>);

}

// ─── Score Drivers Panel ──────────────────────────────────────────────────────
//
// Shows users *exactly* which signals took points off each category, so they
// can verify the math. Honesty principle: a score of 72 should be defensible
// — "where did the 28 missing points go?" gets a real answer, not "trust us".
//
// Math model (matches ai-engine.ts):
//   - Each category starts at 100.
//   - Each AuditSignal carries a scoreDeduction (the points it cost).
//   - Final category score = max(min, 100 - sum(scoreDeductions)) with caps.
//
// The reported score and the sum-of-deductions don't always match exactly —
// the engine applies floor/ceiling caps and probe-driven adjustments. We
// surface that gap honestly as a "engine adjustment" line rather than
// hiding it.
const SCORE_DRIVER_CATEGORIES: { key: 'seo' | 'performance' | 'ux' | 'design'; label: string; color: string }[] = [
  { key: 'seo', label: 'SEO', color: '#a763f1' },
  { key: 'performance', label: 'Performance', color: '#f59e0b' },
  { key: 'ux', label: 'UX', color: '#818cf8' },
  { key: 'design', label: 'Design', color: '#6366F1' },
];

function ScoreDriversPanel({ report }: { report: AuditReport }) {
  const [openKey, setOpenKey] = useState<string | null>(null);

  return (
    <div className="rounded-2xl border p-4 sm:p-5"
      style={{ borderColor: 'rgba(99,102,241,0.18)', background: 'rgba(13,15,26,0.6)' }}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="text-sm font-bold" style={{ color: '#e2e8f0' }}>
            Score breakdown — where the points went
          </h3>
          <p className="text-[11px] mt-0.5" style={{ color: '#64748b' }}>
            Each category starts at 100. Click a row to see the signals that took points off.
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        {SCORE_DRIVER_CATEGORIES.map(({ key, label, color }) => {
          const score = report.scores[key];
          const categorySignals = report.signals.filter(
            (s) => s.category.toLowerCase() === key.toLowerCase()
          );
          // Sort by biggest deduction first (most impactful).
          const drivers = [...categorySignals]
            .filter((s) => (s.scoreDeduction ?? 0) > 0)
            .sort((a, b) => (b.scoreDeduction ?? 0) - (a.scoreDeduction ?? 0));
          const totalDeducted = drivers.reduce((sum, s) => sum + (s.scoreDeduction ?? 0), 0);
          const lostPoints = Math.max(0, 100 - score);
          // The "engine adjustment" is the gap between the sum of signal
          // deductions and the actual score loss. It's caused by floor/ceiling
          // caps in ai-engine.ts. We label it honestly instead of hiding it.
          const adjustment = lostPoints - totalDeducted;
          const isOpen = openKey === key;
          const isUnverified = report.dataSources?.[key]?.verified === false;

          return (
            <div key={key} className="rounded-lg border overflow-hidden"
              style={{ borderColor: 'rgba(99,102,241,0.12)', background: 'rgba(99,102,241,0.02)' }}>
              <button
                type="button"
                onClick={() => setOpenKey(isOpen ? null : key)}
                aria-expanded={isOpen}
                aria-label={`${label} score details — ${score}/100`}
                className="w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-white/[0.02]">
                <div className="flex items-center gap-2 flex-shrink-0" style={{ minWidth: 96 }}>
                  <div className="w-2 h-2 rounded-full" style={{ background: color }} />
                  <span className="text-xs font-semibold" style={{ color: '#e2e8f0' }}>{label}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                    <div className="h-full rounded-full" style={{ width: `${score}%`, background: color, opacity: 0.85 }} />
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs font-mono font-bold" style={{ color: scoreColor(score) }}>
                    {score}
                  </span>
                  <span className="text-[10px]" style={{ color: '#64748b' }}>
                    {drivers.length} {drivers.length === 1 ? 'driver' : 'drivers'}
                  </span>
                  <ChevronDown size={12}
                    style={{
                      color: '#64748b',
                      transform: isOpen ? 'rotate(180deg)' : 'none',
                      transition: 'transform 150ms ease-out'
                    }} />
                </div>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    style={{ overflow: 'hidden' }}>
                    <div className="px-3 pb-3 pt-1 space-y-1.5 border-t"
                      style={{ borderColor: 'rgba(99,102,241,0.08)' }}>
                      {isUnverified && (
                        <div className="text-[11px] px-2.5 py-2 rounded-md"
                          style={{ background: 'rgba(245,158,11,0.06)', color: '#fbbf24' }}>
                          No measurements available for this category — showing
                          neutral default. The score isn&apos;t derived from
                          deductions below.
                        </div>
                      )}
                      {drivers.length === 0 && !isUnverified && (
                        <p className="text-[11px] py-2" style={{ color: '#64748b' }}>
                          No signals took points off this category. Score reflects
                          a clean pass on every check we ran.
                        </p>
                      )}
                      {drivers.map((sig) => (
                        <div key={sig.id} className="flex items-start gap-2 text-[11px] py-1.5">
                          <div className="flex-shrink-0 font-mono font-bold tabular-nums"
                            style={{
                              color: sig.severity === 'Critical' ? '#ef4444'
                                : sig.severity === 'Medium' ? '#f59e0b'
                                  : '#818cf8',
                              minWidth: 36,
                            }}>
                            −{sig.scoreDeduction}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium leading-snug" style={{ color: '#cbd5e1' }}>
                              {sig.title}
                            </p>
                            {sig.confidenceLabel === 'UNVERIFIED' && (
                              <span className="inline-block mt-0.5 text-[9px] px-1.5 py-0.5 rounded"
                                style={{ background: 'rgba(245,158,11,0.1)', color: '#fbbf24' }}>
                                UNVERIFIED
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                      {!isUnverified && adjustment !== 0 && (
                        <div className="flex items-start gap-2 text-[11px] py-1.5 border-t pt-2"
                          style={{ borderColor: 'rgba(99,102,241,0.08)' }}>
                          <div className="flex-shrink-0 font-mono tabular-nums"
                            style={{ color: '#64748b', minWidth: 36 }}>
                            {adjustment > 0 ? '−' : '+'}{Math.abs(adjustment)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="leading-snug" style={{ color: '#94a3b8' }}>
                              Engine adjustment (floor/ceiling caps from blended
                              probe + Lighthouse score)
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Severity helpers ─────────────────────────────────────────────────────────
type Severity = 'Critical' | 'High' | 'Warning' | 'Medium' | 'Low' | 'Pass';

function SeverityBadge({ level }: { level: Severity; }) {
  // Defensive: production data has occasionally produced severity strings
  // outside the typed union (legacy rows, partial migrations). Fall back to
  // 'Low' styling rather than crashing the entire results page when that
  // happens — a slightly-wrong color is much better than a white screen.
  const STYLES_BY_LEVEL = {
    Critical: { bg: 'rgba(239,68,68,0.12)', color: '#ef4444', border: 'rgba(239,68,68,0.25)' },
    High: { bg: 'rgba(249,115,22,0.12)', color: '#f97316', border: 'rgba(249,115,22,0.25)' },
    Warning: { bg: 'rgba(234,179,8,0.12)', color: '#eab308', border: 'rgba(234,179,8,0.25)' },
    Medium: { bg: 'rgba(245,158,11,0.12)', color: '#f59e0b', border: 'rgba(245,158,11,0.25)' },
    Low: { bg: 'rgba(99,102,241,0.12)', color: '#818cf8', border: 'rgba(99,102,241,0.25)' },
    Pass: { bg: 'rgba(16,185,129,0.12)', color: '#10b981', border: 'rgba(16,185,129,0.25)' }
  } as const;
  const ICONS_BY_LEVEL = { Critical: AlertCircle, High: AlertCircle, Warning: AlertTriangle, Medium: AlertTriangle, Low: Info, Pass: CheckCircle } as const;
  const styles = STYLES_BY_LEVEL[level] ?? STYLES_BY_LEVEL.Low;
  const Icon = ICONS_BY_LEVEL[level] ?? Info;
  const displayLabel = level && level in STYLES_BY_LEVEL ? level : 'Low';
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap"
      style={{ background: styles.bg, color: styles.color, borderColor: styles.border }}>
      <Icon size={10} />
      {displayLabel}
    </span>);

}

function scoreColor(score: number) {
  if (score >= 80) return '#10b981';
  if (score >= 60) return '#f59e0b';
  return '#ef4444';
}
function scoreLabel(score: number) {
  if (score >= 80) return 'Good';
  if (score >= 60) return 'Needs Work';
  return 'Poor';
}
function gradeColor(g: string) {
  if (g === 'A') return '#10b981';
  if (g === 'B') return '#6366F1';
  if (g === 'C') return '#f59e0b';
  if (g === 'D') return '#f97316';
  return '#ef4444';
}

const categoryIcons: Record<string, ElementType> = {
  seo: TrendingUp,
  design: Zap,
  ux: Smartphone,
  performance: Clock
};

const categoryLabels: Record<string, string> = {
  seo: 'SEO',
  design: 'Design',
  ux: 'UX',
  performance: 'Performance'
};

const effortColors = { Low: '#10b981', Medium: '#f59e0b', High: '#ef4444' };

// ─── Expandable Issue Card ────────────────────────────────────────────────────
function IssueCard({ signal, index, isMobile, fixed, onToggleFixed }: {
  signal: AuditReport['signals'][0];
  index: number;
  isMobile: boolean;
  fixed?: boolean;
  onToggleFixed?: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [fixCopied, setFixCopied] = useState(false);
  const isCritical = signal.severity === 'Critical';
  const isMedium = signal.severity === 'Medium';
  const Icon = categoryIcons[signal.category] ?? Info;

  const borderColor = isCritical ? 'rgba(239,68,68,0.2)' : isMedium ? 'rgba(245,158,11,0.15)' : 'rgba(99,102,241,0.12)';
  const bgColor = isCritical ? 'rgba(239,68,68,0.04)' : isMedium ? 'rgba(245,158,11,0.03)' : 'rgba(255,255,255,0.02)';
  const iconBg = isCritical ? 'rgba(239,68,68,0.12)' : isMedium ? 'rgba(245,158,11,0.1)' : 'rgba(99,102,241,0.08)';
  const iconColor = isCritical ? '#ef4444' : isMedium ? '#f59e0b' : '#818cf8';
  const detailBg = isCritical ? 'rgba(239,68,68,0.08)' : isMedium ? 'rgba(245,158,11,0.08)' : 'rgba(99,102,241,0.06)';
  const detailBorder = isCritical ? 'rgba(239,68,68,0.15)' : isMedium ? 'rgba(245,158,11,0.15)' : 'rgba(99,102,241,0.12)';

  // Derive "why it matters" and "fix suggestion" from signal data
  const whyItMatters = signal.impact;
  const fixSuggestion = deriveFix(signal.id, signal.title);
  const seoImpact = deriveSeoImpact(signal.category, signal.severity);

  const motionInitial = isMobile ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 };
  const motionAnimate = { opacity: 1, y: 0 };

  return (
    <motion.div
      initial={motionInitial}
      animate={motionAnimate}
      transition={{ duration: 0.35, delay: isMobile ? 0 : Math.min(index * 0.04, 0.3) }}
      className="rounded-xl border overflow-hidden relative"
      style={{ background: bgColor, borderColor, opacity: fixed ? 0.55 : 1 }}>

      {/* Mark-as-fixed toggle — top-right corner */}
      {onToggleFixed && (
        <button
          onClick={(e) => { e.stopPropagation(); onToggleFixed(signal.id); }}
          aria-label={fixed ? 'Mark as not fixed' : 'Mark as fixed'}
          aria-pressed={fixed === true}
          className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold transition-colors"
          style={{
            background: fixed ? 'rgba(16,185,129,0.15)' : 'rgba(255,255,255,0.04)',
            border: `1px solid ${fixed ? 'rgba(16,185,129,0.35)' : 'rgba(255,255,255,0.08)'}`,
            color: fixed ? '#10b981' : '#64748b',
          }}>
          {fixed ? <Check size={10} /> : <CheckCircle size={10} />}
          {fixed ? 'Fixed' : 'Mark fixed'}
        </button>
      )}
      {/* Card header — always visible */}
      <button
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
        aria-label={`${expanded ? 'Collapse' : 'Expand'} issue: ${signal.title}`}
        className="w-full text-left p-4 flex items-start gap-3 transition-colors duration-100"
        style={{ background: expanded ? 'rgba(255,255,255,0.015)' : 'transparent' }}
        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.02)'; }}
        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = expanded ? 'rgba(255,255,255,0.015)' : 'transparent'; }}
      >

        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
          style={{ background: iconBg }}>
          <Icon size={14} style={{ color: iconColor }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="text-sm font-semibold text-foreground">{signal.title}</span>
            <SeverityBadge level={signal.severity} />
            {/* Evidence label — answers "how was this produced?" */}
            {signal.evidenceLabel && (
              <EvidenceLabel label={signal.evidenceLabel} />
            )}
            <span className="text-xs px-1.5 py-0.5 rounded font-medium"
              style={{ background: 'rgba(255,255,255,0.05)', color: '#6b7280' }}>
              {categoryLabels[signal.category]}
            </span>
          </div>
          {/* Detail chip */}
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md"
            style={{ background: detailBg, border: `1px solid ${detailBorder}` }}>
            <span className="text-xs font-mono" style={{ color: iconColor }}>{signal.detail}</span>
          </div>
          {/* Confidence badge */}
          {signal.confidence === 'verified' &&
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold"
              title={signal.confidenceReason ?? 'Measured directly by Lighthouse / live HTTP probe'}
              style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}>
              🟢 VERIFIED
            </span>
          }
          {signal.confidence === 'estimated' &&
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold"
              title={signal.confidenceReason ?? 'Derived from structural analysis'}
              style={{ background: 'rgba(99,102,241,0.08)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.18)' }}>
              🟡 ESTIMATED
            </span>
          }
          {signal.confidence === 'partial' &&
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold"
              title={signal.confidenceReason ?? 'Requires human confirmation'}
              style={{ background: 'rgba(234,179,8,0.08)', color: '#eab308', border: '1px solid rgba(234,179,8,0.18)' }}>
              🔴 FLAGGED
            </span>
          }
          {signal.priorityScore != null &&
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs"
              title="Priority score: (Impact×3 + (10-Effort)×2) / 5"
              style={{ background: 'rgba(255,255,255,0.04)', color: '#475569', border: '1px solid rgba(255,255,255,0.07)' }}>
              P:{signal.priorityScore.toFixed(1)}
            </span>
          }
        </div>
        <div className="flex-shrink-0 mt-1 text-muted-foreground">
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </div>
      </button>

      {/* Expanded body */}
      <AnimatePresence>
        {expanded &&
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="overflow-hidden">

            <div className="px-4 pb-4 pt-0 border-t" style={{ borderColor }}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">

                {/* What the problem is */}
                <div className="rounded-lg p-3" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div className="flex items-center gap-1.5 mb-2">
                    <Bug size={11} style={{ color: '#818cf8' }} />
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#818cf8' }}>What's wrong</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{signal.description}</p>
                </div>

                {/* Why it matters */}
                <div className="rounded-lg p-3" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div className="flex items-center gap-1.5 mb-2">
                    <Target size={11} style={{ color: '#f59e0b' }} />
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#f59e0b' }}>Why it matters</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{whyItMatters}</p>
                  {seoImpact &&
                    <div className="mt-2 flex items-center gap-1.5">
                      <span className="text-xs font-mono font-bold" style={{ color: seoImpact.color }}>{seoImpact.label}</span>
                    </div>
                  }
                </div>

                {/* Fix suggestion */}
                <div className="rounded-lg p-3" style={{ background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.12)' }}>
                  <div className="flex items-center gap-1.5 mb-2">
                    <Lightbulb size={11} style={{ color: '#10b981' }} />
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#10b981' }}>How to fix</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{fixSuggestion}</p>
                  <div className="mt-2 flex items-center gap-2 flex-wrap">
                    {signal.effortScore != null && (
                      <DifficultyBadge
                        effortScore={signal.effortScore}
                        fixTime={signal.fixTime}
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Before/After code blocks */}
              {(signal.codeBefore || signal.codeAfter) &&
                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                  {signal.codeBefore &&
                    <div className="rounded-lg overflow-hidden" style={{ border: '1px solid rgba(239,68,68,0.2)' }}>
                      <div className="px-3 py-1.5 text-[10px] font-semibold" style={{ background: 'rgba(239,68,68,0.08)', color: '#ef4444' }}>
                        ✗ Before
                      </div>
                      <pre className="px-3 py-2 text-[10px] overflow-x-auto" style={{ background: 'rgba(0,0,0,0.3)', color: '#94a3b8' }}>
                        {signal.codeBefore}
                      </pre>
                    </div>
                  }
                  {signal.codeAfter &&
                    <div className="rounded-lg overflow-hidden relative" style={{ border: '1px solid rgba(34,197,94,0.2)' }}>
                      <div className="px-3 py-1.5 text-[10px] font-semibold flex items-center justify-between" style={{ background: 'rgba(34,197,94,0.08)', color: '#22c55e' }}>
                        <span>✓ After</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigator.clipboard.writeText(signal.codeAfter ?? '').catch(() => { });
                            setFixCopied(true);
                            setTimeout(() => setFixCopied(false), 1800);
                          }}
                          className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors"
                          style={{
                            background: fixCopied ? 'rgba(34,197,94,0.18)' : 'rgba(255,255,255,0.06)',
                            color: fixCopied ? '#22c55e' : '#94a3b8',
                            border: '1px solid rgba(255,255,255,0.08)',
                          }}
                          aria-label="Copy fix"
                        >
                          {fixCopied ? <Check size={9} /> : <Copy size={9} />}
                          {fixCopied ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                      <pre className="px-3 py-2 text-[10px] overflow-x-auto" style={{ background: 'rgba(0,0,0,0.3)', color: '#94a3b8' }}>
                        {signal.codeAfter}
                      </pre>
                    </div>
                  }
                </div>
              }

              {/* Source citation */}
              {signal.sourceUrl &&
                <div className="mt-2 flex items-center gap-1.5">
                  <BookOpen size={10} style={{ color: '#475569' }} />
                  <a href={signal.sourceUrl} target="_blank" rel="noopener noreferrer"
                    className="text-[10px] hover:underline" style={{ color: '#475569' }}>
                    Source: {signal.sourceLabel ?? signal.sourceUrl}
                  </a>
                </div>
              }

              {/*
                Verified-fix block — rendered when fix-library.ts has a
                curated fix for this signal id. Distinct from the AI
                snippet block below: this carries a "Verified fix" badge
                because the code is human-curated, not generated. Two
                competing fix mechanisms used to coexist (codeBefore /
                codeAfter literals, and verifiedFix from the library) —
                the former was never populated, so verifiedFix is the
                only path that actually delivers fix snippets to the UI.
              */}
              {(() => {
                const vf = (signal as AuditSignal & { verifiedFix?: { headline: string; steps: string[]; code: string; location?: string; badgeLabel?: string } }).verifiedFix;
                if (!vf) return null;
                return (
                  <div className="mt-3 rounded-lg overflow-hidden" style={{ border: '1px solid rgba(34,197,94,0.25)' }}>
                    <div className="px-3 py-1.5 flex items-center justify-between" style={{ background: 'rgba(34,197,94,0.08)' }}>
                      <div className="flex items-center gap-1.5">
                        <Check size={10} style={{ color: '#22c55e' }} />
                        <span className="text-[10px] font-semibold" style={{ color: '#22c55e' }}>
                          {vf.headline}
                        </span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.25)' }}>
                          {vf.badgeLabel ?? 'Verified fix'}
                        </span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigator.clipboard.writeText(vf.code ?? '').catch(() => { });
                          setFixCopied(true);
                          setTimeout(() => setFixCopied(false), 1800);
                        }}
                        className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors"
                        style={{
                          background: fixCopied ? 'rgba(34,197,94,0.18)' : 'rgba(255,255,255,0.06)',
                          color: fixCopied ? '#22c55e' : '#94a3b8',
                          border: '1px solid rgba(255,255,255,0.08)',
                        }}
                        aria-label="Copy verified fix"
                      >
                        {fixCopied ? <Check size={9} /> : <Copy size={9} />}
                        {fixCopied ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    {vf.steps && vf.steps.length > 0 && (
                      <ol className="px-3 py-2 text-[10px] space-y-1 list-decimal list-inside" style={{ background: 'rgba(0,0,0,0.2)', color: '#cbd5e1' }}>
                        {vf.steps.map((step: string, i: number) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    )}
                    {vf.code && (
                      <pre className="px-3 py-2 text-[10px] overflow-x-auto" style={{ background: 'rgba(0,0,0,0.3)', color: '#94a3b8' }}>
                        {vf.code}
                      </pre>
                    )}
                    {vf.location && (
                      <div className="px-3 py-1.5 text-[10px]" style={{ background: 'rgba(0,0,0,0.2)', color: '#64748b', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                        Add to: <code style={{ color: '#94a3b8' }}>{vf.location}</code>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* AI-suggested code snippet (for signals without a verified fix library entry) */}
              {!((signal as AuditSignal & { verifiedFix?: unknown }).verifiedFix) &&
                (signal as AuditSignal & { aiExplanationStructured?: { codeSnippet?: string; codeLanguage?: string } }).aiExplanationStructured?.codeSnippet && (() => {
                  const snippet = (signal as AuditSignal & { aiExplanationStructured?: { codeSnippet?: string; codeLanguage?: string } }).aiExplanationStructured!;
                  return (
                    <div className="mt-3 rounded-lg overflow-hidden" style={{ border: '1px solid rgba(99,102,241,0.2)' }}>
                      <div className="px-3 py-1.5 flex items-center justify-between" style={{ background: 'rgba(99,102,241,0.08)' }}>
                        <div className="flex items-center gap-1.5">
                          <Code2 size={10} style={{ color: '#818cf8' }} />
                          <span className="text-[10px] font-semibold" style={{ color: '#818cf8' }}>
                            AI-suggested snippet
                          </span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b', border: '1px solid rgba(245,158,11,0.2)' }}>
                            unverified
                          </span>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigator.clipboard.writeText(snippet.codeSnippet ?? '').catch(() => { });
                            setFixCopied(true);
                            setTimeout(() => setFixCopied(false), 1800);
                          }}
                          className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors"
                          style={{
                            background: fixCopied ? 'rgba(99,102,241,0.18)' : 'rgba(255,255,255,0.06)',
                            color: fixCopied ? '#818cf8' : '#94a3b8',
                            border: '1px solid rgba(255,255,255,0.08)',
                          }}
                          aria-label="Copy AI snippet"
                        >
                          {fixCopied ? <Check size={9} /> : <Copy size={9} />}
                          {fixCopied ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                      <pre className="px-3 py-2 text-[10px] overflow-x-auto" style={{ background: 'rgba(0,0,0,0.3)', color: '#94a3b8' }}>
                        {snippet.codeSnippet}
                      </pre>
                    </div>
                  );
                })()}
            </div>
          </motion.div>
        }
      </AnimatePresence>
    </motion.div>);

}

// ─── Fix suggestion lookup ────────────────────────────────────────────────────
function deriveFix(id: string, title: string): string {
  const fixes: Record<string, string> = {
    // SEO
    'missing-meta-desc': 'Write a unique 150–160 character meta description for each page. Include your primary keyword and a clear call-to-action. Use the <meta name="description"> tag in your HTML head.',
    'thin-meta-desc': 'Expand your meta description to 120–160 characters. Include your primary keyword, a value proposition, and a call-to-action to improve click-through rate from search results.',
    'missing-og-tags': 'Add og:title, og:description, og:image, and og:url tags to every page. Use a 1200×630px image for og:image. This controls how your pages appear when shared on social media.',
    'no-schema': 'Add JSON-LD structured data to your pages. For businesses, start with Organization and LocalBusiness schema. For articles, use Article schema. Validate with Google\'s Rich Results Test.',
    'no-canonical': 'Add <link rel="canonical" href="https://yourdomain.com/page"> to every page to prevent duplicate content penalties and consolidate link equity.',
    'missing-alt-text': 'Add descriptive alt attributes to all meaningful images. Use empty alt="" for decorative images. Alt text should describe what\'s in the image, not just its filename.',
    'no-sitemap': 'Create an XML sitemap listing all your important pages and submit it to Google Search Console. Most CMS platforms can generate this automatically.',
    'sitemap-sparse': 'Expand your sitemap to include all indexable pages — product pages, blog posts, category pages, and landing pages. A complete sitemap ensures full crawl coverage.',
    'title-too-long': 'Shorten your page title to under 60 characters. Keep the primary keyword near the start and your brand name at the end. Truncated titles lose context in search results.',
    'title-too-short': 'Write a descriptive 50–60 character title tag. Include your primary keyword near the beginning and your brand name at the end. The title is the highest-weight on-page SEO factor.',
    'missing-title': 'Add a <title> tag to every page. It should be 50–60 characters, include your primary keyword, and end with your brand name. This is the single most important on-page SEO element.',
    'missing-h1': 'Add exactly one H1 tag per page containing your primary keyword. The H1 should clearly describe the page content and appear near the top of the page.',
    'multiple-h1': 'Reduce to exactly one H1 per page. Demote secondary headings to H2 or H3. A single H1 gives search engines a clear, unambiguous signal about the page\'s primary topic.',
    'no-https': 'Install an SSL certificate and redirect all HTTP traffic to HTTPS. Most hosting providers offer free SSL via Let\'s Encrypt. Update all internal links to use https://.',
    'robots-noindex': 'Remove the noindex directive from your robots meta tag. Check for <meta name="robots" content="noindex"> in your HTML head and delete or change it to "index, follow".',
    'robots-disallow-all': 'Edit your robots.txt file and change "Disallow: /" to "Disallow:" (empty) under User-agent: *. This allows all crawlers to access your site. Test with Google Search Console.',
    'robots-disallow-crawlers': 'Remove the Disallow directives for Googlebot, Bingbot, and other major crawlers from your robots.txt. These blocks prevent your pages from appearing in search results.',
    'no-robots-txt': 'Create a robots.txt file at your domain root (e.g. https://yourdomain.com/robots.txt). Include a Sitemap: directive pointing to your XML sitemap to help crawlers discover all pages.',
    'thin-content': 'Add substantial, relevant content to the page — aim for at least 500–800 words. Cover the topic thoroughly, answer common questions, and include your target keywords naturally.',
    'low-content': 'Expand the page content to at least 800–1,200 words. Add supporting sections, FAQs, or case studies. More substantive content ranks better for competitive keywords.',
    'no-images': 'Add at least one high-quality, relevant image to the page. Images increase engagement by up to 94% and provide additional ranking opportunities through image search.',
    'low-internal-links': 'Add internal links from this page to related content on your site. Link to your most important pages using descriptive anchor text. Aim for at least 5–10 internal links per page.',
    'hreflang': 'Add hreflang attributes to indicate language and regional targeting. Use <link rel="alternate" hreflang="en-US" href="..."> in the head of each language variant.',
    'no-structured-reviews': 'Add AggregateRating or Review schema markup. This enables star ratings in search results, which can increase click-through rate by 15–30% for product and service pages.',
    // Performance
    'slow-lcp': 'Optimize server response time (TTFB) by enabling server-side caching, upgrading hosting, or using a CDN. Also compress images to WebP and preload critical resources.',
    'no-image-compression': 'Convert images to WebP format and apply lossless compression. Use tools like Squoosh or ImageOptim. Implement responsive images with srcset to serve appropriately sized images.',
    'render-blocking-resources': 'Move non-critical JavaScript to the bottom of the body or add defer/async attributes. Inline critical CSS and defer non-critical stylesheets using media="print" onload tricks.',
    'no-caching': 'Configure Cache-Control headers on your server. Set max-age=31536000 for static assets (CSS, JS, images) and use versioned filenames for cache-busting on updates.',
    'large-dom': 'Reduce DOM size by removing unused elements, implementing virtual scrolling for long lists, and breaking large components into lazy-loaded sections.',
    'no-gzip': 'Enable Gzip or Brotli compression on your web server. In Apache, add "AddOutputFilterByType DEFLATE text/html text/css application/javascript" to .htaccess.',
    'excessive-images': 'Implement lazy loading with loading="lazy" on below-fold images. Consider pagination or infinite scroll for image-heavy pages. Use a CDN for image delivery.',
    'no-preconnect': 'Add <link rel="preconnect" href="https://fonts.googleapis.com"> (and other third-party origins) to your HTML head. This eliminates connection setup latency for critical resources.',
    'no-lazy-loading': 'Add loading="lazy" to all images below the fold. This defers loading until the user scrolls near them, reducing initial page weight by 30–50%.',
    'no-font-display': 'Add font-display: swap to your @font-face declarations or append &display=swap to Google Fonts URLs. This shows fallback text immediately while the custom font loads.',
    'no-webp': 'Convert images to WebP format. WebP provides 25–35% smaller file sizes than JPEG at equivalent quality. Use <picture> with srcset for browser compatibility fallbacks.',
    'redirect-chain': 'Update links and canonical URLs to point directly to the final destination. Each redirect adds 100–300ms of latency and dilutes PageRank passed through the chain.',
    // UX
    'small-touch-targets': 'Increase the size of buttons, links, and interactive elements to at least 44×44px. Add padding rather than increasing font size. Test on real mobile devices.',
    'no-404-page': 'Create a custom 404 page that matches your site design. Include navigation links, a search box, and a clear message. This retains users who hit broken links.',
    'no-cta-above-fold': 'Move your primary call-to-action button above the fold (visible without scrolling). Use high contrast colors and action-oriented text like "Get Started" or "Try Free".',
    'no-breadcrumbs': 'Add breadcrumb navigation to inner pages. Use an ordered list with schema.org BreadcrumbList markup. This helps users understand their location and improves SEO.',
    'no-search': 'Add a site search feature. Even a simple Google Custom Search integration significantly improves navigation for content-heavy sites and increases conversion rates.',
    'no-viewport-meta': 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> to your HTML head. This single tag is required for any mobile-responsive layout to work correctly.',
    'no-security-headers': 'Add X-Frame-Options: SAMEORIGIN and Content-Security-Policy headers to your server configuration. These protect users from clickjacking and cross-site scripting attacks.',
    'no-hsts': 'Add Strict-Transport-Security: max-age=31536000; includeSubDomains to your server response headers. This forces browsers to use HTTPS for all future visits.',
    'no-skip-nav': 'Add a visually hidden "Skip to main content" link as the first element in your body. Make it visible on focus for keyboard users: <a href="#main" class="sr-only focus:not-sr-only">.',
    'no-aria-labels': 'Add aria-label attributes to icon buttons, image links, and form inputs without visible labels. Use aria-labelledby to associate labels with complex interactive components.',
    // Design
    'low-contrast': 'Increase text contrast to at least 4.5:1 against its background (WCAG AA). Use a contrast checker tool like WebAIM Contrast Checker and update your color palette.',
    'no-favicon': 'Create a favicon.ico and add <link rel="icon" href="/favicon.ico"> to your HTML head. Also add apple-touch-icon for iOS home screen bookmarks.',
    'inconsistent-fonts': 'Establish a typography system with 2 font families maximum — one for headings, one for body text. Define a consistent type scale and apply it via CSS variables.',
    'no-mobile-layout': 'Implement responsive CSS using media queries or a CSS framework. Test at 320px, 375px, 768px, and 1024px breakpoints. Use flexbox or grid for fluid layouts.',
    'missing-cta-design': 'Make your primary CTA button visually distinct: use your brand\'s primary color, ensure 4.5:1 contrast ratio, add padding of at least 12px vertical and 24px horizontal.'
  };
  return fixes[id] ?? `Review and fix "${title}" by following web best practices. Consider using Google Lighthouse or PageSpeed Insights for detailed guidance specific to your site.`;
}

// ─── SEO/Performance impact label ────────────────────────────────────────────
function deriveSeoImpact(category: string, severity: string): { label: string; color: string; } | null {
  if (category === 'seo' && severity === 'Critical') return { label: '↑ High SEO impact', color: '#ef4444' };
  if (category === 'seo' && severity === 'Medium') return { label: '↑ Medium SEO impact', color: '#f59e0b' };
  if (category === 'performance' && severity === 'Critical') return { label: '↑ High performance impact', color: '#ef4444' };
  if (category === 'performance' && severity === 'Medium') return { label: '↑ Medium performance impact', color: '#f59e0b' };
  if (category === 'ux') return { label: '↑ Affects user experience', color: '#818cf8' };
  return null;
}

// ─── Site Preview Mockup ──────────────────────────────────────────────────────
function SitePreviewMockup({ url, score, reachable, pageTitle

}: { url: string; score: number; reachable: boolean; pageTitle: string | null; }) {
  const displayUrl = url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const color = scoreColor(score);

  return (
    <div className="rounded-2xl border overflow-hidden"
      style={{ borderColor: 'rgba(99,102,241,0.2)', background: 'rgba(255,255,255,0.015)' }}>
      {/* Browser chrome */}
      <div className="flex items-center gap-2 px-4 py-2.5 border-b"
        style={{ borderColor: 'rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.03)' }}>
        <div className="flex gap-1.5">
          {['#ef4444', '#f59e0b', '#10b981'].map((c) =>
            <div key={c} className="w-2.5 h-2.5 rounded-full" style={{ background: c, opacity: 0.6 }} />
          )}
        </div>
        <div className="flex-1 mx-2 px-3 py-1 rounded-md flex items-center gap-2"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
          {reachable ?
            <Wifi size={10} style={{ color: '#10b981', flexShrink: 0 }} /> :

            <WifiOff size={10} style={{ color: '#ef4444', flexShrink: 0 }} />
          }
          <span className="text-xs font-mono text-muted-foreground truncate">{displayUrl}</span>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <div className="w-1.5 h-1.5 rounded-full" style={{ background: reachable ? '#10b981' : '#ef4444' }} />
          <span className="text-xs" style={{ color: reachable ? '#10b981' : '#ef4444' }}>
            {reachable ? 'Live' : 'Offline'}
          </span>
        </div>
      </div>

      {/* Page content mockup */}
      <div className="relative p-5" style={{ background: 'linear-gradient(180deg, rgba(13,15,26,0.8) 0%, rgba(8,10,20,0.9) 100%)' }}>
        {/* Score overlay badge */}
        <div className="absolute top-4 right-4 flex flex-col items-center px-3 py-2 rounded-xl border"
          style={{ background: 'rgba(13,15,26,0.95)', borderColor: `${color}40`, backdropFilter: 'blur(8px)' }}>
          <span className="text-2xl font-bold font-mono" style={{ color }}>{score}</span>
          <span className="text-xs text-muted-foreground">/100</span>
          <span className="text-xs font-semibold mt-0.5" style={{ color }}>{scoreLabel(score)}</span>
        </div>

        {/* Simulated page layout */}
        <div className="pr-20">
          {/* Nav bar */}
          <div className="flex items-center justify-between mb-4 pb-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
            <div className="w-20 h-3 rounded-full" style={{ background: 'rgba(255,255,255,0.2)' }} />
            <div className="flex gap-2">
              {[1, 2, 3, 4].map((i) => <div key={i} className="w-10 h-2 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }} />)}
            </div>
            <div className="w-16 h-5 rounded-lg" style={{ background: 'rgba(99,102,241,0.4)' }} />
          </div>

          {/* Hero */}
          <div className="rounded-xl p-5 mb-3"
            style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.12), rgba(167,99,241,0.06))', border: '1px solid rgba(99,102,241,0.15)' }}>
            {pageTitle ?
              <p className="text-xs font-semibold text-foreground mb-2 truncate">{pageTitle}</p> :

              <div className="w-3/4 h-3 rounded-full mb-2" style={{ background: 'rgba(255,255,255,0.25)' }} />
            }
            <div className="w-full h-2 rounded-full mb-1.5" style={{ background: 'rgba(255,255,255,0.1)' }} />
            <div className="w-2/3 h-2 rounded-full mb-3" style={{ background: 'rgba(255,255,255,0.07)' }} />
            <div className="flex gap-2">
              <div className="w-20 h-6 rounded-lg" style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)' }} />
              <div className="w-16 h-6 rounded-lg" style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)' }} />
            </div>
          </div>

          {/* Content grid */}
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) =>
              <div key={i} className="rounded-lg p-3" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div className="w-6 h-6 rounded-md mb-2" style={{ background: 'rgba(99,102,241,0.25)' }} />
                <div className="w-full h-1.5 rounded-full mb-1" style={{ background: 'rgba(255,255,255,0.12)' }} />
                <div className="w-3/4 h-1 rounded-full" style={{ background: 'rgba(255,255,255,0.07)' }} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>);

}

// ─── Web Vitals Table ─────────────────────────────────────────────────────────
function VitalsTable({ metrics, lighthouseAvailable, desktopChallenge }: { metrics: AuditReport['metrics']; lighthouseAvailable?: boolean; desktopChallenge?: boolean; }) {
  // Honesty rule: if Lighthouse is unavailable, the LCP/FCP/TBT/CLS numbers
  // are heuristic placeholders, not measurements. Showing them as if they
  // were measured ("LCP: 4.2s") is the kind of thing that makes audit tools
  // lose credibility. So we show the structural metrics we did verify
  // (mobile/a11y derived from real signals) and a "not measured" panel
  // for the Core Web Vitals.
  const showVitals = lighthouseAvailable !== false;
  const vitals = showVitals ? [
    {
      name: 'Largest Contentful Paint',
      abbr: 'LCP',
      value: `${metrics.lcpSeconds}s`,
      raw: parseFloat(metrics.lcpSeconds),
      good: 2.5,
      poor: 4.0,
      unit: 's',
      desc: 'Time until the largest visible content element is rendered. Measures perceived load speed.'
    },
    {
      name: 'First Contentful Paint',
      abbr: 'FCP',
      value: `${metrics.fcpSeconds}s`,
      raw: parseFloat(metrics.fcpSeconds),
      good: 1.8,
      poor: 3.0,
      unit: 's',
      desc: 'Time until the first text or image is painted. Affects how quickly users see content.'
    },
    {
      name: 'Total Blocking Time',
      abbr: 'TBT',
      value: `${metrics.tbtMs}ms`,
      raw: metrics.tbtMs,
      good: 200,
      poor: 600,
      unit: 'ms',
      desc: 'Total time the main thread was blocked, preventing user interaction. Affects responsiveness.'
    },
    {
      name: 'Cumulative Layout Shift',
      abbr: 'CLS',
      value: metrics.clsScore,
      raw: parseFloat(metrics.clsScore),
      good: 0.1,
      poor: 0.25,
      unit: '',
      desc: 'Measures unexpected layout shifts during page load. High values cause frustrating visual instability.'
    },
    ...(metrics.mobileScore !== null ? [{
      name: 'Mobile Score',
      abbr: 'Mobile',
      value: `${metrics.mobileScore}/100`,
      raw: metrics.mobileScore,
      good: 80,
      poor: 50,
      unit: '',
      desc: 'Overall mobile usability score. Affects rankings in mobile search results.',
      higherIsBetter: true
    }] : []),
    {
      name: 'Accessibility Score',
      abbr: 'A11y',
      value: `${metrics.accessibilityScore}/100`,
      raw: metrics.accessibilityScore,
      good: 80,
      poor: 50,
      unit: '',
      desc: 'How accessible your site is to users with disabilities. Required for legal compliance in many regions.',
      higherIsBetter: true
    },
    ...(metrics.pageSize != null ? [{
      name: 'Page Size',
      abbr: 'Size',
      value: metrics.pageSize,
      raw: parseFloat(metrics.pageSize),
      good: 1.5,
      poor: 3.0,
      unit: 'MB',
      desc: 'Total page weight. Larger pages take longer to load, especially on mobile connections.'
    }] : []),
    ...(metrics.requestCount != null ? [{
      name: 'HTTP Requests',
      abbr: 'Requests',
      value: String(metrics.requestCount),
      raw: metrics.requestCount,
      good: 50,
      poor: 100,
      unit: '',
      desc: 'Number of network requests made to load the page. More requests = more round trips = slower load.'
    }] : [])] : [];


  function getStatus(v: typeof vitals[0]) {
    const { raw, good, poor, higherIsBetter } = v;
    if (higherIsBetter) {
      if (raw >= good) return 'good';
      if (raw >= poor) return 'needs-work';
      return 'poor';
    }
    if (raw <= good) return 'good';
    if (raw <= poor) return 'needs-work';
    return 'poor';
  }

  const statusConfig = {
    good: { color: '#10b981', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.2)', label: 'Good' },
    'needs-work': { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.2)', label: 'Needs Work' },
    poor: { color: '#ef4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.2)', label: 'Poor' }
  };

  return (
    <div className="rounded-2xl border overflow-hidden"
      style={{ borderColor: 'rgba(99,102,241,0.15)', background: 'rgba(255,255,255,0.01)' }}>
      <div className="px-5 py-3 border-b flex items-center gap-2"
        style={{ borderColor: 'rgba(99,102,241,0.1)', background: 'rgba(99,102,241,0.04)' }}>
        <Gauge size={14} style={{ color: '#6366F1' }} />
        <span className="text-sm font-bold text-foreground">Web Vitals &amp; Performance Metrics</span>
        <span className="ml-auto text-xs text-muted-foreground">Core Web Vitals thresholds from Google</span>
      </div>
      {!showVitals ? (
        <div className="px-5 py-6 text-sm text-muted-foreground leading-relaxed">
          <p className="mb-2"><strong className="text-foreground">Desktop Lighthouse metrics not available for this scan.</strong></p>
          <p className="mb-2">
            Core Web Vitals (LCP, FCP, TBT, CLS) come from Google PageSpeed Insights. PSI was unreachable or timed out for this URL — common causes include private/staging sites, sites blocking Google's crawler, or PSI rate limits.
          </p>
          <p>The structural signals below (SEO, accessibility, security headers, etc.) were evaluated directly and remain valid. {desktopChallenge ? 'Desktop Lighthouse encountered a verification interstitial. Check legitimate access settings before another audit; we do not bypass verification.' : <>Re-run the scan to retry Lighthouse, or run <a href="https://pagespeed.web.dev/" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#818cf8' }}>PageSpeed Insights</a> directly for the verified numbers.</>}</p>
        </div>
      ) : (
        <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
          {vitals.map((v) => {
            const status = getStatus(v);
            const cfg = statusConfig[status];
            return (
              <div key={v.abbr} className="px-5 py-3.5 flex items-center gap-4 hover:bg-white/[0.015] transition-colors">
                <div className="w-12 flex-shrink-0">
                  <span className="text-xs font-mono font-bold" style={{ color: '#818cf8' }}>{v.abbr}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground mb-0.5">{v.name}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{v.desc}</p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="text-sm font-bold font-mono text-foreground">{v.value}</span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full border"
                    style={{ background: cfg.bg, color: cfg.color, borderColor: cfg.border }}>
                    {cfg.label}
                  </span>
                </div>
              </div>);

          })}
        </div>
      )}
    </div>);

}

// ─── Security Grade Card ──────────────────────────────────────────────────────
function SecurityGradeCard({ grade }: { grade: NonNullable<AuditReport['securityGrade']> }) {
  const colors: Record<string, string> = { A: '#10b981', B: '#10b981', C: '#f59e0b', D: '#ef4444', F: '#ef4444' };
  const color = colors[grade.grade] ?? '#94a3b8';
  return (
    <div className="rounded-2xl border p-5"
      style={{ borderColor: 'rgba(99,102,241,0.15)', background: 'rgba(255,255,255,0.01)' }}>
      <div className="flex items-center gap-5 mb-5">
        <div className="flex items-center justify-center w-20 h-20 rounded-2xl flex-shrink-0"
          style={{ background: `${color}10`, border: `2px solid ${color}40`, boxShadow: `0 0 24px ${color}20` }}>
          <span className="text-4xl font-black font-mono" style={{ color }}>{grade.grade}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2 mb-1">
            <span className="text-2xl font-bold font-mono text-foreground">{grade.score}</span>
            <span className="text-sm text-muted-foreground">/ 100</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Computed from {grade.detected.length + grade.missing.length} protective HTTP response headers.
            {grade.missing.length > 0 ? ` Missing ${grade.missing.length} — see below.` : ' All headers present.'}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-lg p-3"
          style={{ background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.15)' }}>
          <div className="flex items-center gap-1.5 mb-2">
            <CheckCircle2 size={11} style={{ color: '#10b981' }} />
            <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#10b981' }}>
              Detected ({grade.detected.length})
            </span>
          </div>
          {grade.detected.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">None detected.</p>
          ) : (
            <ul className="space-y-1">
              {grade.detected.map(h => (
                <li key={h} className="text-[11px] font-mono" style={{ color: '#a7f3d0' }}>{h}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-lg p-3"
          style={{ background: 'rgba(239,68,68,0.04)', border: '1px solid rgba(239,68,68,0.15)' }}>
          <div className="flex items-center gap-1.5 mb-2">
            <AlertCircle size={11} style={{ color: '#ef4444' }} />
            <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#ef4444' }}>
              Missing ({grade.missing.length})
            </span>
          </div>
          {grade.missing.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">None missing — perfect.</p>
          ) : (
            <ul className="space-y-1">
              {grade.missing.map(h => (
                <li key={h} className="text-[11px] font-mono" style={{ color: '#fca5a5' }}>{h}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Category Score Card ──────────────────────────────────────────────────────
function CategoryCard({ category, score, grade, driver, inView, delay

}: { category: string; score: number; grade: string; driver: string; inView: boolean; delay: number; }) {
  const Icon = categoryIcons[category] ?? Info;
  const color = scoreColor(score);
  const gColor = gradeColor(grade);
  // Industry average benchmarks
  const industryAvg: Record<string, number> = { seo: 62, performance: 58, ux: 65, design: 60 };
  const avg = industryAvg[category] ?? 60;
  const delta = score - avg;

  return (
    <div className="rounded-xl border p-4 shine"
      style={{ background: 'rgba(255,255,255,0.02)', borderColor: 'rgba(99,102,241,0.12)' }}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: 'rgba(99,102,241,0.1)' }}>
            <Icon size={13} style={{ color: '#818cf8' }} />
          </div>
          <span className="text-sm font-semibold" style={{ color: '#e2e8f0' }}>{categoryLabels[category]}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-1.5 py-0.5 rounded-full"
            style={{
              background: delta >= 0 ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
              color: delta >= 0 ? '#10b981' : '#ef4444'
            }}>
            {delta >= 0 ? '+' : ''}{delta} vs avg
          </span>
          <span className="text-lg font-bold font-mono" style={{ color }}>{score}</span>
          <span className="text-sm font-bold w-6 h-6 rounded flex items-center justify-center text-xs"
            style={{ background: `${gColor}20`, color: gColor }}>{grade}</span>
        </div>
      </div>
      {/* Score bar with industry avg marker */}
      <div className="relative h-1.5 rounded-full mb-3" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <motion.div
          className="h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 1.2, delay, ease: 'easeOut' as const }}
          style={{ background: `linear-gradient(90deg, ${color}80, ${color})` }} />

        {/* Industry avg tick */}
        <div className="absolute top-1/2 -translate-y-1/2 w-0.5 h-3 rounded-full"
          style={{ left: `${avg}%`, background: 'rgba(255,255,255,0.3)' }} />
      </div>
      <p className="text-xs leading-relaxed" style={{ color: '#94a3b8' }}>{driver}</p>
    </div>);

}

// ─── Quick Wins Panel ─────────────────────────────────────────────────────────
function QuickWinsPanel({ signals, onViewAll }: { signals: AuditReport['signals']; onViewAll: () => void; }) {
  // Quick wins = low-effort signals (≤ 1 hour) that are Critical or Medium
  const wins = signals.
    filter((s) => s.severity !== 'Pass' && /~?(5|10|15|20|25|30|45)\s*min|~?1\s*hour/i.test(s.fixTime ?? '')).
    sort((a, b) => {
      const order: Record<import('@/lib/ai-engine').Severity, number> = { Critical: 0, High: 1, Warning: 2, Medium: 3, Low: 4, Pass: 5 };
      return order[a.severity] - order[b.severity];
    }).
    slice(0, 3);

  if (wins.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 }}
      className="rounded-2xl border p-5"
      style={{ background: 'rgba(16,185,129,0.03)', borderColor: 'rgba(16,185,129,0.18)' }}>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ background: 'rgba(16,185,129,0.12)' }}>
            <Zap size={13} style={{ color: '#10b981' }} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-foreground">Top Quick Wins</h2>
            <p className="text-xs" style={{ color: '#94a3b8' }}>Highest impact, lowest effort — fix these first</p>
          </div>
        </div>
        <button onClick={onViewAll} aria-label="View all quick wins" className="text-xs font-semibold flex items-center gap-1"
          style={{ color: '#818cf8' }}>
          View all <ArrowRight size={11} />
        </button>
      </div>
      <div className="space-y-2">
        {wins.map((sig, i) => {
          const isCritical = sig.severity === 'Critical';
          return (
            <div key={sig.id}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
              style={{
                background: isCritical ? 'rgba(239,68,68,0.05)' : 'rgba(245,158,11,0.04)',
                border: `1px solid ${isCritical ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.12)'}`
              }}>
              <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0"
                style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}>{i + 1}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-xs font-semibold text-foreground truncate">{sig.title}</p>
                  {sig.effortScore != null && (
                    <DifficultyBadge
                      effortScore={sig.effortScore}
                      fixTime={sig.fixTime}
                    />
                  )}
                </div>
                <p className="text-xs" style={{ color: '#94a3b8' }}>{sig.detail}</p>
                {/* Engine 7.0: AI explanation — stack-specific, grounded in real data */}
                {(sig as AuditSignal & { aiExplanation?: string; aiExplanationModel?: string }).aiExplanation && (
                  <div className="mt-1.5 p-2 rounded-lg"
                    style={{ background: 'rgba(99,102,241,0.06)', borderLeft: '2px solid rgba(99,102,241,0.3)' }}>
                    <p className="text-xs leading-relaxed" style={{ color: '#a5b4fc' }}>
                      <span className="text-[9px] font-semibold uppercase tracking-wide mr-1.5" style={{ color: '#6366f1' }}>✦ AI</span>
                      {(sig as AuditSignal & { aiExplanation?: string }).aiExplanation}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      {/* Model provenance — always shown for AI-generated content */}
                      <span className="text-[9px] px-1.5 py-0.5 rounded font-mono inline-flex items-center gap-1"
                        style={{ background: 'rgba(99,102,241,0.1)', color: 'rgba(165,180,252,0.7)', border: '1px solid rgba(99,102,241,0.2)' }}>
                        ✦ {(sig as AuditSignal & { aiExplanationModel?: string }).aiExplanationModel ?? 'Gemini 2.5 Flash'}
                      </span>
                      {/* Source signal the AI explanation is grounded in */}
                      <span className="text-[9px] px-1.5 py-0.5 rounded font-mono inline-flex items-center gap-1"
                        style={{ background: 'rgba(0,229,255,0.06)', color: 'rgba(0,229,255,0.5)', border: '1px solid rgba(0,229,255,0.12)' }}>
                        Based on: {sig.source ?? 'audit signal'}
                      </span>
                      {sig.sourceUrl && (
                        <a href={sig.sourceUrl} target="_blank" rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] hover:underline"
                          style={{ color: '#475569' }}>
                          <BookOpen size={9} />
                          {sig.sourceLabel ?? 'Verify source'}
                        </a>
                      )}
                    </div>
                  </div>
                )}
                {/* Engine 8.0: verified-fix library entry — code is human-curated, not LLM-generated */}
                {(sig as AuditSignal & { verifiedFix?: { headline: string; steps: string[]; code: string; location: string; stackUsed: string; badgeLabel: string } }).verifiedFix && (() => {
                  const fix = (sig as AuditSignal & { verifiedFix: { headline: string; steps: string[]; code: string; location: string; stackUsed: string; badgeLabel: string } }).verifiedFix;
                  // The fix library picks the most specific variant available
                  // for the detected tech: framework match → CMS match → generic
                  // standards-based fallback. Surface this honestly so users
                  // can see whether we tailored to their actual stack ("WordPress
                  // — uses Yoast UI") vs. fell back to a vendor-neutral fix
                  // ("Generic HTML — works on any site"). A tiny "Stack: X"
                  // chip wasn't enough; the auditor flagged it as opaque.
                  const isGenericStack = fix.stackUsed.toLowerCase() === 'generic';
                  const stackBadgeLabel = isGenericStack
                    ? 'Generic HTML'
                    : `${fix.stackUsed}-specific`;
                  const stackBadgeTitle = isGenericStack
                    ? "We didn't detect a framework or CMS that needs a custom approach for this fix, so we're giving you the standards-based version that works on any site. The steps and code below assume vanilla HTML."
                    : `We detected ${fix.stackUsed} on your site and tailored the steps and code below to its conventions (admin UI, file paths, helpers). If you've since migrated stacks, the generic HTML version works as a fallback.`;
                  return (
                    <div className="mt-1.5 p-2 rounded-lg" style={{ background: 'rgba(34,197,94,0.06)', borderLeft: '2px solid rgba(34,197,94,0.35)' }}>
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="text-[9px] font-semibold uppercase tracking-wide" style={{ color: '#22c55e' }}>{fix.badgeLabel}</span>
                        <span
                          className="text-[9px] px-1.5 py-0.5 rounded font-semibold"
                          title={stackBadgeTitle}
                          style={
                            isGenericStack
                              ? { background: 'rgba(148,163,184,0.12)', color: '#cbd5e1', border: '1px solid rgba(148,163,184,0.25)' }
                              : { background: 'rgba(99,102,241,0.18)', color: '#c7d2fe', border: '1px solid rgba(99,102,241,0.40)' }
                          }
                        >
                          {stackBadgeLabel}
                        </span>
                      </div>
                      <p className="text-xs font-semibold mb-1" style={{ color: '#dcfce7' }}>{fix.headline}</p>
                      <ol className="text-[11px] leading-relaxed list-decimal pl-4 mb-1.5" style={{ color: '#bbf7d0' }}>
                        {fix.steps.map((step, idx) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ol>
                      <pre className="text-[10px] leading-snug p-1.5 rounded overflow-x-auto" style={{ background: 'rgba(0,0,0,0.35)', color: '#86efac', fontFamily: 'ui-monospace, SFMono-Regular, monospace' }}>
                        <code>{fix.code}</code>
                      </pre>
                      <p className="text-[10px] mt-1" style={{ color: '#475569' }}>Location: {fix.location}</p>
                      <p className="text-[10px] mt-1 leading-snug" style={{ color: '#64748b' }}>
                        {isGenericStack
                          ? 'Generic fix — no framework-specific variant was applicable, so this is the vendor-neutral version.'
                          : `Tailored for ${fix.stackUsed}. The generic HTML fallback is also available if you've migrated.`}
                      </p>
                    </div>
                  );
                })()}
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <Timer size={9} style={{ color: '#6b7280' }} />
                <span className="text-xs font-mono" style={{ color: '#6b7280' }}>{sig.fixTime}</span>
                <SeverityBadge level={sig.severity} />
              </div>
            </div>);

        })}
      </div>
    </motion.div>);

}

// ─── AI Ranking Logic Explainer Panel ────────────────────────────────────────
function RankingLogicPanel({ recommendationCount }: { recommendationCount: number; }) {
  const [expanded, setExpanded] = useState(false);

  const FORMULA_STEPS = [
    {
      step: '1',
      label: 'Severity weight',
      desc: 'Critical issues score 3× higher than Medium, 6× higher than Low.',
      color: '#ef4444',
      icon: '🔴',
      example: 'Missing HTTPS → Critical → weight 3.0'
    },
    {
      step: '2',
      label: 'Category impact multiplier',
      desc: 'Performance & SEO issues carry a 1.4× multiplier vs. Design (1.0×) because they directly affect rankings and revenue.',
      color: '#f59e0b',
      icon: '📊',
      example: 'LCP > 4s (Performance, Critical) → 3.0 × 1.4 = 4.2'
    },
    {
      step: '3',
      label: 'Effort divisor',
      desc: 'Low-effort fixes are ranked higher than equivalent-impact High-effort fixes. Effort divides the score: Low ÷ 1, Medium ÷ 1.6, High ÷ 2.8.',
      color: '#10b981',
      icon: '⚡',
      example: 'Score 4.2 ÷ 1 (Low effort) = 4.2 → ranked #1'
    },
    {
      step: '4',
      label: 'Lighthouse opportunity bonus',
      desc: 'Fixes backed by real Lighthouse byte/ms savings data receive a 1.2× bonus — these are the most measurable wins.',
      color: '#6366F1',
      icon: '🔦',
      example: 'Render-blocking JS (Lighthouse: 1.2s savings) → ×1.2 bonus'
    }];


  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="rounded-xl border mb-5 overflow-hidden"
      style={{ borderColor: 'rgba(99,102,241,0.18)', background: 'rgba(6,8,18,0.8)' }}>

      {/* Header — always visible */}
      <button
        onClick={() => setExpanded((e) => !e)}
        className="w-full flex items-center justify-between px-4 py-3 text-left transition-colors hover:bg-white/[0.02]"
        aria-expanded={expanded}
        aria-label={`${expanded ? 'Collapse' : 'Expand'} ranking explanation`}>

        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.2)' }}>
            <Lightbulb size={11} style={{ color: '#818cf8' }} />
          </div>
          <div>
            <p className="text-xs font-bold text-foreground">
              How are these {recommendationCount} fixes ranked?
            </p>
            <p className="text-[10px] mt-0.5" style={{ color: '#64748b' }}>
              Composite score = (Severity × Category) ÷ Effort × Lighthouse bonus
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-[10px] font-mono px-2 py-0.5 rounded"
            style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.15)' }}>
            AI Engine v3
          </span>
          {expanded ?
            <ChevronUp size={13} style={{ color: '#64748b' }} /> :
            <ChevronDown size={13} style={{ color: '#64748b' }} />
          }
        </div>
      </button>

      {/* Expandable detail */}
      <AnimatePresence>
        {expanded &&
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="overflow-hidden">

            <div className="px-4 pb-4 border-t" style={{ borderColor: 'rgba(99,102,241,0.1)' }}>
              {/* Formula display */}
              <div className="mt-3 mb-4 px-4 py-3 rounded-xl text-center"
                style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.12)' }}>
                <p className="text-[11px] font-mono" style={{ color: '#94a3b8' }}>
                  <span style={{ color: '#ef4444' }}>Severity</span>
                  <span style={{ color: '#64748b' }}> × </span>
                  <span style={{ color: '#f59e0b' }}>CategoryMultiplier</span>
                  <span style={{ color: '#64748b' }}> ÷ </span>
                  <span style={{ color: '#10b981' }}>EffortDivisor</span>
                  <span style={{ color: '#64748b' }}> × </span>
                  <span style={{ color: '#6366F1' }}>LighthouseBonus</span>
                  <span style={{ color: '#64748b' }}> = </span>
                  <span style={{ color: '#e2e8f0', fontWeight: 700 }}>Priority Score</span>
                </p>
                <p className="text-[10px] mt-1.5" style={{ color: '#475569' }}>
                  Fixes are sorted descending by this score. Equal scores are broken by category (Performance &gt; SEO &gt; UX &gt; Design).
                </p>
              </div>

              {/* Step-by-step breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {FORMULA_STEPS.map((s) =>
                  <div key={s.step} className="rounded-lg p-3"
                    style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${s.color}18` }}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-sm">{s.icon}</span>
                      <span className="text-[11px] font-bold" style={{ color: s.color }}>{s.label}</span>
                    </div>
                    <p className="text-[10px] leading-relaxed mb-1.5" style={{ color: '#94a3b8' }}>{s.desc}</p>
                    <p className="text-[9px] font-mono px-2 py-1 rounded"
                      style={{ background: `${s.color}08`, color: `${s.color}cc`, border: `1px solid ${s.color}15` }}>
                      e.g. {s.example}
                    </p>
                  </div>
                )}
              </div>

              {/* Data source note */}
              <div className="mt-3 flex items-start gap-2 px-3 py-2.5 rounded-lg"
                style={{ background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.12)' }}>
                <Info size={10} style={{ color: '#10b981', flexShrink: 0, marginTop: 1 }} />
                <p className="text-[10px] leading-relaxed" style={{ color: '#6ee7b7' }}>
                  All severity and category data comes from real Google Lighthouse + PageSpeed Insights results for this specific URL.
                  No estimates, no templates — every recommendation is generated from your actual scan data.
                </p>
              </div>
            </div>
          </motion.div>
        }
      </AnimatePresence>
    </motion.div>);

}

// ─── Main Results Page ────────────────────────────────────────────────────────
type TabId = 'overview' | 'issues' | 'recommendations' | 'metrics';

/**
 * Props:
 *   persistentReport — when present, the page renders this report instead of
 *   reading from location.state. Used by /report/:id to render saved audits
 *   loaded from the database. Without this prop the page behaves exactly as
 *   before (reads from location.state, which is set by the homepage handoff).
 */
interface AuditResultsPageProps {
  persistentReport?: AuditReport | null;
}

/**
 * Polls /api/audit/:id every 3 seconds while the page is in noscript-fallback
 * mode (jobId from query string, no result yet). When the audit completes,
 * we hand the report off via the onResult callback so the parent page can
 * re-render in normal results mode without a full reload.
 *
 * Backstop: a <meta http-equiv="refresh" content="8"> on the noscript page
 * gives users with JS fully disabled a working (slower) refresh path. The
 * meta-refresh re-fetches the same URL, server returns the same shell, and
 * the next time JS runs (or the next refresh) the poll picks up the result.
 */
function NoscriptPoller({
  jobId,
  onResult,
  onError,
}: {
  jobId: string;
  onResult: (r: AuditReport, scannedAt: string | null, serverLocation: string | null) => void;
  onError: (msg: string) => void;
}): null {
  useEffect(() => {
    let cancelled = false;
    const intervalRef: { current: number | null } = { current: null };
    const stop = (): void => {
      cancelled = true;
      if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
    };
    const tick = async (): Promise<void> => {
      try {
        const r = await fetch(`/api/audit/${jobId}`);
        if (cancelled) return;

        // 404 — job expired or unknown
        if (r.status === 404) {
          onError('This audit has expired or could not be found. Please run a new audit.');
          stop();
          return;
        }

        const j = await r.json() as {
          status?: string;
          result?: AuditReport;
          scannedAt?: string;
          serverLocation?: string;
          error?: string;
        };
        if (cancelled) return;

        if (j.status === 'error') {
          onError(j.error ?? 'The audit failed. Please try again.');
          stop();
          return;
        }

        if ((j.status === 'done' || j.status === 'complete') && j.result) {
          onResult(j.result, j.scannedAt ?? null, j.serverLocation ?? null);
          stop();
        }
        // status === 'pending' → keep polling
      } catch {
        // Network blip — next tick will retry.
      }
    };
    intervalRef.current = window.setInterval(() => { void tick(); }, 3000);
    void tick();
    return () => { stop(); };
  }, [jobId, onResult, onError]);
  return null;
}

export default function AuditResultsPage({ persistentReport }: AuditResultsPageProps = {}) {
  const location = useLocation();
  const navigate = useNavigate();
  const isMobile = useMobile();

  // Ensure we start at the top of the page on navigation.
  // React Router's ScrollRestoration doesn't always handle fresh client-side
  // navigations instantly before paint, causing the sticky header to overlap
  // content if the user was scrolled down on the previous page.
  // Using behavior: 'instant' overrides any global scroll-behavior: smooth.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location.pathname, location.search]);

  // Persistent report takes precedence over location.state. This lets a saved
  // audit (loaded from /api/report/:id) render with all the same UI as a fresh
  // audit, without duplicating the report-rendering code.
  // Noscript-fallback polled result. When the user lands here via the
  // server's 303 redirect from POST /api/audit (form-encoded path),
  // location.state is empty. NoscriptPoller fetches /api/audit/:id and
  // populates this state once the report is ready; the rest of the page
  // then renders identically to the normal flow.
  const [polledResult, setPolledResult] = useState<{
    result: AuditReport;
    scannedAt: string | null;
    serverLocation: string | null;
  } | null>(null);
  // Set by NoscriptPoller if the audit job errors out or expires/404s while
  // we're polling. Rendered in place of the "still working" loading copy.
  const [polledError, setPolledError] = useState<string | null>(null);
  const [autoStartedJobId, setAutoStartedJobId] = useState<string | null>(null);
  const [isLeadCaptureOpen, setLeadCaptureOpen] = useState(false);
  const { clearCart, addItem, addToCart } = useCart();

  const result: AuditReport | null = persistentReport
    ?? polledResult?.result
    ?? location.state?.result
    ?? null;
  const scannedAt: string | null = result?.scannedAt
    ?? polledResult?.scannedAt
    ?? location.state?.scannedAt
    ?? null;
  const serverLocation: string = result?.scanLocation
    ?? polledResult?.serverLocation
    ?? location.state?.serverLocation
    ?? 'Unknown location';
  // jobId only exists for fresh audits (in-memory). For persistent reports we
  // use the auditId for the raw-JSON link instead. The two are disambiguated
  // by route: /audit-results uses jobId, /report/:id uses auditId.
  // Query-string fallback (`?id=...`) supports the <noscript> form path,
  // where the server 303-redirects from POST /api/audit and React Router's
  // location.state isn't populated on a fresh page load.
  const searchJobId = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('id')
    : null;
  const searchUrl = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('url')
    : null;
  const jobId: string | null = persistentReport
    ? null
    : (location.state?.jobId ?? autoStartedJobId ?? searchJobId);

  // Support /audit-results?url=https://example.com links by auto-starting an audit
  useEffect(() => {
    if (persistentReport || location.state?.result || location.state?.jobId || searchJobId || autoStartedJobId || !searchUrl) return;
    let cancelled = false;
    fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: searchUrl }),
    })
      .then((r) => r.json())
      .then((d: { jobId?: string; error?: string }) => {
        if (cancelled) return;
        if (d.jobId) setAutoStartedJobId(d.jobId);
        else setPolledError(d.error ?? 'Could not start audit for this URL.');
      })
      .catch(() => {
        if (!cancelled) setPolledError('Network error starting audit.');
      });
    return () => { cancelled = true; };
  }, [persistentReport, location.state?.result, location.state?.jobId, searchJobId, autoStartedJobId, searchUrl]);

  const effectiveReportId = jobId ?? (persistentReport ? (persistentReport as any)?.id ?? (typeof window !== 'undefined' ? window.location.pathname.split('/').pop() ?? null : null) : null);

  // Unlock state comes from the server, never from localStorage: the client
  // can only present a signed token issued after a verified payment.
  const [isUnlocked, setIsUnlocked] = useState(false);
  useEffect(() => {
    if (!effectiveReportId) {
      setIsUnlocked(false);
      return;
    }
    let cancelled = false;
    let token = '';
    try {
      token = sessionStorage.getItem('scanora_unlock_' + effectiveReportId) ?? '';
    } catch {
      token = '';
    }
    const qs = new URLSearchParams({ reportId: String(effectiveReportId) });
    if (token) qs.set('token', token);
    fetch('/api/unlock?' + qs.toString(), { credentials: 'include' })
      .then((r) => r.json())
      .then((d: { unlocked?: boolean }) => { if (!cancelled) setIsUnlocked(Boolean(d.unlocked)); })
      .catch(() => { if (!cancelled) setIsUnlocked(false); });
    return () => { cancelled = true; };
  }, [effectiveReportId]);

  const handleUnlockPro = () => {
    clearCart();
    const product = CART_PRODUCTS['pro-fix-pdf'];
    (addItem || addToCart)({
      id: product.id,
      name: product.name,
      price: product.price,
      currency: product.currency,
      priceId: product.priceId,
    });
    navigate('/cart?express=1' + (effectiveReportId ? '&report=' + encodeURIComponent(effectiveReportId) : ''));
  };

  const handleHireRebuild = () => {
    clearCart();
    const product = CART_PRODUCTS['starter-rebuild'];
    (addItem || addToCart)({
      id: product.id,
      name: product.name,
      price: product.price,
      currency: product.currency,
      priceId: product.priceId,
    });
    navigate('/cart?express=1' + (effectiveReportId ? '&report=' + encodeURIComponent(effectiveReportId) : ''));
  };
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [actionsMenuOpen, setActionsMenuOpen] = useState(false);
  const actionsMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!actionsMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (actionsMenuRef.current && !actionsMenuRef.current.contains(e.target as Node)) {
        setActionsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [actionsMenuOpen]);
  const [emailReportOpen, setEmailReportOpen] = useState(false);
  const [emailReportAddr, setEmailReportAddr] = useState('');
  const [emailReportSending, setEmailReportSending] = useState(false);
  const [emailReportSent, setEmailReportSent] = useState(false);
  const [emailReportError, setEmailReportError] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  // Initial state hydrated from URL (?tab=, ?severity=, ?category=) so filtered views are shareable
  const [activeTab, setActiveTab] = useState<TabId>(() => {
    if (typeof window === 'undefined') return 'overview';
    const t = new URLSearchParams(window.location.search).get('tab');
    return (t === 'issues' || t === 'recommendations' || t === 'metrics' || t === 'overview') ? t as TabId : 'overview';
  });
  const [issueFilter, setIssueFilter] = useState<'all' | 'Critical' | 'Medium' | 'Low'>(() => {
    if (typeof window === 'undefined') return 'all';
    const s = new URLSearchParams(window.location.search).get('severity');
    return (s === 'Critical' || s === 'Medium' || s === 'Low') ? s : 'all';
  });
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'seo' | 'performance' | 'ux' | 'design'>(() => {
    if (typeof window === 'undefined') return 'all';
    const c = new URLSearchParams(window.location.search).get('category');
    return (c === 'seo' || c === 'performance' || c === 'ux' || c === 'design') ? c : 'all';
  });
  // Persist active filter / tab into URL — non-pushing (replaceState) so back-button still works.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (activeTab !== 'overview') params.set('tab', activeTab); else params.delete('tab');
    if (issueFilter !== 'all') params.set('severity', issueFilter); else params.delete('severity');
    if (categoryFilter !== 'all') params.set('category', categoryFilter); else params.delete('category');
    const qs = params.toString();
    const next = window.location.pathname + (qs ? `?${qs}` : '');
    window.history.replaceState({}, '', next);
  }, [activeTab, issueFilter, categoryFilter]);

  // Mark-as-fixed: persist resolved issue IDs in localStorage, keyed by audit fingerprint.
  const fixedKey = `scanora.fixed.${result?.auditFingerprint ?? result?.url ?? ''}`;
  const [fixedIds, setFixedIds] = useState<Set<string>>(() => {
    if (typeof window === 'undefined') return new Set();
    try {
      const raw = localStorage.getItem(fixedKey);
      return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
    } catch { return new Set(); }
  });
  const toggleFixed = (id: string) => {
    setFixedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      try { localStorage.setItem(fixedKey, JSON.stringify(Array.from(next))); } catch { /* ignore */ }
      return next;
    });
  };
  const [printLoading, setPrintLoading] = useState(false);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [scheduleActive, setScheduleActive] = useState(false);

  async function handleSchedule() {
    if (scheduleLoading || !result?.url) return;
    setScheduleLoading(true);
    try {
      const res = await fetch('/api/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: result.url, frequency: 'weekly' }),
      });
      if (res.ok || res.status === 409) {
        setScheduleActive(true);
      } else if (res.status === 401) {
        window.location.href = '/login?redirect=' + encodeURIComponent(window.location.pathname);
      } else {
        const d = await res.json() as { error?: string };
        alert(d.error ?? 'Could not create schedule.');
      }
    } catch {
      alert('Network error. Please try again.');
    } finally {
      setScheduleLoading(false);
    }
  }
  const [rawJsonLoading, setRawJsonLoading] = useState(false);
  // Ref-guard prevents double-fire from rapid PDF clicks
  const printingRef = useRef(false);
  // Portal container — created in useEffect, lives for the lifetime of this page
  const [printPortal, setPrintPortal] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    // Remove any stale portal from a previous mount (e.g. HMR)
    const stale = document.getElementById('scanora-print-portal');
    if (stale) stale.remove();

    const el = document.createElement('div');
    el.id = 'scanora-print-portal';
    // Visually hidden at all times; print CSS overrides this during print
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = [
      'position:fixed',
      'left:-9999px',
      'top:0',
      'width:794px', // A4 at 96 dpi
      'height:auto',
      'overflow:visible',
      'background:#ffffff',
      'z-index:-1',
      'pointer-events:none'].
      join(';');
    document.body.appendChild(el);
    setPrintPortal(el);

    return () => {
      if (document.body.contains(el)) document.body.removeChild(el);
    };
  }, []);

  // Cleanup printLoading if the component unmounts while printing
  useEffect(() => {
    return () => {
      printingRef.current = false;
      setPrintLoading(false);
    };
  }, []);

  // Track audit complete once result is available
  useEffect(() => {
    if (result?.scores?.overall !== undefined) {
      trackAuditComplete(result.domain ?? 'unknown', result.scores.overall);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rewrite the browser URL to the permanent /report/:id path once the
  // audit is saved, so copying the address bar gives a shareable link.
  useEffect(() => {
    if (!result?.auditId) return;
    const current = window.location.pathname;
    if (current.startsWith('/report/')) return; // already on permanent URL
    window.history.replaceState({}, '', `/report/${result.auditId}`);
  }, [result?.auditId]);

  async function handleEmailReport() {
    const email = emailReportAddr.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailReportError('Please enter a valid email address.');
      return;
    }
    const auditId = jobId ?? (persistentReport ? window.location.pathname.split('/').pop() ?? null : null);
    if (!auditId) {
      setEmailReportError('No audit ID available. Please re-run the audit.');
      return;
    }
    setEmailReportSending(true);
    setEmailReportError(null);
    try {
      const res = await fetch('/api/report/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ auditId, email }),
      });
      if (res.status === 429) {
        setEmailReportError('Too many requests. Please wait before sending again.');
      } else if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { error?: string };
        setEmailReportError(data.error === 'not_found' ? 'Audit not found. Please re-run.' : 'Failed to send. Please try again.');
      } else {
        setEmailReportSent(true);
      }
    } catch {
      setEmailReportError('Network error. Please try again.');
    } finally {
      setEmailReportSending(false);
    }
  }

  function handlePrint() {
    if (printingRef.current || !printPortal) return;
    printingRef.current = true;
    setPrintLoading(true);

    // Step 1: bring portal into normal flow so browser can measure & paginate it
    printPortal.style.cssText = [
      'position:static',
      'left:auto',
      'top:auto',
      'width:100%',
      'height:auto',
      'overflow:visible',
      'background:#ffffff',
      'z-index:auto',
      'pointer-events:none'].
      join(';');

    // Step 2: two rAFs ensure layout + paint have both completed before print
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        // Step 3: small extra delay for any SVG/font rendering
        setTimeout(() => {
          let cleaned = false;
          const cleanup = () => {
            if (cleaned) return;
            cleaned = true;
            printingRef.current = false;
            setPrintLoading(false);
            // Restore portal to hidden state
            if (document.body.contains(printPortal)) {
              printPortal.style.cssText = [
                'position:fixed',
                'left:-9999px',
                'top:0',
                'width:794px',
                'height:auto',
                'overflow:visible',
                'background:#ffffff',
                'z-index:-1',
                'pointer-events:none'].
                join(';');
            }
            window.removeEventListener('afterprint', cleanup);
          };
          window.addEventListener('afterprint', cleanup);
          window.print();
          // Fallback: afterprint doesn't fire in all browsers/PDF viewers
          setTimeout(cleanup, 6000);
        }, 150);
      });
    });
  }

  const scoresRef = useRef<HTMLDivElement>(null);
  const scoresInView = useInView(scoresRef, { once: true, amount: 0.1 });
  const categoryRef = useRef<HTMLDivElement>(null);
  const categoryInView = useInView(categoryRef, { once: true, amount: 0.1 });

  // Always animate — use a short delay so the page has rendered before counting starts
  const [animateScores, setAnimateScores] = useState(false);
  const [showReadyBanner, setShowReadyBanner] = useState(false);
  useEffect(() => {
    if (!result) return;
    // Show a brief "ready" banner on fresh navigations from the scan flow
    const fromScan = !!(window.history.state?.usr?.result);
    if (fromScan) {
      setShowReadyBanner(true);
      const hide = setTimeout(() => setShowReadyBanner(false), 3200);
      const t = setTimeout(() => setAnimateScores(true), 500);
      return () => { clearTimeout(t); clearTimeout(hide); };
    }
    const t = setTimeout(() => setAnimateScores(true), 300);
    return () => clearTimeout(t);
  }, [result]);

  const overallCount = useCountUp(result?.scores.overall ?? 0, animateScores || scoresInView, 100);

  /** Open raw Lighthouse JSON in a new tab */
  async function handleViewRawJson() {
    if (!jobId || rawJsonLoading) return;
    setRawJsonLoading(true);
    try {
      const res = await fetch(`/api/audit/${jobId}/raw`);
      const data: unknown = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      // Fallback: open the endpoint URL directly
      window.open(`/api/audit/${jobId}/raw`, '_blank', 'noopener,noreferrer');
    } finally {
      setRawJsonLoading(false);
    }
  }

  /** Export the processed audit report as a JSON file */
  function handleExportJson() {
    if (!result) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      scannedAt: scannedAt ?? result.scannedAt,
      serverLocation,
      jobId,
      dataSource: 'Google PageSpeed Insights API v5 (Lighthouse)',
      strategy: 'desktop',
      rankingFormula: 'Priority = (SeverityWeight × CategoryMultiplier) ÷ EffortDivisor × LighthouseBonus',
      rankingWeights: {
        severity: { Critical: 3.0, Medium: 1.5, Low: 0.5 },
        categoryMultiplier: { performance: 1.4, seo: 1.3, ux: 1.1, design: 1.0 },
        effortDivisor: { Low: 1.0, Medium: 1.6, High: 2.8 },
        lighthouseBonus: '1.2× applied when backed by real Lighthouse opportunity data'
      },
      note: 'Lab data may differ slightly from real-user field data (CrUX). All scores are from a real Google Lighthouse run.',
      report: result
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const domain = result.domain.replace(/[^a-z0-9]/gi, '-');
    a.download = `scanora-audit-${domain}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }



  if (!result) {
    // ─── <noscript> form-fallback landing state ────────────────────────────
    // When a user submits the hero form with JS disabled (or before React
    // hydrates), the server 303-redirects to /audit-results?id=<jobId>&url=
    // The page lands here with `jobId` populated from the query string but
    // no `result` yet. We render a polling banner with a meta-refresh
    // fallback so both no-JS users and slow-hydration users see useful
    // progress instead of "No audit data found".
    const noscriptJobId = (typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('id')
      : null);
    const noscriptUrl = (typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('url')
      : null);
    if (noscriptJobId) {
      return (
        <motion.main
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="min-h-screen flex flex-col items-center justify-center px-4"
          style={{ background: '#0d0f1a' }}
        >
          <Helmet>
            <title>Auditing… — ScanoraAI</title>
            <meta name="robots" content="noindex" />
            {/* No-JS auto-refresh every 8s. Polls /api/audit/:id directly so
                the same URL keeps resolving until the report is ready. The
                client-side effect below does the same thing faster (every
                3s) once JS is available. */}
            <meta httpEquiv="refresh" content="8" />
          </Helmet>
          <div className="text-center max-w-md">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6"
              style={{
                background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(167,99,241,0.1))',
                border: '1px solid rgba(99,102,241,0.25)',
                boxShadow: '0 0 40px rgba(99,102,241,0.2)',
              }}>
              <RefreshCw size={26} style={{ color: '#818cf8' }} className="animate-spin" />
            </div>
            <h2 className="text-xl font-bold mb-3" style={{ color: '#f1f5f9' }}>
              Audit in progress…
            </h2>
            <p className="text-sm mb-2 leading-relaxed" style={{ color: 'rgba(148,163,184,0.85)' }}>
              {polledError
                ? <span style={{ color: '#f87171' }}>{polledError}</span>
                : noscriptUrl
                ? <>Auditing <strong style={{ color: '#e2e8f0' }}>{noscriptUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}</strong>. Most sites finish in 30 seconds; complex pages can take a few minutes.</>
                : <>Most sites finish in 30 seconds; complex pages can take a few minutes.</>}
            </p>
            {polledError ? (
              <a
                href="/"
                className="inline-block text-sm font-semibold px-4 py-2 rounded-lg"
                style={{ background: 'rgba(99,102,241,0.15)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.3)' }}
              >
                Run a new audit
              </a>
            ) : (
              <p className="text-xs mb-6" style={{ color: 'rgba(148,163,184,0.5)' }}>
                This page refreshes automatically. Job ID: <code style={{ background: 'rgba(0,0,0,0.3)', padding: '1px 6px', borderRadius: 3 }}>{noscriptJobId}</code>
              </p>
            )}
            <NoscriptPoller
              jobId={noscriptJobId}
              onResult={(r, sa, sl) => setPolledResult({ result: r, scannedAt: sa, serverLocation: sl })}
              onError={(msg) => setPolledError(msg)}
            />
          </div>
        </motion.main>
      );
    }

    return (
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="min-h-screen flex flex-col items-center justify-center px-4"
        style={{ background: '#0d0f1a' }}
      >
        <Helmet>
          <title>Audit Results — ScanoraAI</title>
          <meta name="robots" content="noindex" />
        </Helmet>
        <div className="text-center max-w-md">
          {/* Icon */}
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6"
            style={{
              background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(167,99,241,0.1))',
              border: '1px solid rgba(99,102,241,0.25)',
              boxShadow: '0 0 40px rgba(99,102,241,0.12)',
            }}>
            <FileSearch size={26} style={{ color: '#818cf8' }} />
          </div>

          <h2 className="text-xl font-bold mb-3" style={{ color: '#f1f5f9' }}>
            No audit data found
          </h2>
          <p className="text-sm mb-2 leading-relaxed" style={{ color: 'rgba(148,163,184,0.7)' }}>
            Start a free audit from the homepage — paste any live URL and get a real Lighthouse report in 30 seconds to a few minutes.
          </p>
          <p className="text-xs mb-8" style={{ color: 'rgba(148,163,184,0.35)' }}>
            No signup · No credit card · Real Google data
          </p>

          <button
            onClick={() => navigate('/')}
            autoFocus
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-[#0d0f1a] transition-transform active:scale-95"
            style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', boxShadow: '0 0 24px rgba(99,102,241,0.35)' }}>
            <ArrowLeft size={14} /> Run a Free Audit
          </button>
        </div>
      </motion.main>
    );
  }

  const displayUrl = result.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const overallColor = scoreColor(result.scores.overall);
  const criticalSignals = result.signals.filter((s) => s.severity === 'Critical');
  const mediumSignals = result.signals.filter((s) => s.severity === 'Medium');
  const lowSignals = result.signals.filter((s) => s.severity === 'Low');

  const filteredSignals = result.signals.filter((s) => {
    if (s.severity === 'Pass') return false;
    const severityOk = issueFilter === 'all' || s.severity === issueFilter;
    const categoryOk = categoryFilter === 'all' || s.category === categoryFilter;
    return severityOk && categoryOk;
  });

  const tabs: { id: TabId; label: string; icon: ElementType; count?: number; }[] = [
    { id: 'overview', label: 'Score Breakdown', icon: LayoutDashboard },
    { id: 'issues', label: 'Issues', icon: Bug, count: result.metrics.issueCount },
    { id: 'recommendations', label: 'Fix Plan', icon: ListChecks, count: result.recommendations.length },
    { id: 'metrics', label: 'Metrics', icon: Gauge }];


  return (
    <>
      <Helmet>
        <title>Audit Report: {displayUrl} — ScanoraAI</title>
        <meta name="description" content={`AI audit report for ${displayUrl}. Overall score: ${result.scores.overall}/100. ${result.metrics.criticalCount} critical issues found.`} />
        <meta name="robots" content="noindex" />
      </Helmet>

      {/* Page-enter fade handled by content animations below */}

      <Suspense fallback={null}>
        <UpgradeModal
          open={upgradeOpen}
          onClose={() => setUpgradeOpen(false)}
          auditScore={result.scores.overall}
          reportId={effectiveReportId || undefined} />
      </Suspense>

      <Suspense fallback={null}>
        <ShareModal
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          report={result}
          {...(() => {
            const id = jobId ?? (persistentReport ? window.location.pathname.split('/').pop() ?? null : null);
            if (!id) return {};
            const origin = typeof window !== 'undefined' ? window.location.origin : '';
            return { persistentUrl: `${origin}/report/${id}` };
          })()}
        />
      </Suspense>

      {/* Email report modal */}
      {emailReportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.7)' }}
          onClick={() => setEmailReportOpen(false)}
          onKeyDown={e => { if (e.key === 'Escape') setEmailReportOpen(false); }}
        >
          <div
            className="w-full max-w-sm rounded-2xl p-6 shadow-2xl"
            style={{ background: '#1e293b', border: '1px solid rgba(99,102,241,0.25)' }}
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="email-report-dialog-title"
          >
            <h2 id="email-report-dialog-title" className="text-base font-bold text-foreground mb-1">Email this report</h2>
            <p className="text-xs text-muted-foreground mb-4">
              We'll send a summary of <strong className="text-foreground">{result.domain}</strong>'s audit to your inbox.
            </p>
            {emailReportSent ? (
              <div className="flex flex-col items-center gap-3 py-4">
                <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'rgba(16,185,129,0.15)' }}>
                  <Check size={20} style={{ color: '#10b981' }} />
                </div>
                <p className="text-sm font-semibold text-foreground">Report sent!</p>
                <p className="text-xs text-muted-foreground text-center">Check your inbox for the audit summary.</p>
                <button
                  onClick={() => { setEmailReportOpen(false); setEmailReportSent(false); setEmailReportAddr(''); }}
                  className="mt-2 px-4 py-2 rounded-lg text-xs font-bold"
                  style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)' }}
                >
                  Close
                </button>
              </div>
            ) : (
              <>
                <input
                  type="email"
                  value={emailReportAddr}
                  onChange={e => { setEmailReportAddr(e.target.value); setEmailReportError(null); }}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2.5 rounded-lg text-sm mb-3 outline-none"
                  style={{
                    background: 'rgba(255,255,255,0.05)',
                    border: `1px solid ${emailReportError ? '#ef4444' : 'rgba(99,102,241,0.2)'}`,
                    color: '#e2e8f0',
                  }}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) void handleEmailReport(); }}
                  aria-label="Email address for report delivery"
                />
                {emailReportError && (
                  <p className="text-xs mb-3" style={{ color: '#ef4444' }}>{emailReportError}</p>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => setEmailReportOpen(false)}
                    className="flex-1 px-3 py-2 rounded-lg text-xs font-semibold"
                    style={{ background: 'rgba(255,255,255,0.05)', color: '#94a3b8', border: '1px solid rgba(255,255,255,0.08)' }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => void handleEmailReport()}
                    disabled={emailReportSending}
                    className="flex-1 px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5"
                    style={{ background: '#6366f1', color: '#fff', opacity: emailReportSending ? 0.7 : 1 }}
                  >
                    {emailReportSending ? (
                      <><span className="animate-spin inline-block w-3 h-3 border-2 border-white/30 border-t-white rounded-full" />Sending…</>
                    ) : (
                      <>Send Report</>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* AI Chat Sidebar */}
      <Suspense fallback={null}>
        <AuditChatSidebar
          isOpen={chatOpen}
          onClose={() => setChatOpen(false)}
          result={result}
          auditId={jobId} />
      </Suspense>

      {/* Print portal — always in DOM, hidden off-screen; print CSS makes it the only visible element */}
      {printPortal && createPortal(
        <Suspense fallback={null}><PrintableReport report={result} /></Suspense>,
        printPortal,
      )}

      <motion.main
        id="main-content"
        role="main"
        aria-label="Audit report"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        style={{ background: '#0d0f1a', minHeight: '100vh', overflowX: 'clip' }}
        className="pb-24 sm:pb-0"
      >

        {/* ── Scan-complete ready banner ── */}
        <AnimatePresence>
          {showReadyBanner && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="relative z-30 flex items-center justify-center gap-2 py-2 text-xs font-semibold"
              style={{
                background: 'linear-gradient(90deg, rgba(16,185,129,0.12) 0%, rgba(16,185,129,0.07) 100%)',
                borderBottom: '1px solid rgba(16,185,129,0.2)',
                color: '#6ee7b7',
              }}
            >
              <CheckCircle2 size={12} style={{ color: '#10b981' }} />
              Audit complete — your full report is ready
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Sticky header bar ── */}
        <div className="border-b px-4 py-2.5 sticky top-[76px] md:top-[88px] z-20"
          style={{ borderColor: 'rgba(99,102,241,0.15)', background: 'rgba(13,15,26,0.97)', backdropFilter: 'blur(12px)' }}>
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-3">
            {/* Back */}
            <button onClick={() => navigate('/')}
              aria-label="Back to homepage"
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors flex-shrink-0">
              <ArrowLeft size={13} /> Back
            </button>

            <div className="w-px h-4 flex-shrink-0" style={{ background: 'rgba(255,255,255,0.08)' }} />

            {/* Domain */}
            <div className="hidden sm:flex items-center gap-1.5 min-w-0 flex-shrink truncate max-w-[140px]">
              {result.reachable !== false ?
                <Wifi size={11} className="flex-shrink-0" style={{ color: '#10b981' }} /> :
                <WifiOff size={11} className="flex-shrink-0" style={{ color: '#ef4444' }} />
              }
              <span className="text-xs font-mono text-foreground truncate">{displayUrl}</span>
              <a href={result.url} target="_blank" rel="noopener noreferrer"
                aria-label={`Open ${displayUrl} in new tab`}
                className="text-muted-foreground hover:text-foreground flex-shrink-0 transition-colors">
                <ExternalLink size={10} />
              </a>
            </div>

            {/* Spacer */}
            <div className="flex-1" />

            {/* Score pill */}
            <div className="flex items-center gap-1 px-3 py-1.5 rounded-full flex-shrink-0"
              style={{
                border: `2px solid ${overallColor}`,
                background: `${overallColor}20`,
                boxShadow: `0 0 12px ${overallColor}50`,
              }}>
              <span className="text-sm font-black font-mono leading-none" style={{ color: overallColor }}>{result.scores.overall}</span>
              <span className="text-xs font-bold" style={{ color: 'rgba(255,255,255,0.5)' }}>/100</span>
            </div>

            {/* Inline tab switcher */}
            <div className="hidden lg:flex items-center gap-0.5 ml-2 p-0.5 rounded-lg border flex-shrink-0"
              style={{ borderColor: 'rgba(99,102,241,0.15)', background: 'rgba(99,102,241,0.04)' }}>
              {tabs.map((tab) =>
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  aria-label={`${tab.label} tab${tab.count !== undefined ? ` (${tab.count})` : ''}`}
                  aria-pressed={activeTab === tab.id}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all"
                  style={{
                    background: activeTab === tab.id ? 'rgba(99,102,241,0.2)' : 'transparent',
                    color: activeTab === tab.id ? '#e2e8f0' : '#64748b'
                  }}>
                  <tab.icon size={10} />
                  {tab.label}
                  {tab.count !== undefined &&
                    <span className="text-[9px] px-1 rounded-full font-bold"
                      style={{
                        background: activeTab === tab.id ? 'rgba(99,102,241,0.3)' : 'rgba(255,255,255,0.06)',
                        color: activeTab === tab.id ? '#818cf8' : '#6b7280'
                      }}>
                      {tab.count}
                    </span>
                  }
                </button>
              )}
            </div>

            {/* Actions — compact primary buttons + Actions dropdown to prevent right-edge overflow */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={() => { if (!isUnlocked) { setUpgradeOpen(true); return; } handlePrint(); }}
                disabled={printLoading || !printPortal}
                aria-label="Download PDF report"
                className="hidden sm:flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-colors hover:bg-emerald-500/10 disabled:opacity-50"
                style={{ borderColor: 'rgba(16,185,129,0.35)', color: '#10b981', background: 'rgba(16,185,129,0.06)' }}>
                <Download size={11} />
                {printLoading ? 'Preparing…' : 'PDF'}
              </button>

              <div className="relative hidden sm:block" ref={actionsMenuRef}>
                <button
                  type="button"
                  onClick={() => setActionsMenuOpen((v) => !v)}
                  aria-expanded={actionsMenuOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-colors hover:bg-white/5"
                  style={{ borderColor: 'rgba(255,255,255,0.12)', color: '#cbd5e1', background: 'rgba(255,255,255,0.03)' }}
                >
                  Actions <ChevronDown size={11} />
                </button>
                {actionsMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-48 rounded-xl border p-1.5 shadow-2xl z-50"
                    style={{ background: '#0D121F', borderColor: 'rgba(255,255,255,0.12)' }}
                  >
                    <button role="menuitem" onClick={() => { setActionsMenuOpen(false); navigate('/', { state: { prefillUrl: result.url } }); }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-white/5 text-left">
                      <RefreshCw size={12} className="text-indigo-400" /> Re-run Audit
                    </button>
                    <button role="menuitem" onClick={() => { setActionsMenuOpen(false); setShareOpen(true); }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-white/5 text-left">
                      <Share2 size={12} className="text-indigo-400" /> Share Report
                    </button>
                    <button role="menuitem" onClick={() => { setActionsMenuOpen(false); setEmailReportOpen(true); setEmailReportSent(false); setEmailReportError(null); }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-white/5 text-left">
                      <Mail size={12} className="text-indigo-400" /> Email Report
                    </button>
                    <button role="menuitem" onClick={() => { setActionsMenuOpen(false); if (!isUnlocked) { setUpgradeOpen(true); return; } handleExportJson(); }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-white/5 text-left">
                      <Download size={12} className="text-cyan-400" /> Export JSON {!isUnlocked && <Lock size={10} className="ml-auto text-slate-500" />}
                    </button>
                    {jobId && (
                      <button role="menuitem" onClick={() => { setActionsMenuOpen(false); if (!isUnlocked) { setUpgradeOpen(true); return; } void handleViewRawJson(); }}
                        disabled={rawJsonLoading}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-white/5 text-left disabled:opacity-50">
                        <BookOpen size={12} className="text-cyan-400" /> {rawJsonLoading ? 'Loading…' : 'Raw PSI JSON'} {!isUnlocked && <Lock size={10} className="ml-auto text-slate-500" />}
                      </button>
                    )}
                    <button role="menuitem" onClick={() => { setActionsMenuOpen(false); handleSchedule(); }}
                      disabled={scheduleLoading || scheduleActive}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-200 hover:bg-white/5 text-left disabled:opacity-50">
                      <Clock size={12} className={scheduleActive ? 'text-emerald-400' : 'text-purple-400'} />
                      {scheduleActive ? 'Weekly Scheduled ✓' : scheduleLoading ? 'Saving…' : 'Schedule Weekly'}
                    </button>
                  </div>
                )}
              </div>

              <button onClick={() => setUpgradeOpen(true)}
                aria-label="Get a managed AI rebuild"
                className="hidden md:flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg text-white whitespace-nowrap"
                style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)' }}>
                <Zap size={11} fill="white" /> Get Rebuilt
              </button>
              {/* Ask AI — primary CTA */}
              <button
                onClick={() => { setChatOpen(true); trackAIChatOpen(result?.domain ?? 'unknown'); }}
                aria-label="Ask AI about this report"
                className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg text-white whitespace-nowrap transition-opacity hover:opacity-90"
                style={{
                  background: 'linear-gradient(135deg, #00F2FE, #6366F1, #A855F7)',
                }}>
                <MessageSquare size={11} fill="white" />
                Ask AI
              </button>
            </div>
          </div>
        </div>

        {/* ── Structural-only mode banner ──
            When Lighthouse couldn't run (PSI unreachable, key exhausted,
            site blocks Google's crawler, etc.) we still produce a useful
            report from the HTTP probe + structural signals. But we MUST
            tell the user up front — not buried inside the vitals tab.
            Without this, the score looks complete but is missing the
            entire performance-vitals dimension, which is misleading.
            The vitals table itself is hidden via lighthouseAvailable=false
            elsewhere; this banner is the top-level "heads up". */}
        {result.psiAccessChallenge && (
          <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-3">
            <div className="mx-auto max-w-7xl text-sm text-amber-100">
              <p className="font-semibold">Verification interstitial excluded from Lighthouse evidence</p>
              <p className="mt-1 text-xs text-slate-200">
                Desktop: {result.psiAccessChallenge.desktop === 'unavailable' ? 'Unavailable — verification page' : result.psiAccessChallenge.desktop === 'partial' ? 'Valid measurements only; intercepted runs excluded' : 'No detected verification interstitial'}.
                {' '}Mobile: {result.psiAccessChallenge.mobile === 'unavailable' ? 'Unavailable — verification page' : result.psiAccessChallenge.mobile === 'partial' ? 'Valid measurements only; intercepted runs excluded' : 'No detected verification interstitial'}.
                {' '}{result.psiAccessChallenge.desktop === 'unavailable' && result.mobilePerfScore && <>Mobile lab median: {result.mobilePerfScore.score}/100 (separate mobile measurement).</>}
                {' '}No challenged run contributes to a Lighthouse score or field/lab data.
              </p>
            </div>
          </div>
        )}
        {result.lighthouseAvailable === false && result.psiAccessChallenge?.desktop !== 'unavailable' && (
          <div className="border-b px-4 py-3"
            style={{
              borderColor: 'rgba(245,158,11,0.25)',
              background: 'linear-gradient(90deg, rgba(245,158,11,0.10) 0%, rgba(245,158,11,0.04) 100%)',
            }}>
            <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5"
                style={{
                  width: 18, height: 18, borderRadius: 999,
                  background: 'rgba(245,158,11,0.18)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                <AlertTriangle size={11} style={{ color: '#f59e0b' }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-semibold" style={{ color: '#fbbf24' }}>
                  Performance scores estimated — re-run for full data
                </p>
                <p className="text-[11px] sm:text-xs mt-0.5 leading-relaxed" style={{ color: '#cbd5e1', wordBreak: 'break-word' }}>
                  Core Web Vitals require Google&apos;s PageSpeed servers which were briefly unavailable. <strong style={{ color: '#fbbf24' }}>Re-run the audit</strong> to get full Lighthouse scores, or{' '}
                  <a
                    href={`https://pagespeed.web.dev/analysis?url=${encodeURIComponent(result.url)}`}
                    target="_blank" rel="noopener noreferrer"
                    className="underline font-medium"
                    style={{ color: '#fbbf24' }}>
                    check PageSpeed Insights
                  </a>.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── No CrUX field data banner ──
            Low-traffic sites (<~1,000 monthly Chrome users) have no CrUX data.
            For those sites ALL Core Web Vitals shown are lab-only (Lighthouse
            simulation), which can be significantly more optimistic than real
            user experience. We must surface this clearly — not buried in the
            Field/Lab toggle — so users don't mistake lab scores for real-world
            performance. */}
        {result.lighthouseAvailable !== false && result.fieldData && !result.fieldData.available && (
          <div className="border-b px-4 py-3"
            style={{
              borderColor: 'rgba(99,102,241,0.2)',
              background: 'linear-gradient(90deg, rgba(99,102,241,0.07) 0%, rgba(99,102,241,0.02) 100%)',
            }}>
            <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5"
                style={{
                  width: 18, height: 18, borderRadius: 999,
                  background: 'rgba(99,102,241,0.18)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                <Info size={11} style={{ color: '#818cf8' }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-semibold" style={{ color: '#a5b4fc' }}>
                  Lab data only — no real-user (CrUX) data available
                </p>
                <p className="text-[11px] sm:text-xs mt-0.5 leading-relaxed" style={{ color: '#94a3b8', wordBreak: 'break-word' }}>
                  CrUX requires ~1,000 monthly Chrome visits. Scores here reflect a <strong style={{ color: '#e2e8f0' }}>controlled lab simulation</strong>, not real-user experience.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── Scan timestamp + transparency banner ── */}
        <div className="border-b px-4 py-2.5"
          style={{ borderColor: 'rgba(99,102,241,0.1)', background: 'rgba(6,8,18,0.95)' }}>
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-y-1.5 gap-x-4">
            {/* Left: timestamp + location */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <Clock size={10} style={{ color: '#6366F1' }} />
                <span className="text-[11px] font-mono" style={{ color: '#94a3b8' }}>
                  Scanned on{' '}
                  <span style={{ color: '#e2e8f0' }}>
                    {scannedAt ?
                      new Date(scannedAt).toLocaleString('en-US', {
                        dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC'
                      }) + ' UTC' :
                      new Date(result.scannedAt).toLocaleString('en-US', {
                        dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC'
                      }) + ' UTC'
                    }
                  </span>
                </span>
              </div>
              <span className="text-[11px]" style={{ color: 'rgba(148,163,184,0.3)' }}>·</span>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <CheckCircle2 size={10} style={{ color: '#10b981' }} />
                <span className="text-[11px]" style={{ color: '#94a3b8' }}>Fresh scan</span>
              </div>
              <span className="text-[11px]" style={{ color: 'rgba(148,163,184,0.3)' }}>·</span>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <Globe size={10} style={{ color: '#818cf8' }} />
                <span className="text-[11px]" style={{ color: '#94a3b8' }}>
                  From <span style={{ color: '#e2e8f0' }}>{serverLocation}</span>
                </span>
              </div>
            </div>
            {/* Right: fingerprint + links */}
            <div className="flex items-center gap-x-3 gap-y-1 flex-wrap min-w-0">
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <Info size={10} style={{ color: '#f59e0b' }} />
                <span className="text-[11px]" style={{ color: 'rgba(148,163,184,0.5)' }}>
                  Lighthouse + 18 sources
                </span>
              </div>
              {result.auditFingerprint && (
                <>
                  <span className="text-[11px]" style={{ color: 'rgba(148,163,184,0.3)' }}>·</span>
                  <div className="flex items-center gap-1.5 min-w-0" title="Tamper-evident SHA-256 fingerprint of this audit.">
                    <Lock size={10} className="flex-shrink-0" style={{ color: '#10b981' }} />
                    <span className="text-[10px] font-mono truncate max-w-[120px]" style={{ color: '#6ee7b7' }}>
                      {result.auditFingerprint}
                    </span>
                  </div>
                </>
              )}
              {jobId && (
                <>
                  <span className="text-[11px]" style={{ color: 'rgba(148,163,184,0.3)' }}>·</span>
                  <a
                    href={`/api/audit/${encodeURIComponent(jobId)}/raw`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-[11px] hover:underline flex-shrink-0"
                    style={{ color: '#818cf8' }}
                  >
                    <Code2 size={10} />
                    Raw JSON
                  </a>
                </>
              )}
              {/* Persistent share link */}
              {result.auditId && (
                <>
                  <span className="text-[11px]" style={{ color: 'rgba(148,163,184,0.3)' }}>·</span>
                  <a
                    href={`/report/${encodeURIComponent(result.auditId)}`}
                    className="flex items-center gap-1 text-[11px] hover:underline flex-shrink-0"
                    style={{ color: '#10b981' }}
                    title="Permanent shareable link to this audit. Saved for 90 days."
                  >
                    <Globe size={10} />
                    Share link
                  </a>
                </>
              )}
              <span className="text-[11px]" style={{ color: 'rgba(148,163,184,0.3)' }}>·</span>
              <a href="/methodology" className="flex items-center gap-1 text-[11px] hover:underline flex-shrink-0" style={{ color: '#94a3b8' }}>
                <BookOpen size={10} />
                Methodology
              </a>
            </div>
          </div>
        </div>

        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">

          {/* ── AI Insight banner ── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="rounded-xl border px-5 py-4 mb-6 flex items-start gap-3"
            style={{ background: 'rgba(13,15,26,0.8)', borderColor: 'rgba(255,255,255,0.08)' }}>

            <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
              style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.2)' }}>
              <Zap size={13} style={{ color: '#818cf8' }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-semibold mb-1 uppercase tracking-wider" style={{ color: '#6366F1' }}>Audit Summary</p>
              <p className="text-sm leading-relaxed" style={{ color: '#94a3b8' }}>{result.auditSummary}</p>
            </div>
            {/* Score pill */}
            <div className="flex-shrink-0 flex flex-col items-center px-3 py-2 rounded-xl border"
              style={{ borderColor: `${overallColor}30`, background: `${overallColor}08` }}>
              <span className="text-xl font-bold font-mono" style={{ color: overallColor }}>{result.scores.overall}</span>
              <span className="text-[10px]" style={{ color: '#64748b' }}>/100</span>
            </div>
          </motion.div>

          {/* ── Top 3 Recommended Fixes — always visible above tabs ── */}
          {result.recommendations.length > 0 &&
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="rounded-xl border mb-5 overflow-hidden"
              style={{ borderColor: 'rgba(99,102,241,0.2)', background: 'rgba(99,102,241,0.03)' }}>

              <div className="flex items-center justify-between px-4 py-2.5 border-b"
                style={{ borderColor: 'rgba(99,102,241,0.12)', background: 'rgba(99,102,241,0.05)' }}>
                <div className="flex items-center gap-2">
                  <Target size={13} style={{ color: '#818cf8' }} />
                  <span className="text-xs font-bold text-foreground">Top 3 Recommended Fixes</span>
                  <span className="text-xs px-1.5 py-0.5 rounded-full font-semibold"
                    style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}>
                    Highest impact first
                  </span>
                </div>
                <button
                  onClick={() => setActiveTab('recommendations')}
                  className="text-xs font-semibold flex items-center gap-1 transition-colors hover:text-foreground"
                  style={{ color: '#6366F1' }}>

                  View full plan <ArrowRight size={9} />
                </button>
              </div>
              <div className="divide-y" style={{ borderColor: 'rgba(99,102,241,0.08)' }}>
                {result.recommendations.slice(0, 3).map((rec, i) =>
                  <div key={i} className="flex items-start gap-3 px-4 py-3">
                    <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 text-[10px] font-bold"
                      style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}>
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-foreground leading-snug">{rec.title}</p>
                    </div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0"
                      style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}>
                      {(rec.estimatedImpact.split('·')[0] ?? rec.estimatedImpact).trim()}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          }

          {/* ── Section tabs (mobile/tablet only — desktop uses inline header tabs) ── */}
          <div className="relative mb-6 sticky top-[76px] md:top-[88px] z-20 lg:hidden" style={{ background: 'rgba(6,8,18,0.92)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}>
            <div role="tablist" aria-label="Audit report sections" className="flex items-center gap-0 border-b overflow-x-auto scrollbar-none" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={isActive}
                    aria-controls={`tabpanel-${tab.id}`}
                    id={`tab-${tab.id}`}
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => setActiveTab(tab.id)}
                    className="relative flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium transition-colors whitespace-nowrap flex-shrink-0"
                    style={{ color: isActive ? '#e2e8f0' : '#64748b' }}>

                    <tab.icon size={12} />
                    {tab.label}
                    {tab.count !== undefined &&
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full font-semibold"
                        style={{
                          background: isActive ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.05)',
                          color: isActive ? '#818cf8' : '#6b7280'
                        }}>
                        {tab.count}
                      </span>
                    }
                    {isActive &&
                      <motion.span
                        layoutId="tab-underline"
                        className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full"
                        style={{ background: 'linear-gradient(90deg, #6366F1, #a763f1)' }}
                        transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }} />

                    }
                  </button>);

              })}
            </div>
            {/* Fade hint for scrollable tabs on mobile */}
            <div className="md:hidden absolute right-0 top-0 bottom-0 w-8 pointer-events-none"
              style={{ background: 'linear-gradient(to right, transparent, rgba(13,15,26,0.9))' }} />
          </div>

          {/* ══════════════════════════════════════════════════════════════════════
                                            TAB: OVERVIEW
                                         ══════════════════════════════════════════════════════════════════════ */}
          {activeTab === 'overview' &&
            <motion.div key="overview" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
              {/* ── Critical security banner: exposed files ── */}
              {result.siteFacts?.hasExposedFiles && result.siteFacts.exposedFiles && result.siteFacts.exposedFiles.length > 0 && (
                <div
                  className="flex items-start gap-3 rounded-xl px-4 py-3 mb-4"
                  style={{
                    background: 'rgba(239,68,68,0.08)',
                    border: '1px solid rgba(239,68,68,0.35)',
                  }}
                >
                  <div className="shrink-0 mt-0.5">
                    <AlertCircle size={16} style={{ color: '#ef4444' }} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold mb-0.5" style={{ color: '#ef4444' }}>
                      Critical: Sensitive files are publicly accessible
                    </p>
                    <p className="text-xs leading-relaxed" style={{ color: 'rgba(239,68,68,0.8)' }}>
                      {result.siteFacts.exposedFiles.join(', ')} — these must be blocked immediately via server config or .htaccess rules. An exposed .env file leaks database credentials and API keys.
                    </p>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Left: Score hero + site preview */}
                <div className="lg:col-span-2 space-y-5">

                  {/* Overall score + category gauges */}
                  <div ref={scoresRef} className="rounded-xl border p-6"
                    style={{ background: 'rgba(13,15,26,0.7)', borderColor: 'rgba(255,255,255,0.07)' }}>
                    <h1 className="text-base sm:text-lg font-bold text-white mb-4 truncate">
                      Audit Report: <span className="font-mono text-indigo-400">{displayUrl}</span>
                    </h1>
                    <div className="flex flex-col sm:flex-row items-center gap-6">
                      {/* Big gauge */}
                      <div className="flex-shrink-0 text-center">
                        <div className="relative w-36 h-36">
                          <svg className="w-full h-full -rotate-90" viewBox="0 0 144 144">
                            <circle cx="72" cy="72" r="62" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
                            <circle cx="72" cy="72" r="62" fill="none"
                              stroke={overallColor} strokeWidth="8"
                              strokeDasharray={2 * Math.PI * 62}
                              strokeDashoffset={2 * Math.PI * 62 - (scoresInView || animateScores ? result.scores.overall / 100 * 2 * Math.PI * 62 : 0)}
                              strokeLinecap="round"
                              style={{ transition: 'stroke-dashoffset 1.4s cubic-bezier(0.4,0,0.2,1)' }} />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-4xl font-bold" style={{ fontFamily: 'var(--font-heading)', color: overallColor }}>{overallCount}</span>
                            <span className="text-[10px]" style={{ color: '#64748b' }}>/100</span>
                          </div>
                        </div>
                        <p className="text-sm font-semibold mt-2" style={{ color: overallColor }}>{scoreLabel(result.scores.overall)}</p>
                        <p className="text-[11px] mt-0.5" style={{ color: '#64748b' }}>Overall Score</p>
                        {/* Grade badge */}
                        <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border"
                          style={{
                            background: `${gradeColor(result.grades.overall)}0d`,
                            borderColor: `${gradeColor(result.grades.overall)}25`,
                            color: gradeColor(result.grades.overall)
                          }}>
                          <span className="text-xs font-semibold">Grade {result.grades.overall}</span>
                        </div>
                        {/* Score framing — what this score means in business terms */}
                        {(() => {
                          const s = result.scores.overall;
                          let msg: string;
                          let color: string;
                          if (s >= 90) {
                            msg = 'Strong foundation — marginal gains compound fast at this level.';
                            color = '#10b981';
                          } else if (s >= 80) {
                            msg = 'Good — but the gap to 90+ is where rankings and conversions separate.';
                            color = '#22c55e';
                          } else if (s >= 70) {
                            msg = 'Competitors scoring 80+ are likely outranking you on shared keywords.';
                            color = '#f59e0b';
                          } else if (s >= 60) {
                            msg = 'Significant issues detected. Sites at this level lose ~30% of potential organic traffic.';
                            color = '#f97316';
                          } else {
                            msg = 'Critical issues are actively suppressing your rankings and conversions.';
                            color = '#ef4444';
                          }
                          return (
                            <p className="text-[11px] mt-2 max-w-[160px] text-center leading-relaxed"
                              style={{ color }}>
                              {msg}
                            </p>
                          );
                        })()}
                        {/* Industry benchmark bar */}
                        {(() => {
                          const industryAvg = 61;
                          const delta = result.scores.overall - industryAvg;
                          const isAbove = delta >= 0;
                          return (
                            <div className="mt-3 w-full max-w-[140px]">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-[10px] uppercase tracking-wider" style={{ color: '#64748b' }}>vs avg</span>
                                <span className="text-[10px] font-semibold" style={{ color: isAbove ? '#10b981' : '#ef4444' }}>
                                  {isAbove ? '+' : ''}{delta}
                                </span>
                              </div>
                              <div className="relative h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                                <div className="absolute top-0 bottom-0 w-px z-10"
                                  style={{ left: `${industryAvg}%`, background: 'rgba(148,163,184,0.3)' }} />
                                <div className="absolute top-0 left-0 bottom-0 rounded-full transition-all duration-1000"
                                  style={{ width: `${result.scores.overall}%`, background: overallColor, opacity: 0.7 }} />
                              </div>
                            </div>);

                        })()}
                      </div>

                      {/* Category gauges */}
                      <div className="flex-1 w-full">
                        <div className="grid grid-cols-4 gap-3 mb-4">
                          <ScoreGauge label="SEO" score={result.scores.seo} color="#a763f1" inView={scoresInView || animateScores} delay={0} />
                          <ScoreGauge label="Perf" score={result.scores.performance} color="#f59e0b" inView={scoresInView || animateScores} delay={150} />
                          <ScoreGauge label="UX" score={result.scores.ux} color="#818cf8" inView={scoresInView || animateScores} delay={300} />
                          <ScoreGauge label="Design" score={result.scores.design} color="#6366F1" inView={scoresInView || animateScores} delay={450} />
                        </div>

                        {/* Issue count chips */}
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { label: 'Critical', count: criticalSignals.length, color: '#ef4444', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.2)' },
                            { label: 'Medium', count: mediumSignals.length, color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)' },
                            { label: 'Low', count: lowSignals.length, color: '#818cf8', bg: 'rgba(99,102,241,0.08)', border: 'rgba(99,102,241,0.2)' }].
                            map((c) =>
                              <button key={c.label} onClick={() => { setActiveTab('issues'); setIssueFilter(c.label as 'Critical' | 'Medium' | 'Low'); }}
                                className="rounded-xl p-3 border text-center transition-all hover:scale-[1.02]"
                                style={{ background: c.bg, borderColor: c.border }}>
                                <p className="text-xl font-bold font-mono" style={{ color: c.color }}>{c.count}</p>
                                <p className="text-xs font-semibold" style={{ color: c.color }}>{c.label}</p>
                              </button>
                            )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ── Score drivers — transparent breakdown ──
                      Honesty principle: a 72 should be defensible. This
                      panel shows users which specific signals took points
                      off each category, so they can verify the math
                      instead of trusting the gauges. */}
                  <div className="mt-4">
                    <ScoreDriversPanel report={result} />
                  </div>

                  {/* ── WordPress Stack Health (renders only on WP sites) ── */}
                  <StackHealthSection report={result} />

                  {/* ── Trust & compliance signals row ── */}
                  {result.siteFacts && (
                    result.siteFacts.hasContactInfo !== undefined ||
                    result.siteFacts.hasPrivacyPolicy !== undefined ||
                    result.siteFacts.hasLangAttribute !== undefined ||
                    result.siteFacts.hasCdn !== undefined
                  ) && (
                    <div
                      className="rounded-xl px-4 py-3 mt-4"
                      style={{
                        background: 'rgba(255,255,255,0.02)',
                        border: '1px solid rgba(255,255,255,0.07)',
                      }}
                    >
                      <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: '#64748b' }}>
                        Trust &amp; Infrastructure
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {result.siteFacts.hasCdn !== undefined && (
                          <div
                            className="rounded-lg px-3 py-2 flex items-center gap-2"
                            style={{
                              background: result.siteFacts.hasCdn ? 'rgba(16,185,129,0.07)' : 'rgba(245,158,11,0.07)',
                              border: `1px solid ${result.siteFacts.hasCdn ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)'}`,
                            }}
                          >
                            <span style={{ color: result.siteFacts.hasCdn ? '#10b981' : '#f59e0b', fontSize: 13 }}>
                              {result.siteFacts.hasCdn ? '✓' : '✗'}
                            </span>
                            <div>
                              <p className="text-[11px] font-semibold" style={{ color: result.siteFacts.hasCdn ? '#10b981' : '#f59e0b' }}>
                                CDN
                              </p>
                              <p className="text-[10px]" style={{ color: '#64748b' }}>
                                {result.siteFacts.hasCdn ? (result.siteFacts.cdnProvider ?? 'Active') : 'None'}
                              </p>
                            </div>
                          </div>
                        )}
                        {result.siteFacts.hasContactInfo !== undefined && (
                          <div
                            className="rounded-lg px-3 py-2 flex items-center gap-2"
                            style={{
                              background: result.siteFacts.hasContactInfo ? 'rgba(16,185,129,0.07)' : 'rgba(245,158,11,0.07)',
                              border: `1px solid ${result.siteFacts.hasContactInfo ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)'}`,
                            }}
                          >
                            <span style={{ color: result.siteFacts.hasContactInfo ? '#10b981' : '#f59e0b', fontSize: 13 }}>
                              {result.siteFacts.hasContactInfo ? '✓' : '✗'}
                            </span>
                            <div>
                              <p className="text-[11px] font-semibold" style={{ color: result.siteFacts.hasContactInfo ? '#10b981' : '#f59e0b' }}>
                                Contact Info
                              </p>
                              <p className="text-[10px]" style={{ color: '#64748b' }}>
                                {result.siteFacts.hasContactInfo ? 'Found' : 'Missing'}
                              </p>
                            </div>
                          </div>
                        )}
                        {result.siteFacts.hasPrivacyPolicy !== undefined && (
                          <div
                            className="rounded-lg px-3 py-2 flex items-center gap-2"
                            style={{
                              background: result.siteFacts.hasPrivacyPolicy ? 'rgba(16,185,129,0.07)' : 'rgba(245,158,11,0.07)',
                              border: `1px solid ${result.siteFacts.hasPrivacyPolicy ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)'}`,
                            }}
                          >
                            <span style={{ color: result.siteFacts.hasPrivacyPolicy ? '#10b981' : '#f59e0b', fontSize: 13 }}>
                              {result.siteFacts.hasPrivacyPolicy ? '✓' : '✗'}
                            </span>
                            <div>
                              <p className="text-[11px] font-semibold" style={{ color: result.siteFacts.hasPrivacyPolicy ? '#10b981' : '#f59e0b' }}>
                                Privacy Policy
                              </p>
                              <p className="text-[10px]" style={{ color: '#64748b' }}>
                                {result.siteFacts.hasPrivacyPolicy ? 'Found' : 'Missing'}
                              </p>
                            </div>
                          </div>
                        )}
                        {result.siteFacts.hasLangAttribute !== undefined && (
                          <div
                            className="rounded-lg px-3 py-2 flex items-center gap-2"
                            style={{
                              background: result.siteFacts.hasLangAttribute ? 'rgba(16,185,129,0.07)' : 'rgba(245,158,11,0.07)',
                              border: `1px solid ${result.siteFacts.hasLangAttribute ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)'}`,
                            }}
                          >
                            <span style={{ color: result.siteFacts.hasLangAttribute ? '#10b981' : '#f59e0b', fontSize: 13 }}>
                              {result.siteFacts.hasLangAttribute ? '✓' : '✗'}
                            </span>
                            <div>
                              <p className="text-[11px] font-semibold" style={{ color: result.siteFacts.hasLangAttribute ? '#10b981' : '#f59e0b' }}>
                                Lang Attribute
                              </p>
                              <p className="text-[10px]" style={{ color: '#64748b' }}>
                                {result.siteFacts.hasLangAttribute ? 'Set' : 'Missing'}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* ── History delta banner ── */}
                  {result.history && (
                    <LazyPanel>
                      <HistoryDeltaBanner history={result.history} currentScore={result.scores.overall} />
                    </LazyPanel>
                  )}

                  {/* ── What-changed diff (requires ≥2 audits) ── */}
                  {result.history && result.history.auditCount >= 2 && (
                    <LazyPanel>
                      <WhatChangedBanner
                        history={result.history}
                        currentScore={result.scores.overall}
                        currentSignals={result.signals}
                      />
                    </LazyPanel>
                  )}

                  {/* ── Score sparkline (history trend) ── */}
                  {result.history && (result.history.allScores?.length ?? 0) >= 1 && (
                    <LazyPanel>
                      <ScoreSparkline
                        history={result.history}
                        currentScore={result.scores.overall}
                      />
                    </LazyPanel>
                  )}

                  {/* ── Core Web Vitals history chart ── */}
                  {result.history?.cwvHistory && result.history.cwvHistory.length >= 1 && (
                    <LazyPanel>
                      {(() => {
                        type CwvCurrent = { lcpMs?: number | null; fcpMs?: number | null; clsScore?: number | null; inpMs?: number | null; scannedAt: string };
                        const cwvCurrent: CwvCurrent | undefined = result.fieldData?.available ? {
                          lcpMs: result.fieldData.lcpMs ?? null,
                          fcpMs: result.fieldData.fcpMs ?? null,
                          clsScore: result.fieldData.clsScore ?? null,
                          inpMs: result.fieldData.inpMs ?? null,
                          scannedAt: result.scannedAt,
                        } : result.mobilePerfScore ? {
                          lcpMs: result.mobilePerfScore.lcpMs ?? null,
                          fcpMs: result.mobilePerfScore.fcpMs ?? null,
                          clsScore: result.mobilePerfScore.clsScore ?? null,
                          scannedAt: result.scannedAt,
                        } : undefined;
                        return <CwvHistoryChart cwvHistory={result.history!.cwvHistory!} {...(cwvCurrent ? { current: cwvCurrent } : {})} />;
                      })()}
                    </LazyPanel>
                  )}

                  {/* ── Score stability panel ── */}
                  {result.stability && (
                    <LazyPanel>
                      <ScoreStabilityPanel stability={result.stability} auditedUrl={result.url} />
                    </LazyPanel>
                  )}

                  {/* ── Field data vs Lab data toggle ── */}
                  {result.lighthouseAvailable && (
                    <LazyPanel>
                      <FieldLabToggle
                        lab={result.metrics}
                        {...(result.fieldData ? { field: result.fieldData } : {})}
                      />
                    </LazyPanel>
                  )}

                  {/* ── Competitor benchmark ── */}
                  <LazyPanel>
                    <CompetitorBenchmarkPanel auditedUrl={result.url} />
                  </LazyPanel>

                  {/* ── Weakest Pillar Banner ── */}
                  {result.weakestPillar && (() => {
                    const wp = result.weakestPillar;
                    const wpKey = typeof wp === 'string' ? wp : (wp.name ?? '').toLowerCase();
                    const pillarMap: Record<string, { name: string; score: number }> = {
                      seo: { name: 'SEO', score: result.scores.seo },
                      performance: { name: 'Performance', score: result.scores.performance },
                      ux: { name: 'UX', score: result.scores.ux },
                      design: { name: 'Design', score: result.scores.design },
                    };
                    const wpInfo = typeof wp === 'string'
                      ? (pillarMap[wpKey] ?? { name: wp.toUpperCase(), score: result.scores.overall })
                      : { name: wp.name || 'Performance', score: wp.score ?? result.scores.overall };
                    const wpColorRgb = wpInfo.name === 'Performance' ? '239,68,68' : wpInfo.name === 'SEO' ? '167,139,250' : '99,102,241';
                    const wpHex = wpInfo.name === 'Performance' ? '#ef4444' : wpInfo.name === 'SEO' ? '#a78bfa' : '#6366F1';
                    return (
                    <LazyPanel>
                      <div className="mb-6 rounded-xl p-4 flex items-center justify-between border" 
                        style={{ 
                          borderColor: `rgba(${wpColorRgb}, 0.3)`, 
                          background: `rgba(${wpColorRgb}, 0.05)` 
                        }}>
                        <div className="flex items-center gap-4">
                          <AlertTriangle size={24} style={{ color: wpHex }} />
                          <div>
                            <h2 className="text-sm font-bold text-white mb-0.5">Your {wpInfo.name} score is critically low ({wpInfo.score}/100)</h2>
                            <p className="text-xs text-slate-300">Slow load times and {wpInfo.name} gaps are hurting your conversion rate. Don't lose another lead to an unoptimized site.</p>
                          </div>
                        </div>
                        <button
                          onClick={() => setLeadCaptureOpen(true)}
                          className="px-4 py-2 rounded-lg text-xs font-bold text-white transition-opacity hover:opacity-90 flex items-center gap-1.5 whitespace-nowrap"
                          style={{ background: `linear-gradient(135deg, ${wpHex}, #6366F1)` }}
                        >
                          Fix this for me <ArrowRight size={14} />
                        </button>
                      </div>
                    </LazyPanel>
                    );
                  })()}

                  {/* ── Score badge embed ── */}
                  <LazyPanel>
                    <ScoreBadgePanel
                      auditedUrl={result.url}
                      {...(result.auditId != null ? { reportId: result.auditId } : {})}
                    />
                  </LazyPanel>

                  {/* ── LCP element card ── */}
                  {result.lcpElement && (
                    <LazyPanel>
                      <LcpElementCard
                        lcpElement={result.lcpElement}
                        lcpSeconds={result.metrics.lcpSeconds}
                      />
                    </LazyPanel>
                  )}

                  {/* ── Third-party breakdown ── */}
                  {result.thirdParties && result.thirdParties.length > 0 && (
                    <LazyPanel>
                      <ThirdPartyBreakdown thirdParties={result.thirdParties} />
                    </LazyPanel>
                  )}

                  {/* ── Site Facts (Engine v5) ── */}
                  {result.siteFacts && (
                    <LazyPanel>
                      <SiteFactsCard facts={result.siteFacts} />
                    </LazyPanel>
                  )}

                  {/* ── Page weight donut ── */}
                  {result.siteFacts && (
                    <LazyPanel>
                      <PageWeightDonut
                        siteFacts={result.siteFacts}
                        metrics={result.metrics}
                      />
                    </LazyPanel>
                  )}

                  {/* ── CLS elements + render-blocking panel ── */}
                  <LazyPanel>
                    <LayoutIssuesPanel
                      clsElements={result.clsElements}
                      siteFacts={result.siteFacts}
                      clsScore={result.metrics.clsScore}
                    />
                  </LazyPanel>

                  {/* ── Ask AI banner ── */}
                  <motion.button
                    onClick={() => { setChatOpen(true); trackAIChatOpen(result?.domain ?? 'unknown'); }}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    className="w-full rounded-2xl p-4 text-left relative overflow-hidden group"
                    style={{
                      background: 'linear-gradient(135deg, rgba(99,102,241,0.12), rgba(167,99,241,0.08))',
                      border: '1px solid rgba(99,102,241,0.3)',
                      boxShadow: '0 0 40px rgba(99,102,241,0.08)'
                    }}
                    aria-label="Open AI chat assistant">

                    {/* Glow orb */}
                    <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full pointer-events-none"
                      style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.2) 0%, transparent 70%)' }} />

                    <div className="flex items-center gap-3 relative z-10">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{
                          background: 'linear-gradient(135deg, rgba(99,102,241,0.25), rgba(167,99,241,0.2))',
                          border: '1px solid rgba(99,102,241,0.4)',
                          boxShadow: '0 0 20px rgba(99,102,241,0.3)'
                        }}>
                        <MessageSquare size={16} style={{ color: '#818cf8' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-sm font-bold text-white">Ask AI about this report</span>
                          <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full"
                            style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }}>
                            NEW
                          </span>
                        </div>
                        <p className="text-[11px] leading-snug" style={{ color: '#64748b' }}>
                          Get exact code fixes, score explanations, and step-by-step guidance — powered by Gemini 2.5 Flash + GPT-4o Mini fallback
                        </p>
                      </div>
                      <div className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center transition-transform group-hover:translate-x-0.5"
                        style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.25)' }}>
                        <ArrowRight size={12} style={{ color: '#818cf8' }} />
                      </div>
                    </div>

                    {/* Sample questions */}
                    <div className="flex flex-wrap gap-1.5 mt-3 relative z-10">
                      {[
                        `"How do I fix my LCP?"`,
                        `"Give me the code for this"`,
                        `"What's hurting my SEO?"`].
                        map((q) =>
                          <span key={q} className="text-[10px] px-2 py-1 rounded-full"
                            style={{ background: 'rgba(99,102,241,0.08)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.15)' }}>
                            {q}
                          </span>
                        )}
                    </div>
                  </motion.button>

                  {/* Quick Wins */}
                  <QuickWinsPanel signals={result.signals} onViewAll={() => setActiveTab('issues')} />

                  {/* What We Cannot Check */}
                  <LazyPanel>
                    <WhatWeCannotCheck />
                  </LazyPanel>

                  {/* Site preview */}
                  <SitePreviewMockup
                    url={result.url}
                    score={result.scores.overall}
                    reachable={result.reachable}
                    pageTitle={result.pageTitle} />

                </div>

                {/* Right sidebar */}
                <div className="space-y-4">

                  {/* Quick actions */}
                  <div className="rounded-2xl border p-4 space-y-2"
                    style={{ background: 'rgba(99,102,241,0.04)', borderColor: 'rgba(99,102,241,0.15)' }}>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Quick Actions</p>
                    {[
                      { label: 'View all issues', icon: Bug, tab: 'issues' as TabId, badge: result.metrics.issueCount, badgeColor: '#ef4444' },
                      { label: 'See recommendations', icon: Lightbulb, tab: 'recommendations' as TabId, badge: result.recommendations.length, badgeColor: '#6366F1' },
                      { label: 'Check metrics', icon: Gauge, tab: 'metrics' as TabId }].
                      map((a) =>
                        <button key={a.label} onClick={() => setActiveTab(a.tab)}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-left transition-colors hover:bg-white/5"
                          style={{ color: '#94a3b8' }}>
                          <a.icon size={13} style={{ color: '#818cf8', flexShrink: 0 }} />
                          <span className="flex-1">{a.label}</span>
                          {a.badge !== undefined &&
                            <span className="text-xs font-bold px-1.5 py-0.5 rounded-full"
                              style={{ background: `${a.badgeColor}20`, color: a.badgeColor }}>
                              {a.badge}
                            </span>
                          }
                          <ArrowRight size={12} style={{ color: '#4b5563' }} />
                        </button>
                      )}
                  </div>

                  {/* Category summaries */}
                  <div ref={categoryRef} className="space-y-3">
                    {(['seo', 'performance', 'ux', 'design'] as const).map((cat, i) =>
                      <CategoryCard
                        key={cat}
                        category={cat}
                        score={result.scores[cat]}
                        grade={result.grades[cat]}
                        driver={result.scoreDrivers[cat]}
                        inView={categoryInView}
                        delay={i * 0.1} />

                    )}
                  </div>

                  {/* Rebuild CTA */}
                  <div className="rounded-2xl border p-5 relative overflow-hidden"
                    style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.1), rgba(167,99,241,0.06))', borderColor: 'rgba(99,102,241,0.25)' }}>
                    <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full"
                      style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.3), transparent)', filter: 'blur(16px)' }} />
                    <div className="relative z-10">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 rounded-lg flex items-center justify-center"
                          style={{ background: 'linear-gradient(135deg, #00F2FE, #6366F1, #A855F7)' }}>
                          <Zap size={11} className="text-white" fill="white" />
                        </div>
                        <span className="text-xs font-bold" style={{ color: '#00e5ff' }}>ScanoraAI Self-Serve</span>
                      </div>
                      <h2 className="text-sm font-bold text-foreground mb-1.5">
                        Unlock all {result.recommendations.length} fixes + PDF export
                      </h2>
                      <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                        Instant self-serve unlock for $9 (₹699) with full code fixes, or have it done for you for $499 to optimize everything.
                      </p>
                      <div className="space-y-2">
                        <motion.button
                          onClick={handleUnlockPro}
                          whileHover={{ scale: 1.02, boxShadow: '0 0 25px rgba(0,229,255,0.4)' }}
                          whileTap={{ scale: 0.98 }}
                          className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-black text-white"
                          style={{ background: 'linear-gradient(135deg, #00F2FE 0%, #6366F1 50%, #A855F7 100%)' }}>
                          Unlock All Fixes + PDF ($9) →
                        </motion.button>
                        <motion.button
                          onClick={handleHireRebuild}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className="w-full flex items-center justify-center gap-1 px-4 py-2 rounded-xl text-xs font-bold text-gray-300 hover:text-white"
                          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}>
                          Or Hire Us to Fix Everything ($499) →
                        </motion.button>
                      </div>
                    </div>
                  </div>

                  {/* Scan details */}
                  <div className="rounded-xl border p-4 space-y-2"
                    style={{ borderColor: 'rgba(99,102,241,0.1)', background: 'rgba(255,255,255,0.01)' }}>
                    <p className="text-xs font-semibold text-foreground mb-2">Scan Details</p>
                    {[
                      { label: 'Engine', value: `v${result.metadata.engineVersion}` },
                      { label: 'Checks', value: String(result.metadata.signalsAnalyzed) },
                      { label: 'Pages audited', value: String(result.metadata.pagesScanned) },
                      { label: 'Scanned', value: new Date(result.scannedAt).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' }) }].
                      map(({ label, value }) =>
                        <div key={label} className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">{label}</span>
                          <span className="text-xs font-mono text-foreground">{value}</span>
                        </div>
                      )}
                  </div>
                </div>
              </div>
            </motion.div>
          }

          {/* ══════════════════════════════════════════════════════════════════════
                                            TAB: ISSUES
                                         ══════════════════════════════════════════════════════════════════════ */}
          {activeTab === 'issues' &&
            <motion.div key="issues" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>

              {/* Pass/fail summary row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                {[
                  { label: 'Critical', count: criticalSignals.length, color: '#ef4444', bg: 'rgba(239,68,68,0.07)', border: 'rgba(239,68,68,0.18)', Icon: AlertCircle },
                  { label: 'Medium', count: mediumSignals.length, color: '#f59e0b', bg: 'rgba(245,158,11,0.07)', border: 'rgba(245,158,11,0.18)', Icon: AlertTriangle },
                  { label: 'Low', count: lowSignals.length, color: '#818cf8', bg: 'rgba(99,102,241,0.07)', border: 'rgba(99,102,241,0.18)', Icon: Info },
                  { label: 'Passing', count: result.signals.filter((s) => s.severity === 'Pass').length, color: '#10b981', bg: 'rgba(16,185,129,0.07)', border: 'rgba(16,185,129,0.18)', Icon: CheckCircle2 }].
                  map((s) =>
                    <div key={s.label} className="rounded-xl border p-3 flex items-center gap-3"
                      style={{ background: s.bg, borderColor: s.border }}>
                      <s.Icon size={16} style={{ color: s.color, flexShrink: 0 }} />
                      <div>
                        <p className="text-lg font-bold font-mono leading-none" style={{ color: s.color }}>{s.count}</p>
                        <p className="text-xs font-semibold mt-0.5" style={{ color: s.color }}>{s.label}</p>
                      </div>
                    </div>
                  )}
              </div>

              {/* Filter bar */}
              <div className="flex items-center gap-2 mb-4 flex-wrap">
                <span className="text-xs text-muted-foreground mr-1">Severity:</span>
                {(['all', 'Critical', 'Medium', 'Low'] as const).map((f) =>
                  <button key={f} onClick={() => { setIssueFilter(f); setCategoryFilter('all'); }}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all"
                    style={{
                      background: issueFilter === f ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.03)',
                      borderColor: issueFilter === f ? 'rgba(99,102,241,0.4)' : 'rgba(255,255,255,0.08)',
                      color: issueFilter === f ? '#818cf8' : '#6b7280'
                    }}>
                    {f === 'all' ? `All (${result.metrics.issueCount})` : `${f} (${result.signals.filter((s) => s.severity === f).length})`}
                  </button>
                )}
                {/* Category filter */}
                <span className="text-xs text-muted-foreground ml-3 mr-1">Category:</span>
                {(['all', 'seo', 'performance', 'ux', 'design'] as const).map((cat) => {
                  const catCount = cat === 'all' ?
                    result.signals.filter((s) => s.severity !== 'Pass').length :
                    result.signals.filter((s) => s.category === cat && s.severity !== 'Pass').length;
                  if (cat !== 'all' && catCount === 0) return null;
                  return (
                    <button key={cat}
                      onClick={() => setCategoryFilter(cat)}
                      className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-all"
                      style={{
                        background: categoryFilter === cat ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.03)',
                        borderColor: categoryFilter === cat ? 'rgba(99,102,241,0.4)' : 'rgba(255,255,255,0.08)',
                        color: categoryFilter === cat ? '#818cf8' : '#6b7280'
                      }}>
                      {cat === 'all' ? 'All' : categoryLabels[cat]} ({catCount})
                    </button>);

                })}
                <span className="ml-auto text-xs text-muted-foreground">
                  Click any issue to expand
                </span>
              </div>

              {/* Confidence legend */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-4 px-3 py-2 rounded-lg border"
                style={{ borderColor: 'rgba(99,102,241,0.1)', background: 'rgba(99,102,241,0.03)' }}>
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#64748b' }}>Data source:</span>
                <span className="flex items-center gap-1.5 text-xs"
                  style={{ color: '#10b981' }}>
                  <span className="font-bold">✓ Verified</span>
                  <span style={{ color: '#64748b' }}>= measured by Lighthouse / live probe</span>
                </span>
                <span className="flex items-center gap-1.5 text-xs"
                  style={{ color: '#818cf8' }}>
                  <span className="font-bold">~ Estimated</span>
                  <span style={{ color: '#64748b' }}>= derived from structural analysis</span>
                </span>
              </div>

              {/* Issue groups */}
              {issueFilter === 'all' && categoryFilter === 'all' ?
                <div className="space-y-6">
                  {criticalSignals.length > 0 &&
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <AlertCircle size={14} style={{ color: '#ef4444' }} />
                        <h2 className="text-sm font-bold text-foreground">Critical Issues</h2>
                        <span className="text-xs px-2 py-0.5 rounded-full font-bold"
                          style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
                          {criticalSignals.length}
                        </span>
                        <p className="text-xs text-muted-foreground ml-1">Highest priority — fix these first</p>
                      </div>
                      <div className="space-y-2">
                        {criticalSignals.map((s, i) => <IssueCard key={s.id} signal={s} index={i} isMobile={isMobile} fixed={fixedIds.has(s.id)} onToggleFixed={toggleFixed} />)}
                      </div>
                    </div>
                  }
                  {mediumSignals.length > 0 &&
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <AlertTriangle size={14} style={{ color: '#f59e0b' }} />
                        <h2 className="text-sm font-bold text-foreground">Medium Issues</h2>
                        <span className="text-xs px-2 py-0.5 rounded-full font-bold"
                          style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b' }}>
                          {mediumSignals.length}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {mediumSignals.map((s, i) => <IssueCard key={s.id} signal={s} index={i} isMobile={isMobile} fixed={fixedIds.has(s.id)} onToggleFixed={toggleFixed} />)}
                      </div>
                    </div>
                  }
                  {lowSignals.length > 0 &&
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <Info size={14} style={{ color: '#818cf8' }} />
                        <h2 className="text-sm font-bold text-foreground">Low Priority</h2>
                        <span className="text-xs px-2 py-0.5 rounded-full font-bold"
                          style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8' }}>
                          {lowSignals.length}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {lowSignals.map((s, i) => <IssueCard key={s.id} signal={s} index={i} isMobile={isMobile} fixed={fixedIds.has(s.id)} onToggleFixed={toggleFixed} />)}
                      </div>
                    </div>
                  }
                </div> :

                <div className="space-y-2">
                  {filteredSignals.length === 0 ?
                    <div className="text-center py-12">
                      <CheckCircle size={32} className="mx-auto mb-3" style={{ color: '#10b981' }} />
                      <p className="text-sm font-semibold text-foreground mb-1">No issues found</p>
                      <p className="text-xs text-muted-foreground">
                        {categoryFilter !== 'all' ?
                          `No ${issueFilter === 'all' ? '' : issueFilter + ' '}issues in the ${categoryLabels[categoryFilter]} category.` :
                          `No ${issueFilter} issues found — great news.`}
                      </p>
                    </div> :

                    filteredSignals.map((s, i) => <IssueCard key={s.id} signal={s} index={i} isMobile={isMobile} fixed={fixedIds.has(s.id)} onToggleFixed={toggleFixed} />)
                  }
                </div>
              }
            </motion.div>
          }

          {/* ══════════════════════════════════════════════════════════════════════
                                            TAB: RECOMMENDATIONS
                                         ══════════════════════════════════════════════════════════════════════ */}
          {activeTab === 'recommendations' &&
            <motion.div key="recs" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>

              {/* ── AI Ranking Logic Explainer ── */}
              <RankingLogicPanel recommendationCount={result.recommendations.length} />

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-3">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <BookOpen size={15} style={{ color: '#6366F1' }} />
                    <h2 className="text-base font-bold text-foreground">Action Plan</h2>
                    <span className="text-xs text-muted-foreground ml-1">Ranked by composite score</span>
                  </div>
                  {/* Verified vs AI label legend */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-4 px-3 py-2 rounded-lg border"
                    style={{ borderColor: 'rgba(99,102,241,0.1)', background: 'rgba(99,102,241,0.03)' }}>
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#64748b' }}>Labels:</span>
                    <span className="flex items-center gap-1.5 text-xs" style={{ color: '#10b981' }}>
                      <span className="font-bold">✓ Verified finding</span>
                      <span style={{ color: '#64748b' }}>= measured by Lighthouse / live probe</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-xs" style={{ color: '#a5b4fc' }}>
                      <span className="font-bold">✦ AI explanation</span>
                      <span style={{ color: '#64748b' }}>= plain-language fix generated by Gemini 2.5 Flash (fallback: GPT-4o Mini) — model shown per-signal below</span>
                    </span>
                  </div>
                  {result.recommendations.length === 0 ?
                    <div className="text-center py-16 rounded-2xl border"
                      style={{ borderColor: 'rgba(16,185,129,0.2)', background: 'rgba(16,185,129,0.03)' }}>
                      <CheckCircle size={32} className="mx-auto mb-3" style={{ color: '#10b981' }} />
                      <p className="text-sm font-bold text-foreground mb-1">No recommendations needed</p>
                      <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                        This site is already well-optimized. No high-priority improvements were identified.
                      </p>
                    </div> :
                    result.recommendations.map((rec, i) =>
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.35, delay: i * 0.06 }}
                        className="rounded-xl border p-5"
                        style={{ background: 'rgba(255,255,255,0.02)', borderColor: 'rgba(99,102,241,0.12)' }}>

                        <div className="flex items-start gap-4">
                          {/* Priority number */}
                          <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold"
                            style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(167,99,241,0.15))', color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)' }}>
                            {rec.priority}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                              <h3 className="text-sm font-bold text-foreground">{rec.title}</h3>
                              <span className="text-xs font-semibold px-2 py-0.5 rounded-full border"
                                style={{
                                  background: `${effortColors[rec.effort]}15`,
                                  color: effortColors[rec.effort],
                                  borderColor: `${effortColors[rec.effort]}30`
                                }}>
                                {rec.effort} effort
                              </span>
                              {/* Estimated score gain */}
                              <span className="text-xs font-bold px-2 py-0.5 rounded-full"
                                style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}>
                                {rec.estimatedImpact}
                              </span>
                            </div>
                            <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                              <span className="inline-flex items-center gap-1 mr-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded"
                                style={{ background: 'rgba(165,180,252,0.1)', color: '#a5b4fc', border: '1px solid rgba(165,180,252,0.2)' }}>
                                ✦ AI explanation
                              </span>
                              {rec.description}
                            </p>
                            {/* Impact bar */}
                            <div className="flex items-center gap-3 p-3 rounded-lg"
                              style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.1)' }}>
                              <TrendingUp size={12} style={{ color: '#6366F1', flexShrink: 0 }} />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-foreground mb-0.5">Expected Impact</p>
                                <p className="text-xs text-muted-foreground">{rec.estimatedImpact}</p>
                              </div>
                              <span className="text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0"
                                style={{ background: 'rgba(99,102,241,0.12)', color: '#818cf8' }}>
                                #{rec.priority} priority
                              </span>
                            </div>
                            {/* Ranking score breakdown */}
                            <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded"
                                style={{ background: 'rgba(255,255,255,0.03)', color: '#475569', border: '1px solid rgba(255,255,255,0.06)' }}>
                                Ranked by: severity × category ÷ effort
                              </span>
                              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded"
                                style={{
                                  background: rec.effort === 'Low' ? 'rgba(16,185,129,0.08)' : rec.effort === 'Medium' ? 'rgba(245,158,11,0.08)' : 'rgba(239,68,68,0.08)',
                                  color: effortColors[rec.effort],
                                  border: `1px solid ${effortColors[rec.effort]}20`
                                }}>
                                {rec.effort === 'Low' ? '÷1 quick win' : rec.effort === 'Medium' ? '÷1.6 planned' : '÷2.8 project'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                </div>
                <div className="space-y-4">
                  <div className="rounded-2xl border p-5"
                    style={{ background: 'rgba(99,102,241,0.04)', borderColor: 'rgba(99,102,241,0.15)' }}>
                    <h2 className="text-sm font-bold text-foreground mb-4 flex items-center gap-2">
                      <Target size={13} style={{ color: '#6366F1' }} />
                      Effort vs. Impact
                    </h2>
                    <div className="space-y-2">
                      {[
                        { effort: 'Low', label: 'Quick wins', desc: 'High impact, low effort — do these first', color: '#10b981' },
                        { effort: 'Medium', label: 'Planned work', desc: 'Schedule for next sprint', color: '#f59e0b' },
                        { effort: 'High', label: 'Major projects', desc: 'Requires dedicated time', color: '#ef4444' }].
                        map((e) => {
                          const count = result.recommendations.filter((r) => r.effort === e.effort).length;
                          return (
                            <div key={e.effort} className="flex items-center gap-3 p-3 rounded-lg"
                              style={{ background: `${e.color}08`, border: `1px solid ${e.color}20` }}>
                              <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-sm font-bold"
                                style={{ background: `${e.color}15`, color: e.color }}>
                                {count}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold" style={{ color: e.color }}>{e.label}</p>
                                <p className="text-xs text-muted-foreground">{e.desc}</p>
                              </div>
                            </div>);

                        })}
                    </div>
                  </div>

                  {/* CTA */}
                  <div className="rounded-2xl border p-5 relative overflow-hidden"
                    style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.1), rgba(167,99,241,0.06))', borderColor: 'rgba(99,102,241,0.25)' }}>
                    <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full"
                      style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.3), transparent)', filter: 'blur(16px)' }} />
                    <div className="relative z-10">
                      <p className="text-xs font-semibold mb-2" style={{ color: '#818cf8' }}>Skip the manual work</p>
                      <h2 className="text-sm font-bold text-foreground mb-2">Let us implement all {result.recommendations.length} recommendations</h2>
                      <p className="text-xs text-muted-foreground mb-1 leading-relaxed">
                        Every fix is applied for you — no developer, no guesswork.
                      </p>
                      <p className="text-xs mb-3" style={{ color: '#64748b' }}>
                        Typical turnaround: 3–5 business days
                      </p>
                      <motion.button onClick={() => setUpgradeOpen(true)}
                        whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white"
                        style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)' }}>
                        Get Your Site Rebuilt <Zap size={12} fill="white" />
                      </motion.button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          }

          {/* ══════════════════════════════════════════════════════════════════════
                                            TAB: METRICS
                                         ══════════════════════════════════════════════════════════════════════ */}
          {activeTab === 'metrics' &&
            <motion.div key="metrics" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
              <div className="space-y-6">
                {/* Lighthouse attribution badge */}
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <Gauge size={14} style={{ color: '#6366F1' }} />
                    Core Web Vitals
                  </h2>
                  {result.lighthouseAvailable ?
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border"
                      style={{ background: 'rgba(16,185,129,0.08)', borderColor: 'rgba(16,185,129,0.25)', color: '#10b981' }}>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block" />
                      Live Lighthouse + 18 evidence sources
                    </span> :

                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border"
                      style={{ background: 'rgba(99,102,241,0.06)', borderColor: 'rgba(99,102,241,0.2)', color: '#818cf8' }}>
                      <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: '#6366F1' }} />
                      Probe + 10 sources (Lighthouse unavailable)
                    </span>
                  }
                </div>

                {/* Web Vitals table */}
                <VitalsTable metrics={result.metrics} lighthouseAvailable={result.lighthouseAvailable ?? true} desktopChallenge={result.psiAccessChallenge?.desktop === 'unavailable'} />

                {/* ── Verify-yourself panel ──
                    The reviewer's #1 critique was "we have no way to know
                    these numbers are real". This panel hands the user the
                    exact two artifacts that prove they are: (a) the raw PSI
                    response we received, and (b) a one-click link to re-run
                    the same URL on Google's own pagespeed.web.dev.
                    Paid, signed audit reports do not get more falsifiable
                    than this — the numbers come from Google, and the user
                    can confirm that themselves in 10 seconds. */}
                {result.lighthouseAvailable && (
                  <div className="rounded-2xl border p-5"
                    style={{ borderColor: 'rgba(16,185,129,0.18)', background: 'rgba(16,185,129,0.03)' }}>
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center"
                        style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
                        <Shield size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-bold text-foreground mb-1">Verify these numbers yourself</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                          We don&apos;t make these scores up. Core Web Vitals come from Google&apos;s PageSpeed Insights API ({result.stability?.runCount ?? 5}-run median for stability), and every other check (accessibility, security headers, TLS, HTML standards, malware screen, carbon, tech stack) is independently verifiable on the source provider&apos;s own site — see the &ldquo;Verified by&rdquo; panel below for direct deep-links. You can confirm any number two ways:
                        </p>
                        <ol className="text-xs text-muted-foreground space-y-1.5 mb-4 ml-4 list-decimal">
                          <li><span className="text-foreground font-medium">Re-run on Google directly</span> — same URL, same Lighthouse engine, same numbers (accounting for normal run-to-run variance).</li>
                          <li><span className="text-foreground font-medium">Inspect the raw PSI response</span> — the exact JSON Google returned to us, unmodified.</li>
                        </ol>
                        <div className="flex flex-wrap gap-2">
                          <a
                            href={`https://pagespeed.web.dev/analysis?url=${encodeURIComponent(result.url)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors hover:bg-emerald-500/10"
                            style={{ background: 'rgba(16,185,129,0.08)', borderColor: 'rgba(16,185,129,0.3)', color: '#10b981' }}
                          >
                            <Globe size={11} />
                            Re-run on pagespeed.web.dev
                          </a>
                          {jobId && (
                            <a
                              href={`/api/audit/${encodeURIComponent(jobId)}/raw`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors hover:bg-indigo-500/10"
                              style={{ background: 'rgba(99,102,241,0.08)', borderColor: 'rgba(99,102,241,0.3)', color: '#818cf8' }}
                            >
                              <Code2 size={11} />
                              Download raw PSI JSON
                            </a>
                          )}
                          <a
                            href="/transparency"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors hover:bg-white/5"
                            style={{ background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.1)', color: '#94a3b8' }}
                          >
                            <BookOpen size={11} />
                            How we audit
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Security headers grade — third-party verifiable signal */}
                {result.securityGrade && (
                  <div>
                    <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                      <Shield size={14} style={{ color: '#6366F1' }} />
                      Security Headers Grade
                      <span className="text-[10px] font-normal" style={{ color: 'rgba(148,163,184,0.5)' }}>
                        — like securityheaders.com
                      </span>
                    </h2>
                    <SecurityGradeCard grade={result.securityGrade} />
                  </div>
                )}

                {/* Engine 7.0: Third-party verified sources panel */}
                {(result as AuditReport & { thirdPartyResults?: unknown[] }).thirdPartyResults &&
                  ((result as AuditReport & { thirdPartyResults?: unknown[] }).thirdPartyResults!.length > 0) && (
                    <>


                      <Suspense fallback={null}>
                        <ThirdPartySourcesPanel
                          results={(result as AuditReport & { thirdPartyResults?: unknown[] }).thirdPartyResults as Parameters<typeof ThirdPartySourcesPanel>[0]['results']}
                        />
                      </Suspense>
                    </>
                  )}

                {/* Extended metrics grid */}
                <div>
                  <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                    <BarChart3 size={14} style={{ color: '#6366F1' }} />
                    Additional Metrics
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {([
                      { label: 'Load Time', value: result.metrics.loadTime, sub: 'Total page load', icon: Clock, color: result.metrics.loadTimeRaw > 3 ? '#ef4444' : '#10b981' },
                      ...(result.metrics.pageSize != null ? [{ label: 'Page Size', value: result.metrics.pageSize, sub: 'Transfer size', icon: Activity, color: parseFloat(result.metrics.pageSize) > 2 ? '#f59e0b' : '#10b981' }] : []),
                      ...(result.metrics.requestCount != null ? [{ label: 'Requests', value: String(result.metrics.requestCount), sub: 'HTTP requests', icon: Globe, color: result.metrics.requestCount > 80 ? '#f59e0b' : '#10b981' }] : []),
                      { label: 'Issues', value: String(result.metrics.issueCount), sub: `${result.metrics.criticalCount} critical`, icon: AlertCircle, color: result.metrics.criticalCount > 0 ? '#ef4444' : '#10b981' }] as
                      Array<{ label: string; value: string; sub: string; icon: ElementType; color: string; }>).map((m) =>
                        <div key={m.label} className="rounded-xl border p-4"
                          style={{ background: 'rgba(255,255,255,0.02)', borderColor: 'rgba(99,102,241,0.1)' }}>
                          <m.icon size={14} className="mb-2" style={{ color: m.color }} />
                          <p className="text-xs text-muted-foreground mb-0.5">{m.sub}</p>
                          <p className="text-xl font-bold font-mono" style={{ color: m.color }}>{m.value}</p>
                          <p className="text-xs font-semibold text-foreground mt-0.5">{m.label}</p>
                        </div>
                      )}
                  </div>
                </div>

                {/* Category score breakdown */}
                <div>
                  <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                    <TrendingUp size={14} style={{ color: '#6366F1' }} />
                    Score Breakdown by Category
                  </h2>
                  <div className="rounded-2xl border overflow-hidden"
                    style={{ borderColor: 'rgba(99,102,241,0.15)', background: 'rgba(255,255,255,0.01)' }}>
                    {(['seo', 'performance', 'ux', 'design'] as const).map((cat, i) => {
                      const score = result.scores[cat];
                      const color = scoreColor(score);
                      const Icon = categoryIcons[cat] as ElementType;
                      return (
                        <div key={cat} className={`px-5 py-4 flex items-center gap-4 ${i > 0 ? 'border-t' : ''}`}
                          style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                            style={{ background: 'rgba(99,102,241,0.1)' }}>
                            <Icon size={14} style={{ color: '#818cf8' }} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="text-sm font-semibold text-foreground">{categoryLabels[cat]}</span>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold font-mono" style={{ color }}>{score}/100</span>
                                <span className="text-xs font-bold w-6 h-6 rounded flex items-center justify-center"
                                  style={{ background: `${gradeColor(result.grades[cat])}20`, color: gradeColor(result.grades[cat]) }}>
                                  {result.grades[cat]}
                                </span>
                              </div>
                            </div>
                            <div className="h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
                              <motion.div className="h-full rounded-full"
                                initial={{ width: 0 }}
                                animate={{ width: `${score}%` }}
                                transition={{ duration: 1.2, delay: i * 0.1, ease: 'easeOut' as const }}
                                style={{ background: `linear-gradient(90deg, ${color}80, ${color})` }} />
                            </div>
                            <p className="text-xs text-muted-foreground mt-1.5">{result.scoreDrivers[cat]}</p>
                          </div>
                        </div>);

                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          }

        </div>
      </motion.main>

      {/* ── Mobile bottom action bar (sm and below) — 3 focused actions ── */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-30 border-t px-3 pt-2.5 flex items-center gap-2"
        style={{
          background: 'rgba(8,11,17,0.98)',
          borderColor: 'rgba(255,255,255,0.08)',
          backdropFilter: 'blur(12px)',
          paddingBottom: 'max(10px, env(safe-area-inset-bottom))'
        }}>
        <button onClick={() => setShareOpen(true)}
          aria-label="Share this report"
          className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2.5 rounded-xl border justify-center"
          style={{ borderColor: 'rgba(255,255,255,0.12)', color: '#cbd5e1', background: 'rgba(255,255,255,0.04)' }}>
          <Share2 size={13} /> Share
        </button>
        {isUnlocked ? (
          <button onClick={handlePrint} disabled={printLoading || !printPortal} aria-label="Download PDF report"
            className="flex items-center gap-1.5 text-xs font-bold px-3 py-2.5 rounded-xl border flex-1 justify-center"
            style={{ borderColor: 'rgba(16,185,129,0.35)', color: '#10b981', background: 'rgba(16,185,129,0.08)' }}>
            <Download size={13} /> {printLoading ? 'Preparing…' : 'Download PDF'}
          </button>
        ) : (
          <button onClick={handleUnlockPro}
            aria-label="Unlock All Fixes + PDF"
            className="flex items-center gap-1.5 text-xs font-black px-3 py-2.5 rounded-xl text-white flex-1 justify-center whitespace-nowrap"
            style={{ background: 'linear-gradient(135deg, #00F2FE, #6366F1, #A855F7)' }}>
            Unlock All + PDF ($9) →
          </button>
        )}
        <button onClick={() => { setChatOpen(true); trackAIChatOpen(result?.domain ?? 'unknown'); }}
          aria-label="Ask AI about this report"
          className="flex items-center gap-1.5 text-xs font-bold px-3.5 py-2.5 rounded-xl text-white justify-center"
          style={{ background: 'rgba(99,102,241,0.18)', border: '1px solid rgba(99,102,241,0.4)' }}>
          <MessageSquare size={13} /> Ask AI
        </button>
      </div>

      {isLeadCaptureOpen && (
        <Suspense fallback={null}>
          <LeadCaptureModal open={true} url={result.url} onClose={() => setLeadCaptureOpen(false)} onSuccess={() => setLeadCaptureOpen(false)} />
        </Suspense>
      )}
    </>);

}
