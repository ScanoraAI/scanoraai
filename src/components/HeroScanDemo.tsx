/**
 * HeroScanDemo
 * Animated "live scan" walkthrough panel for the hero section.
 * Plays through a realistic audit sequence: DNS → HTTP → Lighthouse → AI analysis → results.
 * Loops automatically. No external dependencies beyond motion/react + lucide-react.
 */

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Wifi, Shield, Zap, Search, BarChart3, CheckCircle2,
  AlertTriangle, XCircle, RefreshCw, TrendingUp,
} from 'lucide-react';

// ─── Scan phases ────────────────────────────────────────────────────────────

interface Phase {
  id: string;
  label: string;
  detail: string;
  icon: React.ElementType;
  durationMs: number;
  color: string;
}

const PHASES: Phase[] = [
  { id: 'dns',        label: 'DNS & connectivity',     detail: 'Resolving sunridge-realty.com…',          icon: Wifi,       durationMs: 900,  color: '#67e8f9' },
  { id: 'http',       label: 'HTTP headers & security', detail: 'Checking HTTPS, HSTS, CSP headers…',     icon: Shield,     durationMs: 1100, color: '#a5b4fc' },
  { id: 'lighthouse', label: 'Google Lighthouse',       detail: 'Running real PageSpeed Insights scan…',  icon: Zap,        durationMs: 2200, color: '#6366F1' },
  { id: 'seo',        label: 'SEO signals',             detail: 'Crawling meta, schema, canonicals…',     icon: Search,     durationMs: 1000, color: '#c084fc' },
  { id: 'ux',         label: 'UX & accessibility',      detail: 'WCAG contrast, tap targets, ARIA…',      icon: BarChart3,  durationMs: 900,  color: '#f0abfc' },
  { id: 'ai',         label: 'AI ranking issues',       detail: 'Prioritising 14 fixes by revenue impact…', icon: TrendingUp, durationMs: 1400, color: '#f59e0b' },
];

const TOTAL_SCAN_MS = PHASES.reduce((s, p) => s + p.durationMs, 0); // ~7.5 s
const RESULTS_HOLD_MS = 5000;
const LOOP_PAUSE_MS   = 1200;

// ─── Result issues ───────────────────────────────────────────────────────────

const ISSUES = [
  { sev: 'critical', label: 'Render-blocking JS delays LCP by 3.8 s — 68% of visitors bounce', impact: '+22 pts' },
  { sev: 'critical', label: 'No meta description — page invisible to Google search results',     impact: '+14 pts' },
  { sev: 'high',     label: 'Images uncompressed — 5.2 MB payload, 7× over budget',             impact: '+11 pts' },
  { sev: 'high',     label: 'Missing mobile viewport meta — layout broken on 60% of devices',   impact: '+9 pts'  },
  { sev: 'medium',   label: 'No structured data — Google can\'t verify business info',           impact: '+6 pts'  },
  { sev: 'medium',   label: 'Colour contrast fails WCAG AA on 6 interactive elements',           impact: '+5 pts'  },
] as const;

const SEV_COLOR: Record<string, string> = {
  critical: '#ef4444',
  high:     '#f97316',
  medium:   '#eab308',
};

const SCORES = [
  { label: 'Performance', before: 24, after: 97, color: '#6366F1' },
  { label: 'SEO',         before: 31, after: 98, color: '#a763f1' },
  { label: 'Accessibility',before: 54, after: 96, color: '#10b981' },
  { label: 'Mobile',      before: 28, after: 99, color: '#f59e0b' },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function ScoreRing({ value, color, size = 44 }: { value: number; color: string; size?: number }) {
  const r = (size - 6) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (value / 100) * circ;
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={3} />
      <motion.circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke={color} strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray={circ}
        // SSR-correct: ship the final offset in the static attribute so no-JS
        // visitors and crawlers see the real ring fill, not 0%.
        strokeDashoffset={circ - dash}
        initial={{ strokeDashoffset: circ }}
        animate={{ strokeDashoffset: circ - dash }}
        transition={{ duration: 1.2, ease: 'easeOut' as const, delay: 0.2 }}
      />
    </svg>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function HeroScanDemo() {
  const [phaseIdx, setPhaseIdx]     = useState(-1);   // -1 = idle/intro
  const [done, setDone]             = useState(false);
  const [progress, setProgress]     = useState(0);    // 0-100 overall
  const [phaseProgress, setPhaseProgress] = useState(0); // 0-100 within phase
  const [loopCount, setLoopCount]   = useState(0);
  const rafRef  = useRef<number | null>(null);

  // ── Drive the scan timeline ──────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    async function runLoop() {
      while (!cancelled) {
        // Brief intro pause
        setPhaseIdx(-1);
        setDone(false);
        setProgress(0);
        setPhaseProgress(0);
        await sleep(LOOP_PAUSE_MS);
        if (cancelled) break;

        // Run each phase
        let elapsed = 0;
        for (let i = 0; i < PHASES.length; i++) {
          if (cancelled) break;
          setPhaseIdx(i);
          setPhaseProgress(0);
          const ph = PHASES[i]!;
          await animatePhase(ph.durationMs, (frac) => {
            if (!cancelled) {
              setPhaseProgress(Math.round(frac * 100));
              setProgress(Math.round(((elapsed + frac * ph.durationMs) / TOTAL_SCAN_MS) * 100));
            }
          });
          elapsed += ph.durationMs;
          if (!cancelled) setProgress(Math.round((elapsed / TOTAL_SCAN_MS) * 100));
        }

        if (cancelled) break;
        setDone(true);
        setPhaseIdx(PHASES.length); // "complete" sentinel
        await sleep(RESULTS_HOLD_MS);
        if (!cancelled) setLoopCount(c => c + 1);
      }
    }

    runLoop();
    return () => { cancelled = true; if (rafRef.current) cancelAnimationFrame(rafRef.current); };
   
  }, []);

  const scanning = phaseIdx >= 0 && phaseIdx < PHASES.length;
  const currentPhase = scanning ? PHASES[phaseIdx] : null;

  return (
    <div
      className="w-full rounded-2xl overflow-hidden relative select-none"
      style={{
        background: '#0a0b14',
        border: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 40px 120px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04), 0 0 80px rgba(99,102,241,0.08)',
        minHeight: 420,
      }}
    >
      {/* ── Browser chrome ── */}
      <div className="flex items-center justify-between px-4 py-3"
        style={{ background: '#080910', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#ff5f57' }} />
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#febc2e' }} />
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#28c840' }} />
        </div>
        {/* URL bar */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] flex-1 mx-4"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', color: 'rgba(148,163,184,0.6)', maxWidth: 280 }}>
          <Shield size={9} style={{ color: '#10b981', flexShrink: 0 }} />
          <span className="truncate">scanoraai.com/audit?site=acmeconsulting.com</span>
        </div>
        {/* Live badge */}
        <div className="flex items-center gap-1.5">
          <motion.div
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: scanning ? '#10b981' : done ? '#6366F1' : '#64748b' }}
            animate={scanning ? { opacity: [1, 0.3, 1], scale: [1, 1.4, 1] } : {}}
            transition={{ duration: 1.2, repeat: Infinity }}
          />
          <span className="text-[10px] font-semibold"
            style={{ color: scanning ? '#10b981' : done ? '#a5b4fc' : '#64748b' }}>
            {scanning ? 'Scanning…' : done ? 'Complete' : 'Ready'}
          </span>
        </div>
      </div>

      {/* ── Overall progress bar ── */}
      <div className="h-0.5 w-full" style={{ background: 'rgba(255,255,255,0.04)' }}>
        <motion.div
          className="h-full"
          style={{ background: 'linear-gradient(90deg, #6366F1, #a763f1, #00e5ff)' }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3, ease: 'easeOut' as const }}
        />
      </div>

      {/* ── Body ── */}
      <div className="p-5">
        <AnimatePresence mode="wait">

          {/* ── SCANNING STATE ── */}
          {(phaseIdx >= 0 && !done) && (
            <motion.div
              key={`scan-${loopCount}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              {/* Phase rows */}
              <div className="flex flex-col gap-2 mb-5">
                {PHASES.map((ph, i) => {
                  const state = i < phaseIdx ? 'done' : i === phaseIdx ? 'active' : 'pending';
                  const Icon = ph.icon;
                  return (
                    <motion.div
                      key={ph.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: state === 'pending' ? 0.35 : 1, x: 0 }}
                      transition={{ duration: 0.25, delay: i * 0.04 }}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
                      style={{
                        background: state === 'active'
                          ? `${ph.color}0d`
                          : state === 'done'
                          ? 'rgba(16,185,129,0.04)'
                          : 'transparent',
                        border: state === 'active'
                          ? `1px solid ${ph.color}25`
                          : '1px solid transparent',
                        transition: 'background 0.3s, border-color 0.3s',
                      }}
                    >
                      {/* Icon / spinner / check */}
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{
                          background: state === 'done'
                            ? 'rgba(16,185,129,0.12)'
                            : state === 'active'
                            ? `${ph.color}15`
                            : 'rgba(255,255,255,0.03)',
                        }}>
                        {state === 'done' ? (
                          <CheckCircle2 size={13} style={{ color: '#10b981' }} />
                        ) : state === 'active' ? (
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: 'linear' as const }}
                          >
                            <RefreshCw size={12} style={{ color: ph.color }} />
                          </motion.div>
                        ) : (
                          <Icon size={12} style={{ color: 'rgba(148,163,184,0.3)' }} />
                        )}
                      </div>

                      {/* Label + detail */}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold leading-none mb-0.5"
                          style={{ color: state === 'done' ? '#94a3b8' : state === 'active' ? '#e2e8f0' : '#475569' }}>
                          {ph.label}
                        </p>
                        {state === 'active' && (
                          <motion.p
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                            className="text-[10px] truncate"
                            style={{ color: ph.color, opacity: 0.75 }}
                          >
                            {ph.detail}
                          </motion.p>
                        )}
                        {state === 'done' && (
                          <p className="text-[10px]" style={{ color: 'rgba(16,185,129,0.5)' }}>Done</p>
                        )}
                      </div>

                      {/* Phase progress bar (active only) */}
                      {state === 'active' && (
                        <div className="w-16 h-1 rounded-full overflow-hidden flex-shrink-0"
                          style={{ background: 'rgba(255,255,255,0.06)' }}>
                          <motion.div
                            className="h-full rounded-full"
                            style={{ background: ph.color }}
                            animate={{ width: `${phaseProgress}%` }}
                            transition={{ duration: 0.15, ease: 'linear' as const }}
                          />
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>

              {/* Scanning footer */}
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px]" style={{ color: '#475569' }}>
                  {currentPhase ? currentPhase.detail : 'Initialising…'}
                </span>
                <span className="text-[11px] font-bold tabular-nums" style={{ color: '#6366F1' }}>
                  {progress}%
                </span>
              </div>
            </motion.div>
          )}

          {/* ── RESULTS STATE ── */}
          {done && (
            <motion.div
              key={`results-${loopCount}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.4, ease: 'easeOut' as const }}
            >
              {/* Score rings row */}
              <div className="grid grid-cols-4 gap-2 mb-5">
                {SCORES.map((s, i) => (
                  <motion.div
                    key={s.label}
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35, delay: i * 0.08 }}
                    className="flex flex-col items-center gap-1.5 py-3 rounded-xl"
                    style={{ background: `${s.color}08`, border: `1px solid ${s.color}18` }}
                  >
                    <div className="relative">
                      <ScoreRing value={s.after} color={s.color} size={44} />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-[13px] font-black" style={{ color: s.color }}>{s.after}</span>
                      </div>
                    </div>
                    <span className="text-[9px] font-semibold text-center leading-tight"
                      style={{ color: 'rgba(148,163,184,0.55)' }}>
                      {s.label}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="text-[9px] line-through" style={{ color: '#ef4444', opacity: 0.6 }}>{s.before}</span>
                      <span className="text-[9px]" style={{ color: '#10b981' }}>→ {s.after}</span>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Issues list */}
              <div className="flex flex-col gap-1.5 mb-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#475569' }}>
                    Issues found &amp; ranked by impact
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{ background: 'rgba(239,68,68,0.1)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>
                    {ISSUES.length} issues
                  </span>
                </div>
                {ISSUES.map((issue, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25, delay: 0.3 + i * 0.07 }}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg"
                    style={{
                      background: `${SEV_COLOR[issue.sev]}06`,
                      border: `1px solid ${SEV_COLOR[issue.sev]}18`,
                    }}
                  >
                    {issue.sev === 'critical'
                      ? <XCircle size={11} style={{ color: SEV_COLOR[issue.sev], flexShrink: 0 }} />
                      : issue.sev === 'high'
                      ? <AlertTriangle size={11} style={{ color: SEV_COLOR[issue.sev], flexShrink: 0 }} />
                      : <AlertTriangle size={11} style={{ color: SEV_COLOR[issue.sev], flexShrink: 0, opacity: 0.7 }} />
                    }
                    <span className="text-[11px] flex-1 leading-tight" style={{ color: 'rgba(203,213,225,0.75)' }}>
                      {issue.label}
                    </span>
                    <span className="text-[10px] font-bold flex-shrink-0"
                      style={{ color: '#10b981' }}>
                      {issue.impact}
                    </span>
                  </motion.div>
                ))}
              </div>

              {/* Footer */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.9 }}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl"
                style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.15)' }}
              >
                <div className="flex items-center gap-2">
                  <Zap size={12} style={{ color: '#6366F1' }} />
                  <span className="text-[11px] font-semibold" style={{ color: '#a5b4fc' }}>
                    AI fix plan ready — 18 verified sources, free forever
                  </span>
                </div>
                <motion.div
                  animate={{ opacity: [1, 0.4, 1] }}
                  transition={{ duration: 1.8, repeat: Infinity }}
                  className="text-[10px] font-bold"
                  style={{ color: '#6366F1' }}
                >
                  Looping…
                </motion.div>
              </motion.div>
            </motion.div>
          )}

          {/* ── IDLE STATE ── */}
          {phaseIdx === -1 && !done && (
            <motion.div
              key={`idle-${loopCount}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-12 gap-4"
            >
              <motion.div
                animate={{ scale: [1, 1.08, 1], opacity: [0.6, 1, 0.6] }}
                transition={{ duration: 1.4, repeat: Infinity }}
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}
              >
                <Zap size={24} style={{ color: '#6366F1' }} />
              </motion.div>
              <p className="text-sm font-semibold" style={{ color: '#94a3b8' }}>Starting audit…</p>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── Utility ─────────────────────────────────────────────────────────────────

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function animatePhase(durationMs: number, onProgress: (frac: number) => void): Promise<void> {
  return new Promise(resolve => {
    const start = performance.now();
    function tick() {
      const elapsed = performance.now() - start;
      const frac = Math.min(elapsed / durationMs, 1);
      onProgress(frac);
      if (frac < 1) {
        requestAnimationFrame(tick);
      } else {
        resolve();
      }
    }
    requestAnimationFrame(tick);
  });
}
