/**
 * AuditScanOverlay — v4
 *
 * Full-screen premium loading experience shown while the Lighthouse audit runs.
 *
 * Features:
 *  - 8 granular real-time scan steps with live sub-messages that cycle
 *  - Segmented progress bar (0 → 100%) with animated fill + shimmer
 *  - "Engine online" badge with live elapsed timer
 *  - Rotating SEO insight cards (every 10s)
 *  - Long-wait notice after 40s
 *  - Cancel button (appears after 5s)
 *  - Smooth entrance / exit via AnimatePresence in parent
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Loader2, CheckCircle2, Zap, Globe, Search, BarChart2, FileText,
  X, Shield, Cpu, Database, Wifi, Code2, Mail,
} from 'lucide-react';
import ScanFindingsFeed from './ScanFindingsFeed';

/* ─── Phase definitions ────────────────────────────────────────────────────── */
export interface ScanPhase {
  id: string;
  label: string;
  sublabel: string;
  icon: React.ReactNode;
  progressStart: number;
  progressEnd: number;
  minDurationMs: number;
  /** Live sub-messages that cycle during this phase */
  liveMessages?: string[];
}

/** Smooth eased progress value — avoids jarring jumps */
function useSmoothedProgress(raw: number, duration = 0.6): number {
  const [smoothed, setSmoothed] = useState(raw);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<{ from: number; to: number; t0: number } | null>(null);

  useEffect(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    const from = smoothed;
    const to = raw;
    if (Math.abs(to - from) < 0.5) { setSmoothed(to); return; }
    startRef.current = { from, to, t0: performance.now() };

    function tick(now: number) {
      const s = startRef.current!;
      const t = Math.min((now - s.t0) / (duration * 1000), 1);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      setSmoothed(s.from + (s.to - s.from) * eased);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else { setSmoothed(s.to); rafRef.current = null; }
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current !== null) cancelAnimationFrame(rafRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [raw]);

  return smoothed;
}

export const SCAN_PHASES: ScanPhase[] = [
  {
    id: 'dns',
    label: 'Resolving DNS & opening connection',
    sublabel: 'Looking up nameservers, checking HTTPS certificate validity',
    icon: <Wifi size={13} />,
    progressStart: 0,
    progressEnd: 8,
    minDurationMs: 1200,
    liveMessages: [
      'Resolving DNS nameservers…',
      'Verifying TLS/SSL certificate…',
      'Measuring initial connection latency…',
    ],
  },
  {
    id: 'fetch',
    label: 'Fetching page & measuring server response',
    sublabel: 'Downloading HTML, measuring TTFB, following redirect chain',
    icon: <Globe size={13} />,
    progressStart: 8,
    progressEnd: 18,
    minDurationMs: 1800,
    liveMessages: [
      'Downloading page HTML…',
      'Measuring Time to First Byte (TTFB)…',
      'Detecting redirect chain length…',
      'Checking HTTP/2 or HTTP/3 support…',
    ],
  },
  {
    id: 'crawl',
    label: 'Parsing DOM structure & resource map',
    sublabel: 'Extracting headings, images, links, scripts, and stylesheets',
    icon: <Code2 size={13} />,
    progressStart: 18,
    progressEnd: 28,
    minDurationMs: 1600,
    liveMessages: [
      'Parsing heading hierarchy (H1–H6)…',
      'Auditing image alt text coverage…',
      'Mapping internal & external links…',
      'Detecting render-blocking resources…',
    ],
  },
  {
    id: 'robots',
    label: 'Checking robots.txt, sitemap & security headers',
    sublabel: 'Verifying crawlability, sitemap presence, and HTTP security headers',
    icon: <Shield size={13} />,
    progressStart: 28,
    progressEnd: 38,
    minDurationMs: 1400,
    liveMessages: [
      'Fetching /robots.txt…',
      'Checking /sitemap.xml…',
      'Auditing security headers (HSTS, CSP, X-Frame)…',
      'Verifying canonical URL configuration…',
    ],
  },
  {
    id: 'seo',
    label: 'Auditing SEO signals',
    sublabel: 'Meta tags, Open Graph, schema.org, canonicals, robots directives',
    icon: <Search size={13} />,
    progressStart: 38,
    progressEnd: 50,
    minDurationMs: 2000,
    liveMessages: [
      'Checking title tag length & keywords…',
      'Auditing meta description…',
      'Detecting Open Graph & Twitter Card tags…',
      'Checking JSON-LD structured data…',
      'Verifying canonical URL…',
    ],
  },
  {
    id: 'lighthouse',
    label: 'Running real Google Lighthouse via PageSpeed Insights API',
    sublabel: 'Full browser simulation · Core Web Vitals · LCP · FCP · TBT · CLS',
    icon: <Cpu size={13} />,
    progressStart: 50,
    progressEnd: 72,
    minDurationMs: 12000,
    liveMessages: [
      'Sending request to Google PageSpeed Insights API…',
      'Google is simulating a full browser load…',
      'Measuring Largest Contentful Paint (LCP)…',
      'Measuring First Contentful Paint (FCP)…',
      'Calculating Total Blocking Time (TBT)…',
      'Measuring Cumulative Layout Shift (CLS)…',
      'Running Lighthouse accessibility audit…',
      'Running Lighthouse SEO audit…',
      'Analysing JavaScript execution time…',
      'Checking image optimisation opportunities…',
    ],
  },
  {
    id: 'third-party',
    label: 'Querying 6 independent security & quality providers',
    sublabel: 'SSL Labs · Mozilla Observatory · Safe Browsing · W3C · axe-core · Website Carbon',
    icon: <Shield size={13} />,
    progressStart: 72,
    progressEnd: 82,
    minDurationMs: 5000,
    liveMessages: [
      'SSL Labs: grading TLS certificate & cipher suites…',
      'Mozilla Observatory: checking HTTP security headers…',
      'Google Safe Browsing: scanning for malware & phishing…',
      'W3C Validator: checking HTML conformance…',
      'axe-core: running WCAG 2.1 accessibility checks…',
      'Website Carbon: estimating CO₂ per page view…',
    ],
  },
  {
    id: 'analyze',
    label: 'Analysing signals & scoring all 6 categories',
    sublabel: 'SEO · Performance · Accessibility · UX · Design · Core Web Vitals',
    icon: <BarChart2 size={13} />,
    progressStart: 82,
    progressEnd: 93,
    minDurationMs: 4000,
    liveMessages: [
      'Weighing signal severity & category impact…',
      'Calculating per-category scores…',
      'Detecting score-dragging issues…',
      'Cross-referencing Lighthouse opportunities…',
    ],
  },
  {
    id: 'report',
    label: 'AI ranking fixes by impact × severity ÷ effort',
    sublabel: 'Prioritising quick wins · Building your ranked action plan',
    icon: <FileText size={13} />,
    progressStart: 93,
    progressEnd: 99,
    minDurationMs: 2000,
    liveMessages: [
      'Ranking fixes by composite impact score…',
      'Estimating effort per recommendation…',
      'Generating copy-paste code snippets…',
      'Finalising your audit report…',
    ],
  },
];

/* ─── SEO insight facts ─────────────────────────────────────────────────────── */
const FACTS = [
  { icon: '📊', text: 'A 1-second delay in load time reduces conversions by up to 7%. Every millisecond counts.' },
  { icon: '🔍', text: 'Google uses Core Web Vitals (LCP, INP, CLS) as a direct ranking signal since May 2021.' },
  { icon: '📱', text: '60% of all searches happen on mobile — we\'re testing your mobile score right now.' },
  { icon: '✍️', text: 'Pages with a proper meta description get 5.8% more clicks in search results on average.' },
  { icon: '🔒', text: 'HTTPS is a confirmed Google ranking factor. We\'re checking your security headers too.' },
  { icon: '⚡', text: 'Structured data (JSON-LD) can unlock rich snippets and star ratings in Google Search.' },
  { icon: '🏆', text: 'The #1 Google result gets 27.6% of all clicks. Position 2 gets 15.8%. Position matters.' },
  { icon: '🚀', text: 'Sites loading under 2 seconds have 15% lower bounce rates on average.' },
  { icon: '🖼️', text: 'Images without alt text are invisible to Google Image Search and screen readers.' },
  { icon: '🔗', text: 'A proper canonical URL prevents duplicate-content penalties across HTTP/HTTPS and www/non-www.' },
];

/* ─── Helpers ───────────────────────────────────────────────────────────────── */
function getActivePhaseIndex(progress: number): number {
  for (let i = SCAN_PHASES.length - 1; i >= 0; i--) {
    if (progress >= SCAN_PHASES[i]!.progressStart) return i;
  }
  return 0;
}

/* ─── Segmented progress bar ────────────────────────────────────────────────── */
function SegmentedProgressBar({ progress }: { progress: number }) {
  const smoothed = useSmoothedProgress(progress, 0.7);
  return (
    <div className="flex gap-0.5 w-full" role="progressbar" aria-label="Audit scan progress" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${Math.round(progress)}% complete`}>
      {SCAN_PHASES.map((phase, i) => {
        const segProgress = Math.min(
          Math.max((smoothed - phase.progressStart) / (phase.progressEnd - phase.progressStart), 0),
          1,
        );
        const done = smoothed >= phase.progressEnd;
        const active = smoothed >= phase.progressStart && !done;

        return (
          <div key={phase.id} className="flex-1 h-1 rounded-full overflow-hidden"
            style={{ background: 'rgba(255,255,255,0.05)' }}>
            <div
              className="h-full rounded-full relative overflow-hidden"
              style={{
                width: `${segProgress * 100}%`,
                background: done
                  ? 'linear-gradient(90deg, #10b981, #34d399)'
                  : active
                  ? 'linear-gradient(90deg, #6366F1, #a763f1)'
                  : 'transparent',
                boxShadow: active ? '0 0 6px rgba(99,102,241,0.7)' : done ? '0 0 4px rgba(16,185,129,0.4)' : 'none',
                transition: 'width 0.5s cubic-bezier(0.4,0,0.2,1), background 0.3s ease',
              }}
            >
              {active && (
                <motion.div
                  className="absolute inset-y-0 w-6"
                  style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.6), transparent)' }}
                  animate={{ x: ['-100%', '400%'] }}
                  transition={{ duration: 1.2, repeat: Infinity, ease: 'linear', repeatDelay: 0.3 }}
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Single phase row ──────────────────────────────────────────────────────── */
function PhaseRow({ phase, index, progress }: { phase: ScanPhase; index: number; progress: number }) {
  const done = progress >= phase.progressEnd;
  const active = progress >= phase.progressStart && !done;
  const [msgIdx, setMsgIdx] = useState(0);
  const [justDone, setJustDone] = useState(false);

  // Cycle live messages every 2s while active (slightly faster = more alive)
  useEffect(() => {
    if (!active || !phase.liveMessages?.length) return;
    const t = setInterval(() => {
      setMsgIdx(i => (i + 1) % (phase.liveMessages?.length ?? 1));
    }, 2000);
    return () => clearInterval(t);
  }, [active, phase.liveMessages]);

  // Reset message index when phase becomes active
  useEffect(() => {
    if (active) setMsgIdx(0);
  }, [active]);

  // Flash "just done" for 600ms when phase completes
  useEffect(() => {
    if (done) {
      setJustDone(true);
      const t = setTimeout(() => setJustDone(false), 600);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [done]);

  const liveMsg = active && phase.liveMessages?.length
    ? phase.liveMessages[msgIdx % phase.liveMessages.length]
    : null;

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04, duration: 0.25 }}
      className="flex items-start gap-2.5"
    >
      {/* Status dot */}
      <div className="mt-0.5 w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0"
        style={{
          background: done
            ? justDone ? 'rgba(16,185,129,0.3)' : 'rgba(16,185,129,0.15)'
            : active
            ? 'rgba(99,102,241,0.18)'
            : 'rgba(255,255,255,0.03)',
          border: `1px solid ${done ? 'rgba(16,185,129,0.45)' : active ? 'rgba(99,102,241,0.55)' : 'rgba(255,255,255,0.07)'}`,
          boxShadow: active ? '0 0 8px rgba(99,102,241,0.4)' : justDone ? '0 0 10px rgba(16,185,129,0.6)' : 'none',
          transition: 'all 0.3s ease',
        }}>
        {done ? (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 22 }}
          >
            <CheckCircle2 size={9} style={{ color: '#10b981' }} />
          </motion.div>
        ) : active ? (
          <motion.div
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: '#818cf8', boxShadow: '0 0 5px #6366F1' }}
            animate={{ opacity: [1, 0.3, 1], scale: [1, 1.3, 1] }}
            transition={{ duration: 0.8, repeat: Infinity }}
          />
        ) : (
          <div className="w-1 h-1 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }} />
        )}
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className="text-[12px] font-semibold leading-tight"
            style={{
              color: done ? 'rgba(148,163,184,0.4)' : active ? '#e2e8f0' : 'rgba(148,163,184,0.22)',
              transition: 'color 0.3s ease',
            }}
          >
            {phase.label}
          </span>
          {active && (
            <motion.span
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-[9px] font-mono px-1.5 py-0.5 rounded"
              style={{ background: 'rgba(99,102,241,0.12)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.2)' }}
            >
              running
            </motion.span>
          )}
          {done && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-[9px] font-mono"
              style={{ color: 'rgba(16,185,129,0.45)' }}
            >
              ✓ done
            </motion.span>
          )}
        </div>

        {/* Live cycling sub-message */}
        {active && liveMsg && (
          <AnimatePresence mode="wait">
            <motion.p
              key={liveMsg}
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.25 }}
              className="text-[10px] mt-0.5 font-mono leading-snug"
              style={{ color: 'rgba(99,102,241,0.6)' }}
            >
              {liveMsg}
            </motion.p>
          </AnimatePresence>
        )}
        {/* Static sublabel when not active */}
        {!active && !done && (
          <p className="text-[10px] mt-0.5 leading-snug" style={{ color: 'rgba(148,163,184,0.18)' }}>
            {phase.sublabel}
          </p>
        )}
      </div>

      {/* Phase icon */}
      <div className="flex-shrink-0 mt-0.5"
        style={{ color: done ? 'rgba(16,185,129,0.35)' : active ? '#818cf8' : 'rgba(148,163,184,0.12)', transition: 'color 0.3s' }}>
        {phase.icon}
      </div>
    </motion.div>
  );
}

/* ─── Main component ────────────────────────────────────────────────────────── */

interface AuditScanOverlayProps {
  url: string;
  progress: number;        // 0–100
  elapsedSec: number;
  onCancel: () => void;
  /** Optional: called when user submits "email me when done" */
  onEmailCapture?: (email: string, optInTips: boolean) => void;
}

export default function AuditScanOverlay({ url, progress, elapsedSec, onCancel, onEmailCapture }: AuditScanOverlayProps) {
  const smoothedProgress = useSmoothedProgress(progress, 0.8);
  const activePhaseIdx = getActivePhaseIndex(Math.round(smoothedProgress));
  const factIdx = Math.floor(elapsedSec / 10) % FACTS.length;
  const displayUrl = url.replace(/^https?:\/\//, '').replace(/\/$/, '') || 'yourwebsite.com';
  const hostname = displayUrl.split('/')[0] ?? displayUrl;
  const faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=32`;

  // Email capture state
  const [emailValue, setEmailValue] = useState('');
  const [emailSubmitted, setEmailSubmitted] = useState(false);
  const [optInTips, setOptInTips] = useState(true);
  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = emailValue.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return;
    onEmailCapture?.(trimmed, optInTips);
    setEmailSubmitted(true);
  };

  // Detect slow connection (best-effort; not all browsers expose it)
  const [slowConnection, setSlowConnection] = useState(false);
  useEffect(() => {
    type NetInfo = { effectiveType?: string };
    const conn = (navigator as Navigator & { connection?: NetInfo }).connection;
    const effective = conn?.effectiveType ?? '';
    if (effective === 'slow-2g' || effective === '2g' || effective === '3g') {
      setSlowConnection(true);
    }
  }, []);

  // Mobile detection — collapse phase list on small screens
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);
  const [phasesExpanded, setPhasesExpanded] = useState(false);

  // Elapsed time label — show minutes once past 60s
  const elapsedLabel = elapsedSec < 60
    ? `${elapsedSec}s`
    : `${Math.floor(elapsedSec / 60)}m ${elapsedSec % 60}s`;

  // Estimated time remaining — rough heuristic based on progress
  const estRemaining = smoothedProgress > 5 && smoothedProgress < 98
    ? Math.max(Math.round((100 - smoothedProgress) / smoothedProgress * elapsedSec), 3)
    : null;

  // Scroll phases list so active phase is always visible
  const listRef = useRef<HTMLDivElement>(null);
  const activeRowRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (activeRowRef.current && listRef.current) {
      activeRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activePhaseIdx]);

  // On mobile, only show last 3 phases (active + 2 prior) unless expanded
  const displayedPhases = isMobile && !phasesExpanded
    ? SCAN_PHASES.map((p, i) => ({ ...p, _origIdx: i })).filter((_, i) => i >= Math.max(0, activePhaseIdx - 1) && i <= activePhaseIdx + 1)
    : SCAN_PHASES.map((p, i) => ({ ...p, _origIdx: i }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -10, scale: 0.97 }}
      transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
      className="w-full rounded-2xl overflow-hidden"
      style={{
        background: 'rgba(8,10,22,0.99)',
        border: '1px solid rgba(99,102,241,0.22)',
        boxShadow: '0 0 0 1px rgba(99,102,241,0.07), 0 32px 80px rgba(0,0,0,0.75), 0 0 60px rgba(99,102,241,0.05)',
        maxWidth: 560,
        margin: '0 auto',
      }}
    >
      {/* ── Top progress bar ── */}
      <div className="px-5 pt-4 pb-0">
        <SegmentedProgressBar progress={Math.round(smoothedProgress)} />
      </div>

      {/* ── Screen-reader live region — announces phase changes ── */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {SCAN_PHASES[activePhaseIdx]?.label
          ? `Scanning: ${SCAN_PHASES[activePhaseIdx].label}, ${Math.round(smoothedProgress)}% complete`
          : `Scanning, ${Math.round(smoothedProgress)}% complete`}
      </div>

      <div className="p-5 pt-3.5">

        {/* ── Header row ── */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Favicon chip with overlaid spinner */}
            <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 relative"
              style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.22)' }}>
              <img
                src={faviconUrl}
                alt=""
                width={16}
                height={16}
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                className="rounded-sm"
                style={{ opacity: 0.85 }}
              />
              <Loader2 size={10} className="animate-spin absolute -bottom-0.5 -right-0.5 rounded-full p-px" style={{ color: '#818cf8', background: 'rgba(8,10,22,0.95)' }} />
            </div>

            <div className="min-w-0">
              <AnimatePresence mode="wait">
                <motion.p
                  key={activePhaseIdx}
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 3 }}
                  transition={{ duration: 0.18 }}
                  className="text-[13px] font-bold leading-tight"
                  style={{ color: '#e2e8f0' }}
                >
                  {SCAN_PHASES[activePhaseIdx]?.label ?? 'Analysing…'}
                </motion.p>
              </AnimatePresence>
              <p className="text-[10px] font-mono mt-0.5 truncate" style={{ color: '#6366F1', maxWidth: 240 }}>
                {displayUrl}
              </p>
            </div>
          </div>

          {/* Right: Engine badge + elapsed */}
          <div className="flex flex-col items-end gap-1 flex-shrink-0">
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-full"
              style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.22)' }}>
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                  style={{ background: '#10b981' }} />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5" style={{ background: '#10b981' }} />
              </span>
              <span className="text-[9px] font-semibold" style={{ color: '#6ee7b7' }}>Engine online</span>
            </div>
            {elapsedSec >= 2 && (
              <span className="text-[9px] font-mono tabular-nums" style={{ color: 'rgba(148,163,184,0.28)' }}>
                {elapsedLabel} elapsed
              </span>
            )}
          </div>
        </div>

        {/* ── Progress % + step counter + ETA ── */}
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] font-mono" style={{ color: 'rgba(148,163,184,0.3)' }}>
            Step {activePhaseIdx + 1} of {SCAN_PHASES.length}
            {estRemaining !== null && estRemaining < 120 && (
              <> · ~{estRemaining < 60 ? `${estRemaining}s` : `${Math.ceil(estRemaining / 60)}m`} left</>
            )}
          </span>
          <motion.span
            key={Math.floor(smoothedProgress)}
            initial={{ opacity: 0.6, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.15 }}
            className="text-[12px] font-black tabular-nums"
            style={{ color: '#818cf8', fontFamily: 'var(--font-mono)' }}
          >
            {Math.round(smoothedProgress)}%
          </motion.span>
        </div>

        {/* ── Phase steps list ── */}
        <div
          ref={listRef}
          className="space-y-2 mb-4 py-3 px-3 rounded-xl overflow-y-auto"
          style={{
            background: 'rgba(255,255,255,0.015)',
            border: '1px solid rgba(255,255,255,0.04)',
            maxHeight: isMobile && !phasesExpanded ? 130 : 280,
            scrollbarWidth: 'none',
          }}
        >
          {displayedPhases.map((phase) => {
            const i = (phase as typeof phase & { _origIdx: number })._origIdx;
            return (
              <div key={phase.id} ref={i === activePhaseIdx ? activeRowRef : undefined}>
                <PhaseRow phase={phase} index={i} progress={Math.round(smoothedProgress)} />
              </div>
            );
          })}
          {isMobile && !phasesExpanded && SCAN_PHASES.length > displayedPhases.length && (
            <button
              onClick={() => setPhasesExpanded(true)}
              className="w-full mt-1 py-1.5 rounded-lg text-[10px] font-medium"
              style={{ background: 'rgba(99,102,241,0.05)', color: '#818cf8', border: '1px dashed rgba(99,102,241,0.2)' }}
            >
              Show all {SCAN_PHASES.length} steps
            </button>
          )}
        </div>

        {/* ── Live findings ticker — concrete proof-of-work ── */}
        {elapsedSec >= 2 && (
          <div className="mb-3">
            <ScanFindingsFeed elapsedSec={elapsedSec} url={url} />
          </div>
        )}

        {/* ── Slow connection notice ── */}
        <AnimatePresence>
          {slowConnection && elapsedSec >= 8 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-3"
            >
              <div className="px-3 py-2 rounded-xl flex items-center gap-2"
                style={{ background: 'rgba(245,158,11,0.05)', border: '1px solid rgba(245,158,11,0.18)' }}>
                <Wifi size={10} style={{ color: '#f59e0b', flexShrink: 0 }} />
                <span className="text-[10px]" style={{ color: '#fbbf24' }}>
                  Slow network detected — give us up to 5 min for a complete report.
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Insight card — rotates every 10s ── */}
        <AnimatePresence mode="wait">
          {elapsedSec >= 4 && (
            <motion.div
              key={factIdx}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28 }}
              className="overflow-hidden mb-3"
            >
              <div className="px-3.5 py-2.5 rounded-xl flex items-start gap-2.5"
                style={{ background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.1)' }}>
                <span className="text-sm leading-none flex-shrink-0 mt-0.5">
                  {FACTS[factIdx]?.icon}
                </span>
                <p className="text-[10px] leading-relaxed" style={{ color: '#818cf8' }}>
                  {FACTS[factIdx]?.text}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Long-wait notice — tiered messages ── */}
        <AnimatePresence>
          {elapsedSec >= 40 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-3"
            >
              <div className="px-3 py-2.5 rounded-xl flex items-center gap-2"
                style={{ background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.15)' }}>
                <Database size={10} style={{ color: '#10b981', flexShrink: 0 }} />
                <span className="text-[10px]" style={{ color: '#6ee7b7' }}>
                  {elapsedSec >= 90
                    ? 'Large or complex site — Google is running a thorough browser simulation. Real data is worth the wait.'
                    : 'Complex site — Google is running a full browser simulation. Real data is worth the wait.'}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Email-when-done capture — appears after 60s ── */}
        <AnimatePresence>
          {elapsedSec >= 60 && onEmailCapture && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden mb-3"
            >
              {emailSubmitted ? (
                <div className="px-3 py-2 rounded-xl flex items-center gap-2"
                  style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)' }}>
                  <CheckCircle2 size={11} style={{ color: '#10b981', flexShrink: 0 }} />
                  <span className="text-[10px]" style={{ color: '#6ee7b7' }}>
                    We'll email your report the moment it's ready.
                  </span>
                </div>
              ) : (
                <form onSubmit={handleEmailSubmit}
                  className="px-3 py-2.5 rounded-xl"
                  style={{ background: 'rgba(99,102,241,0.04)', border: '1px solid rgba(99,102,241,0.15)' }}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Mail size={10} style={{ color: '#818cf8' }} />
                    <span className="text-[10px] font-semibold" style={{ color: '#c7d2fe' }}>
                      Don't want to wait? Email me when it's done
                    </span>
                  </div>
                  <div className="flex gap-1.5 mt-2">
                    <input
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={emailValue}
                      onChange={(e) => setEmailValue(e.target.value)}
                      aria-label="Email address to notify when audit is complete"
                      className="flex-1 px-2.5 py-1.5 rounded-md text-[11px] font-mono outline-none"
                      style={{
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid rgba(99,102,241,0.2)',
                        color: '#e2e8f0',
                      }}
                    />
                    <button type="submit"
                      className="px-3 py-1.5 rounded-md text-[10px] font-bold transition-colors"
                      style={{ background: '#6366F1', color: '#fff' }}>
                      Notify me
                    </button>
                  </div>
                  <label className="flex items-start gap-1.5 mt-2 cursor-pointer">
                    <div className="pt-0.5">
                      <input 
                        type="checkbox" 
                        checked={optInTips}
                        onChange={(e) => setOptInTips(e.target.checked)}
                        className="w-3 h-3 rounded border-slate-700 bg-slate-900/50 text-indigo-500 focus:ring-indigo-500/50"
                      />
                    </div>
                    <span className="text-[9px] text-slate-400 leading-tight">
                      Send me weekly optimization tips and exclusive offers (unsubscribe anytime).
                    </span>
                  </label>
                </form>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Cancel button — appears after 5s ── */}
        <AnimatePresence>
          {elapsedSec >= 5 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="pt-2.5 border-t flex justify-center gap-4"
              style={{ borderColor: 'rgba(255,255,255,0.04)' }}
            >
              <button
                aria-label="Cancel the current scan"
                onClick={onCancel}
                className="flex items-center gap-1.5 text-[10px] font-medium transition-colors hover:text-white"
                style={{ color: 'rgba(100,116,139,0.45)' }}
              >
                <X size={9} />
                Cancel scan
              </button>
              <span style={{ color: 'rgba(100,116,139,0.2)' }} className="text-[10px]">·</span>
              <button
                aria-label="Cancel and audit a different URL"
                onClick={onCancel}
                className="flex items-center gap-1.5 text-[10px] font-medium transition-colors hover:text-white"
                style={{ color: 'rgba(129,140,248,0.55)' }}
              >
                Try a different URL
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

/* ─── Scan Complete Screen ──────────────────────────────────────────────────── */

interface AuditCompleteScreenProps {
  url: string;
}

export function AuditCompleteScreen({ url }: AuditCompleteScreenProps) {
  const displayUrl = url.replace(/^https?:\/\//, '').replace(/\/$/, '') || 'yourwebsite.com';

  return (
    <motion.div
      key="complete-screen"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.06 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="absolute inset-0 flex items-center justify-center"
    >
      {/* Radial burst */}
      <motion.div
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: [0, 0.25, 0] }}
        transition={{ duration: 1.4, ease: 'easeOut' as const }}
        className="absolute w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.3) 0%, transparent 70%)' }}
      />

      <div className="relative z-10 flex flex-col items-center gap-4 text-center px-8">
        {/* Checkmark */}
        <motion.div
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 280, damping: 20, delay: 0.1 }}
          className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{
            background: 'rgba(16,185,129,0.15)',
            border: '2px solid rgba(16,185,129,0.5)',
            boxShadow: '0 0 40px rgba(16,185,129,0.4)',
          }}
        >
          <CheckCircle2 size={30} style={{ color: '#10b981' }} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.4 }}
        >
          <h2 className="text-xl font-bold text-white mb-1">Audit Complete</h2>
          <p className="text-[11px] font-mono" style={{ color: '#6366F1' }}>{displayUrl}</p>
          <p className="text-sm mt-1.5" style={{ color: 'rgba(148,163,184,0.6)' }}>
            Loading your full report…
          </p>
        </motion.div>

        {/* Animated dots */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="flex items-center gap-1.5"
        >
          {[0, 1, 2].map(i => (
            <motion.div
              key={i}
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: '#10b981' }}
              animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
              transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.18 }}
            />
          ))}
        </motion.div>

        {/* Engine badge */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full"
          style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.22)' }}>
          <Zap size={10} style={{ color: '#10b981' }} />
          <span className="text-[10px] font-semibold" style={{ color: '#6ee7b7' }}>
            Lighthouse + 23 verified sources · cross-checked in real time
          </span>
        </div>
      </div>
    </motion.div>
  );
}
