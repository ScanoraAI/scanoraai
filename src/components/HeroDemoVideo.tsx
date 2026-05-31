/**
 * HeroDemoVideo
 * CSS-animated "20-second scan walkthrough" that plays like a real screen recording.
 * No external video file needed — pure React + CSS animations.
 * Loops automatically with a 3s pause between cycles.
 */

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, CheckCircle2, AlertTriangle, XCircle, TrendingUp, Globe } from 'lucide-react';

// ─── Timeline steps ──────────────────────────────────────────────────────────

interface Step {
  t: number;        // ms from start when this step becomes visible
  type: 'input' | 'phase' | 'result' | 'score' | 'cta';
  content: string;
  sub?: string;
  sev?: 'ok' | 'warn' | 'crit';
  score?: number;
  color?: string;
}

const STEPS: Step[] = [
  { t: 200,  type: 'input',  content: 'https://acmeconsulting.com', color: '#67e8f9' },
  { t: 900,  type: 'phase',  content: 'DNS & connectivity',          sub: 'Resolving domain…',                    sev: 'ok' },
  { t: 1700, type: 'phase',  content: 'HTTP headers & security',     sub: 'Checking HTTPS, HSTS, CSP…',           sev: 'ok' },
  { t: 2700, type: 'phase',  content: 'Google Lighthouse',           sub: 'Running real PageSpeed Insights…',     sev: 'ok' },
  { t: 4100, type: 'phase',  content: 'SEO signals',                 sub: 'Crawling meta, schema, canonicals…',   sev: 'ok' },
  { t: 5000, type: 'phase',  content: 'UX & accessibility',          sub: 'WCAG contrast, tap targets, ARIA…',    sev: 'ok' },
  { t: 6100, type: 'phase',  content: 'AI ranking issues',           sub: 'Prioritising by revenue impact…',      sev: 'ok' },
  { t: 7400, type: 'result', content: 'No meta description',         sub: 'Invisible to Google search',           sev: 'crit', color: '#ef4444' },
  { t: 7900, type: 'result', content: 'Render-blocking JS (+3.1s LCP)', sub: 'Killing Core Web Vitals',           sev: 'crit', color: '#ef4444' },
  { t: 8400, type: 'result', content: 'Images uncompressed (4.1 MB)', sub: 'Slowing every page load',             sev: 'warn', color: '#f97316' },
  { t: 8900, type: 'result', content: 'Missing mobile viewport tag', sub: 'Failing mobile-first indexing',        sev: 'warn', color: '#f97316' },
  { t: 9400, type: 'result', content: 'No structured data markup',   sub: 'Missing rich snippet eligibility',     sev: 'warn', color: '#eab308' },
  { t: 10000, type: 'score', content: 'Performance',  score: 34, color: '#6366F1' },
  { t: 10300, type: 'score', content: 'SEO',          score: 38, color: '#a763f1' },
  { t: 10600, type: 'score', content: 'Accessibility',score: 62, color: '#10b981' },
  { t: 10900, type: 'score', content: 'Mobile',       score: 41, color: '#f59e0b' },
  { t: 11600, type: 'cta',   content: '5 critical issues found — AI fix plan ready', color: '#6366F1' },
];

const TOTAL_MS = 14500;
const LOOP_PAUSE_MS = 2500;

// ─── Score ring ──────────────────────────────────────────────────────────────

function ScoreRing({ score, color, label }: { score: number; color: string; label: string }) {
  const r = 14;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <div className="flex flex-col items-center gap-0.5">
      <div className="relative w-9 h-9">
        <svg width="36" height="36" viewBox="0 0 36 36" className="rotate-[-90deg]">
          <circle cx="18" cy="18" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3" />
          <circle
            cx="18" cy="18" r={r} fill="none"
            stroke={color} strokeWidth="3"
            strokeDasharray={`${dash} ${circ}`}
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 4px ${color}80)` }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold"
          style={{ color }}>
          {score}
        </span>
      </div>
      <span className="text-[8px] font-medium" style={{ color: 'rgba(148,163,184,0.5)' }}>{label}</span>
    </div>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────

export default function HeroDemoVideo() {
  const [visibleCount, setVisibleCount] = useState(0);
  const [cycle, setCycle] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stepTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  function clearAll() {
    if (timerRef.current) clearTimeout(timerRef.current);
    stepTimers.current.forEach(clearTimeout);
    stepTimers.current = [];
  }

  function startCycle() {
    setVisibleCount(0);
    STEPS.forEach((step, i) => {
      const t = setTimeout(() => {
        setVisibleCount(i + 1);
      }, step.t);
      stepTimers.current.push(t);
    });
    timerRef.current = setTimeout(() => {
      setCycle(c => c + 1);
    }, TOTAL_MS + LOOP_PAUSE_MS);
  }

  useEffect(() => {
    clearAll();
    startCycle();
    return clearAll;
   
  }, [cycle]);

  const visibleSteps = STEPS.slice(0, visibleCount);
  const phases = visibleSteps.filter(s => s.type === 'phase');
  const results = visibleSteps.filter(s => s.type === 'result');
  const scores = visibleSteps.filter(s => s.type === 'score');
  const cta = visibleSteps.find(s => s.type === 'cta');
  const inputStep = visibleSteps.find(s => s.type === 'input');
  const isScanning = visibleCount > 1 && visibleCount < STEPS.findIndex(s => s.type === 'result') + 1;

  return (
    <div
      className="relative rounded-2xl overflow-hidden"
      style={{
        background: 'rgba(6,8,18,0.92)',
        border: '1px solid rgba(99,102,241,0.22)',
        boxShadow: '0 0 60px rgba(99,102,241,0.12), 0 24px 80px rgba(0,0,0,0.6)',
        minHeight: 340,
        fontFamily: '"JetBrains Mono", "Fira Code", "Cascadia Code", monospace',
      }}
    >
      {/* Top bar */}
      <div className="flex items-center gap-2 px-4 py-3 border-b"
        style={{ borderColor: 'rgba(255,255,255,0.05)', background: 'rgba(255,255,255,0.02)' }}>
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#ef4444', opacity: 0.7 }} />
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#f59e0b', opacity: 0.7 }} />
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#10b981', opacity: 0.7 }} />
        </div>
        <div className="flex-1 flex items-center justify-center">
          <span className="text-[10px] font-medium px-3 py-0.5 rounded-full"
            style={{ background: 'rgba(255,255,255,0.04)', color: 'rgba(148,163,184,0.4)', border: '1px solid rgba(255,255,255,0.06)' }}>
            scanoraai.com — AI Website Auditor
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ background: '#10b981', boxShadow: '0 0 6px rgba(16,185,129,0.8)' }} />
          <span className="text-[9px]" style={{ color: 'rgba(16,185,129,0.6)' }}>LIVE</span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col gap-3">

        {/* URL input row */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg"
          style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
          <Globe size={11} style={{ color: 'rgba(148,163,184,0.35)', flexShrink: 0 }} />
          <span className="text-[11px] flex-1 truncate" style={{ color: inputStep ? '#67e8f9' : 'rgba(148,163,184,0.25)' }}>
            {inputStep ? inputStep.content : 'Enter your website URL…'}
          </span>
          {inputStep && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold"
              style={{ background: 'linear-gradient(135deg,#6366F1,#a763f1)', color: '#fff' }}
            >
              <Zap size={8} fill="white" />
              {isScanning ? 'Scanning…' : 'Analyzed'}
            </motion.div>
          )}
        </div>

        {/* Scan phases */}
        {phases.length > 0 && (
          <div className="flex flex-col gap-1">
            {phases.map((step, i) => (
              <motion.div
                key={`phase-${i}`}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2 }}
                className="flex items-center gap-2"
              >
                <CheckCircle2 size={10} style={{ color: '#10b981', flexShrink: 0, filter: 'drop-shadow(0 0 3px rgba(16,185,129,0.6))' }} />
                <span className="text-[10px] font-medium" style={{ color: 'rgba(148,163,184,0.6)' }}>
                  {step.content}
                </span>
                <span className="text-[9px]" style={{ color: 'rgba(148,163,184,0.3)' }}>
                  — {step.sub}
                </span>
              </motion.div>
            ))}
            {isScanning && (
              <div className="flex items-center gap-2 mt-0.5">
                <div className="w-2.5 h-2.5 rounded-full border border-indigo-400 border-t-transparent animate-spin" />
                <span className="text-[10px]" style={{ color: 'rgba(99,102,241,0.6)' }}>
                  {STEPS[visibleCount]?.content ?? 'Finalising…'}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Divider */}
        {results.length > 0 && (
          <div className="h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(239,68,68,0.3), transparent)' }} />
        )}

        {/* Issues found */}
        {results.length > 0 && (
          <div className="flex flex-col gap-1">
            <span className="text-[9px] font-bold tracking-widest uppercase mb-0.5" style={{ color: 'rgba(239,68,68,0.5)' }}>
              Issues Found
            </span>
            {results.map((step, i) => (
              <motion.div
                key={`result-${i}`}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2 }}
                className="flex items-start gap-2"
              >
                {step.sev === 'crit'
                  ? <XCircle size={10} style={{ color: step.color, flexShrink: 0, marginTop: 1 }} />
                  : <AlertTriangle size={10} style={{ color: step.color, flexShrink: 0, marginTop: 1 }} />
                }
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-medium block truncate" style={{ color: 'rgba(226,232,240,0.75)' }}>
                    {step.content}
                  </span>
                  <span className="text-[9px]" style={{ color: 'rgba(148,163,184,0.35)' }}>{step.sub}</span>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Score rings */}
        {scores.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center justify-around pt-1 pb-0.5 px-2 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}
          >
            {scores.map((s, i) => (
              <ScoreRing key={i} score={s.score!} color={s.color!} label={s.content} />
            ))}
          </motion.div>
        )}

        {/* CTA */}
        <AnimatePresence>
          {cta && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl"
              style={{
                background: 'linear-gradient(135deg, rgba(99,102,241,0.12), rgba(167,99,241,0.08))',
                border: '1px solid rgba(99,102,241,0.3)',
                boxShadow: '0 0 20px rgba(99,102,241,0.15)',
              }}
            >
              <TrendingUp size={12} style={{ color: '#818cf8', flexShrink: 0 }} />
              <span className="text-[10px] font-bold" style={{ color: '#c7d2fe' }}>
                {cta.content}
              </span>
              <span className="ml-auto text-[9px] font-bold px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(99,102,241,0.2)', color: '#818cf8' }}>
                View Report →
              </span>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* Progress bar at bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5" style={{ background: 'rgba(255,255,255,0.04)' }}>
        <motion.div
          className="h-full"
          style={{ background: 'linear-gradient(90deg, #6366F1, #a763f1, #00e5ff)' }}
          animate={{ width: `${Math.min((visibleCount / STEPS.length) * 100, 100)}%` }}
          transition={{ duration: 0.4, ease: 'easeOut' as const }}
        />
      </div>

      {/* Replay badge */}
      {visibleCount >= STEPS.length && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute top-3 right-12 flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px]"
          style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.2)', color: 'rgba(148,163,184,0.5)' }}
        >
          ↺ replaying in {Math.ceil(LOOP_PAUSE_MS / 1000)}s
        </motion.div>
      )}
    </div>
  );
}
