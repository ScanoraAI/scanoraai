/**
 * HeroBeforeAfterMorph
 * ─────────────────────────────────────────────────────────────────────────────
 * A self-contained, looping animated panel that shows a "bad old site"
 * transforming into a modern high-converting site via an AI scan.
 *
 * Timeline (loops every ~12 s):
 *   0–1.5 s  → "Before" site visible, issues highlighted
 *   1.5–3.5 s → AI scan line sweeps down, issues flash red
 *   3.5–5.5 s → Morph: before fades out, after fades in with score counters
 *   5.5–11 s  → "After" site visible with animated score rings + fix chips
 *   11–12 s   → Brief pause, then restart
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';

// ─── Score ring ───────────────────────────────────────────────────────────────
function ScoreRing({
  value,
  color,
  label,
  size = 52,
  show,
}: {
  value: number;
  color: string;
  label: string;
  size?: number;
  show: boolean;
}) {
  const r = (size - 6) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (value / 100) * circ;

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={3.5} />
          <motion.circle
            cx={size / 2} cy={size / 2} r={r}
            fill="none" stroke={color} strokeWidth={3.5}
            strokeLinecap="round"
            strokeDasharray={circ}
            // SSR-correct: ship the FILLED offset so crawlers and no-JS
            // visitors see the real "after" score on first paint, not an
            // empty ring or (worse) a fully-filled circle from missing
            // strokeDashoffset attribute. Framer drives the loop animation
            // client-side once hydrated.
            strokeDashoffset={circ - dash}
            initial={{ strokeDashoffset: circ }}
            animate={{ strokeDashoffset: show ? circ - dash : circ }}
            transition={{ duration: 1.4, ease: 'easeOut' as const, delay: 0.1 }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.span
            className="text-xs font-extrabold tabular-nums"
            style={{ color, textShadow: `0 0 12px ${color}80` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: show ? 1 : 0 }}
            transition={{ delay: 0.4, duration: 0.4 }}
          >
            {show ? value : 0}
          </motion.span>
        </div>
      </div>
      <span className="text-[9px] font-medium" style={{ color: 'rgba(148,163,184,0.5)' }}>{label}</span>
    </div>
  );
}

// ─── Issue badge ──────────────────────────────────────────────────────────────
function IssueBadge({
  label,
  color,
  flash,
  fixed,
}: {
  label: string;
  color: string;
  flash: boolean;
  fixed: boolean;
}) {
  return (
    <motion.div
      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold"
      animate={
        fixed
          ? { background: 'rgba(16,185,129,0.12)', borderColor: 'rgba(16,185,129,0.3)', color: '#10b981', x: 0 }
          : flash
          ? { background: `${color}22`, borderColor: `${color}60`, scale: 1.04 }
          : { background: `${color}10`, borderColor: `${color}28`, scale: 1 }
      }
      transition={{ duration: 0.25 }}
      style={{
        border: `1px solid ${color}28`,
        color: fixed ? '#10b981' : color,
      }}
    >
      <motion.span
        animate={fixed ? { rotate: 0 } : {}}
        style={{ fontSize: 9 }}
      >
        {fixed ? '✓' : '⚠'}
      </motion.span>
      <span style={{ color: fixed ? '#10b981' : color }}>{fixed ? `Fixed: ${label}` : label}</span>
    </motion.div>
  );
}

// ─── Scan line overlay ────────────────────────────────────────────────────────
function ScanOverlay({ scanning }: { scanning: boolean }) {
  return (
    <AnimatePresence>
      {scanning && (
        <>
          {/* Primary scan line — cyan-to-magenta */}
          <motion.div
            key="scanline"
            className="absolute inset-x-0 z-30 pointer-events-none"
            style={{
              height: 3,
              background: 'linear-gradient(90deg, transparent, #00e5ff, #6366F1, #c084fc, #ff00f0, #00e5ff, transparent)',
              boxShadow: '0 0 28px #00e5ff, 0 0 56px rgba(99,102,241,0.6), 0 0 20px rgba(255,0,240,0.4)',
            }}
            initial={{ top: '0%' }}
            animate={{ top: '100%' }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.6, ease: 'linear' as const }}
          />
          {/* Scan wash — wider, more dramatic */}
          <motion.div
            key="scanwash"
            className="absolute inset-x-0 z-20 pointer-events-none"
            style={{
              height: 140,
              background: 'linear-gradient(180deg, transparent, rgba(0,229,255,0.06), rgba(99,102,241,0.1), rgba(255,0,240,0.04), transparent)',
            }}
            initial={{ top: '-20%' }}
            animate={{ top: '120%' }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.6, ease: 'linear' as const }}
          />
          {/* Grid overlay during scan */}
          <motion.div
            key="scangrid"
            className="absolute inset-0 z-10 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            style={{
              backgroundImage: 'linear-gradient(rgba(0,229,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.04) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Before panel ─────────────────────────────────────────────────────────────
function BeforePanel({ flashIssues }: { flashIssues: boolean }) {
  const issues = [
    { label: 'No meta description', color: '#ef4444' },
    { label: 'LCP 6.2 s — too slow', color: '#f97316' },
    { label: 'Images uncompressed', color: '#f97316' },
    { label: 'No schema markup', color: '#eab308' },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Browser chrome */}
      <div className="flex items-center gap-1.5 px-3 py-2 flex-shrink-0"
        style={{ background: '#0d0f1a', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#ff5f57' }} />
        <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#febc2e' }} />
        <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#28c840' }} />
        <div className="flex-1 mx-3 px-3 py-1 rounded text-[9px] font-mono text-center"
          style={{ background: 'rgba(255,255,255,0.04)', color: 'rgba(148,163,184,0.35)', border: '1px solid rgba(255,255,255,0.06)' }}>
          demo-site-before.example
        </div>
      </div>

      {/* Site mockup — old, ugly */}
      <div className="flex-1 overflow-hidden relative" style={{ background: '#f5f3ee' }}>
        {/* Old nav */}
        <div className="px-3 py-2 flex items-center justify-between"
          style={{ background: '#1a2332', borderBottom: '3px solid #c8a84b' }}>
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded flex items-center justify-center text-[8px] font-black"
              style={{ background: '#c8a84b', color: '#1a2332' }}>A</div>
            <span className="text-[9px] font-bold" style={{ color: '#f0e6c8', fontFamily: 'Georgia, serif' }}>Demo Corp</span>
          </div>
          <div className="flex gap-2">
            {['Home', 'Services', 'About', 'Contact'].map(n => (
              <span key={n} className="text-[7px]" style={{ color: '#c8a84b', textDecoration: 'underline' }}>{n}</span>
            ))}
          </div>
        </div>

        {/* Hero area */}
        <div className="px-4 py-5" style={{ background: 'linear-gradient(180deg, #e8e4dc 0%, #d4cfc6 100%)' }}>
          <div className="text-[11px] font-black mb-1.5 leading-tight"
            style={{ color: '#1a2332', fontFamily: 'Georgia, serif' }}>
            Welcome to Demo Corp
          </div>
          <div className="text-[8px] mb-3 leading-relaxed" style={{ color: '#4a4a4a', maxWidth: 200 }}>
            We offer professional consulting services for businesses of all sizes.
          </div>
          <div className="flex gap-1.5">
            <div className="px-2.5 py-1 text-[8px] font-bold rounded"
              style={{ background: '#c8a84b', color: '#1a2332', border: '1px solid #a8883b' }}>Learn More</div>
            <div className="px-2.5 py-1 text-[8px] font-bold rounded"
              style={{ background: 'transparent', color: '#1a2332', border: '1px solid #1a2332' }}>Contact Us</div>
          </div>
        </div>

        {/* Body content */}
        <div className="px-4 py-3" style={{ background: '#f5f3ee' }}>
          <div className="grid grid-cols-3 gap-2 mb-3">
            {['Strategy', 'Operations', 'Finance'].map(s => (
              <div key={s} className="p-2 rounded text-center"
                style={{ background: '#e8e4dc', border: '1px solid #c8c4bc' }}>
                <div className="text-[8px] font-bold mb-0.5" style={{ color: '#1a2332', fontFamily: 'Georgia, serif' }}>{s}</div>
                <div className="text-[7px]" style={{ color: '#6a6a6a' }}>Expert advice</div>
              </div>
            ))}
          </div>
          {/* Fake image placeholder */}
          <div className="w-full h-10 rounded mb-2"
            style={{ background: '#d4cfc6', border: '2px dashed #b4b0a8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className="text-[8px]" style={{ color: '#8a8680' }}>Image (4.8 MB — unoptimized)</span>
          </div>
        </div>

        {/* Issue overlays — flash red during scan */}
        <AnimatePresence>
          {flashIssues && (
            <>
              {/* No meta tag indicator */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute top-8 right-2 z-10"
              >
                <div className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[7px] font-bold"
                  style={{ background: 'rgba(239,68,68,0.9)', color: '#fff', boxShadow: '0 0 8px rgba(239,68,68,0.6)' }}>
                  ⚠ No meta
                </div>
              </motion.div>
              {/* Slow LCP indicator */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.15 }}
                className="absolute bottom-12 left-2 z-10"
              >
                <div className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[7px] font-bold"
                  style={{ background: 'rgba(249,115,22,0.9)', color: '#fff', boxShadow: '0 0 8px rgba(249,115,22,0.6)' }}>
                  ⚠ LCP 6.2s
                </div>
              </motion.div>
              {/* Image size indicator */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.3 }}
                className="absolute bottom-4 right-2 z-10"
              >
                <div className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[7px] font-bold"
                  style={{ background: 'rgba(234,179,8,0.9)', color: '#000', boxShadow: '0 0 8px rgba(234,179,8,0.5)' }}>
                  ⚠ 4.8 MB img
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Score bar — bad scores */}
      <div className="flex items-center justify-between px-3 py-2 flex-shrink-0"
        style={{ background: '#0d0f1a', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        {[
          { label: 'Perf', score: 24, color: '#ef4444' },
          { label: 'SEO', score: 31, color: '#ef4444' },
          { label: 'A11y', score: 54, color: '#f97316' },
          { label: 'Mobile', score: 28, color: '#ef4444' },
        ].map(s => (
          <div key={s.label} className="flex flex-col items-center gap-0.5">
            <span className="text-[10px] font-extrabold tabular-nums" style={{ color: s.color }}>{s.score}</span>
            <span className="text-[8px]" style={{ color: 'rgba(148,163,184,0.35)' }}>{s.label}</span>
          </div>
        ))}
        <div className="text-[9px] font-bold px-2 py-0.5 rounded"
          style={{ background: 'rgba(239,68,68,0.12)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}>
          Score: 29
        </div>
      </div>

      {/* Issue list */}
      <div className="px-3 py-2 flex flex-wrap gap-1.5 flex-shrink-0"
        style={{ background: '#080a14', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
        {issues.map(issue => (
          <IssueBadge key={issue.label} label={issue.label} color={issue.color} flash={flashIssues} fixed={false} />
        ))}
      </div>
    </div>
  );
}

// ─── After panel ──────────────────────────────────────────────────────────────
function AfterPanel({ show }: { show: boolean }) {
  const fixes = [
    { label: 'Meta + OG tags', color: '#10b981' },
    { label: 'LCP → 0.9 s', color: '#10b981' },
    { label: 'Images → WebP', color: '#10b981' },
    { label: 'Schema markup', color: '#10b981' },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Browser chrome */}
      <div className="flex items-center gap-1.5 px-3 py-2 flex-shrink-0"
        style={{ background: '#0d0f1a', borderBottom: '1px solid rgba(99,102,241,0.2)' }}>
        <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#ff5f57' }} />
        <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#febc2e' }} />
        <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#28c840' }} />
        <div className="flex-1 mx-3 px-3 py-1 rounded text-[9px] font-mono text-center flex items-center justify-center gap-1"
          style={{ background: 'rgba(99,102,241,0.1)', color: 'rgba(165,180,252,0.7)', border: '1px solid rgba(99,102,241,0.25)' }}>
          <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
          demo-site-after.example
        </div>
      </div>

      {/* Modern site mockup */}
      <div className="flex-1 overflow-hidden relative"
        style={{ background: 'linear-gradient(135deg, #0a0c1e 0%, #0d1030 100%)' }}>
        {/* Modern nav */}
        <div className="px-4 py-2.5 flex items-center justify-between"
          style={{ background: 'rgba(6,8,20,0.95)', borderBottom: '1px solid rgba(99,102,241,0.15)', backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-lg flex items-center justify-center text-[8px] font-black"
              style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', color: '#fff' }}>A</div>
            <span className="text-[9px] font-bold" style={{ color: '#e2e8f0' }}>Demo Corp</span>
          </div>
          <div className="flex gap-2 items-center">
            {['Services', 'About', 'Blog'].map(n => (
              <span key={n} className="text-[7px] font-medium" style={{ color: 'rgba(148,163,184,0.6)' }}>{n}</span>
            ))}
            <div className="px-2 py-0.5 rounded-md text-[7px] font-bold"
              style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', color: '#fff' }}>Get Started</div>
          </div>
        </div>

        {/* Hero */}
        <div className="px-4 py-5 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(99,102,241,0.15) 0%, transparent 70%)' }} />
          <div className="relative">
            <div className="text-[7px] font-semibold mb-1.5 px-2 py-0.5 rounded-full inline-flex items-center gap-1"
              style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.25)' }}>
              ✓ Trusted by 500+ businesses
            </div>
            <div className="text-[12px] font-extrabold mb-1.5 leading-tight"
              style={{
                background: 'linear-gradient(135deg, #fff 0%, #c7d2fe 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                letterSpacing: '-0.03em',
              }}>
              Grow Your Business<br />with Expert Strategy
            </div>
            <div className="text-[8px] mb-3 leading-relaxed" style={{ color: 'rgba(148,163,184,0.7)', maxWidth: 200 }}>
              Data-driven consulting that delivers measurable results. Book a free strategy call today.
            </div>
            <div className="flex gap-1.5">
              <div className="px-3 py-1.5 text-[8px] font-bold rounded-lg"
                style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', color: '#fff', boxShadow: '0 0 12px rgba(99,102,241,0.4)' }}>
                Book Free Call →
              </div>
              <div className="px-3 py-1.5 text-[8px] font-medium rounded-lg"
                style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(148,163,184,0.7)', border: '1px solid rgba(255,255,255,0.1)' }}>
                See Results
              </div>
            </div>
          </div>
        </div>

        {/* Stats row.
            HONESTY: these used to be unsourced cohort claims ("500+ clients,
            98% satisfaction, 2.1× ROI"). Replaced with hard product facts
            we can defend — the engine query count, the PSI-run protocol,
            and the score-lift contractual guarantee scoped to managed
            rebuilds. None of these require a customer cohort to back up. */}
        <div className="px-4 py-2 grid grid-cols-3 gap-2"
          style={{ background: 'rgba(6,8,20,0.6)', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
          {[
            { val: '11', label: 'Evidence sources', color: '#6366F1' },
            { val: '5×', label: 'PSI runs / median', color: '#10b981' },
            { val: '+30pt', label: 'Rebuild guarantee*', color: '#a763f1' },
          ].map(s => (
            <div key={s.label} className="text-center">
              <div className="text-[10px] font-extrabold" style={{ color: s.color }}>{s.val}</div>
              <div className="text-[7px]" style={{ color: 'rgba(148,163,184,0.4)' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Score bar — great scores */}
      <div className="flex items-center justify-between px-3 py-2.5 flex-shrink-0"
        style={{ background: '#0d0f1a', borderTop: '1px solid rgba(99,102,241,0.18)' }}>
        <div className="flex items-center gap-4">
          {[
            { label: 'Perf', score: 97, color: '#10b981' },
            { label: 'SEO', score: 98, color: '#10b981' },
            { label: 'A11y', score: 96, color: '#10b981' },
            { label: 'Mobile', score: 99, color: '#10b981' },
          ].map(s => (
            <ScoreRing key={s.label} value={s.score} color={s.color} label={s.label} size={44} show={show} />
          ))}
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: show ? 1 : 0, scale: show ? 1 : 0.8 }}
          transition={{ delay: 0.8, duration: 0.4 }}
          className="text-[9px] font-bold px-2.5 py-1.5 rounded-lg"
          style={{ background: 'rgba(16,185,129,0.14)', color: '#10b981', border: '1px solid rgba(16,185,129,0.35)', boxShadow: '0 0 20px rgba(16,185,129,0.2)' }}
        >
          Score: 97 ✓
        </motion.div>
      </div>

      {/* Fix chips */}
      <div className="px-3 py-2 flex flex-wrap gap-1.5 flex-shrink-0"
        style={{ background: '#080a14', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
        {fixes.map((fix, i) => (
          <motion.div
            key={fix.label}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: show ? 1 : 0, x: show ? 0 : -8 }}
            transition={{ delay: i * 0.12 + 0.3, duration: 0.3 }}
          >
            <IssueBadge label={fix.label} color={fix.color} flash={false} fixed={true} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
type Phase = 'before' | 'scanning' | 'after' | 'pause';

export default function HeroBeforeAfterMorph() {
  const [phase, setPhase] = useState<Phase>('before');
  const [loopKey, setLoopKey] = useState(0);
  const [hovered, setHovered] = useState(false);
  const cancelRef = useRef(false);

  useEffect(() => {
    cancelRef.current = false;

    async function sleep(ms: number) {
      return new Promise<void>(resolve => {
        const t = setTimeout(resolve, ms);
        return () => clearTimeout(t);
      });
    }

    async function runLoop() {
      while (!cancelRef.current) {
        setPhase('before');
        await sleep(2400);
        if (cancelRef.current) break;

        setPhase('scanning');
        await sleep(2200);
        if (cancelRef.current) break;

        setPhase('after');
        await sleep(6500);
        if (cancelRef.current) break;

        setPhase('pause');
        await sleep(700);
        if (cancelRef.current) break;

        setLoopKey(k => k + 1);
      }
    }

    runLoop();
    return () => { cancelRef.current = true; };
  }, []);

  return (
    <motion.div
      className="relative w-full rounded-2xl overflow-hidden cursor-default"
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      animate={hovered
        ? { boxShadow: '0 48px 180px rgba(0,0,0,0.9), 0 0 0 1px rgba(255,255,255,0.06), 0 0 200px rgba(99,102,241,0.22), 0 0 100px rgba(0,229,255,0.12), 0 0 60px rgba(255,0,240,0.06)' }
        : { boxShadow: '0 48px 160px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.04), 0 0 140px rgba(99,102,241,0.14), 0 0 60px rgba(0,229,255,0.06)' }
      }
      transition={{ duration: 0.4 }}
      style={{
        background: '#02030c',
        border: '1px solid rgba(99,102,241,0.32)',
        height: 520,
      }}
    >
      {/* Animated border glow on hover */}
      <motion.div
        className="absolute inset-0 rounded-2xl pointer-events-none z-50"
        animate={hovered
          ? { opacity: 1 }
          : { opacity: 0 }
        }
        transition={{ duration: 0.35 }}
        style={{
          background: 'transparent',
          border: '1px solid transparent',
          boxShadow: 'inset 0 0 0 1px rgba(0,229,255,0.25), inset 0 0 40px rgba(99,102,241,0.08)',
        }}
      />

      {/* Ambient corner glows — stronger on hover */}
      <motion.div
        className="absolute top-0 left-0 w-64 h-64 pointer-events-none"
        animate={hovered ? { opacity: 1 } : { opacity: 0.6 }}
        transition={{ duration: 0.4 }}
        style={{ background: 'radial-gradient(circle, rgba(0,229,255,0.18) 0%, transparent 70%)', filter: 'blur(28px)' }}
      />
      <motion.div
        className="absolute bottom-0 right-0 w-64 h-64 pointer-events-none"
        animate={hovered ? { opacity: 1 } : { opacity: 0.6 }}
        transition={{ duration: 0.4 }}
        style={{ background: 'radial-gradient(circle, rgba(255,0,240,0.15) 0%, transparent 70%)', filter: 'blur(28px)' }}
      />
      {/* Center indigo glow — pulses during scan */}
      <motion.div
        className="absolute inset-0 pointer-events-none"
        animate={phase === 'scanning'
          ? { opacity: [0.06, 0.18, 0.06] }
          : { opacity: 0.06 }
        }
        transition={phase === 'scanning' ? { duration: 1.2, repeat: Infinity } : {}}
        style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(99,102,241,0.25) 0%, transparent 60%)' }}
      />
      {/* Top neon line — always visible */}
      <div className="absolute top-0 left-0 right-0 h-px pointer-events-none z-10"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(0,229,255,0.6), rgba(99,102,241,0.8), rgba(192,132,252,0.6), transparent)' }} />

      {/* Scan overlay */}
      <ScanOverlay scanning={phase === 'scanning'} />

      {/* Before / After panels with crossfade */}
      <AnimatePresence mode="wait">
        {(phase === 'before' || phase === 'scanning') ? (
          <motion.div
            key={`before-${loopKey}`}
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.01, filter: 'blur(2px)' }}
            transition={{ duration: 0.5 }}
            style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}
          >
            <BeforePanel flashIssues={phase === 'scanning'} />
          </motion.div>
        ) : (
          <motion.div
            key={`after-${loopKey}`}
            initial={{ opacity: 0, scale: 1.01, filter: 'blur(3px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.99 }}
            transition={{ duration: 0.65 }}
            style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}
          >
            <AfterPanel show={phase === 'after'} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Phase label — top-right corner */}
      <div className="absolute top-3 right-3 z-40 pointer-events-none">
        <AnimatePresence mode="wait">
          <motion.div
            key={phase}
            initial={{ opacity: 0, y: -10, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.8 }}
            transition={{ duration: 0.25, ease: 'easeOut' as const }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[10px] font-bold"
            style={{
              background: phase === 'after'
                ? 'rgba(16,185,129,0.2)'
                : phase === 'scanning'
                ? 'rgba(0,229,255,0.16)'
                : 'rgba(239,68,68,0.14)',
              border: `1px solid ${phase === 'after' ? 'rgba(16,185,129,0.5)' : phase === 'scanning' ? 'rgba(0,229,255,0.45)' : 'rgba(239,68,68,0.35)'}`,
              color: phase === 'after' ? '#10b981' : phase === 'scanning' ? '#00e5ff' : '#f87171',
              backdropFilter: 'blur(20px)',
              WebkitBackdropFilter: 'blur(20px)',
              boxShadow: phase === 'after'
                ? '0 0 32px rgba(16,185,129,0.35), 0 4px 16px rgba(0,0,0,0.5)'
                : phase === 'scanning'
                ? '0 0 32px rgba(0,229,255,0.35), 0 4px 16px rgba(0,0,0,0.5)'
                : '0 0 20px rgba(239,68,68,0.2), 0 4px 16px rgba(0,0,0,0.5)',
            }}
          >
            <span className="relative flex h-1.5 w-1.5">
              {phase === 'scanning' && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                  style={{ background: '#00e5ff' }} />
              )}
              {phase === 'after' && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-50"
                  style={{ background: '#10b981' }} />
              )}
              <span className="relative inline-flex rounded-full h-1.5 w-1.5"
                style={{
                  background: phase === 'after' ? '#10b981' : phase === 'scanning' ? '#00e5ff' : '#ef4444',
                  boxShadow: `0 0 10px ${phase === 'after' ? '#10b981' : phase === 'scanning' ? '#00e5ff' : '#ef4444'}`,
                }} />
            </span>
            {phase === 'after' ? '✓ AI Fixed — All Issues Resolved' : phase === 'scanning' ? '⚡ AI Scanning…' : '⚠ Before Scanora'}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Hover tooltip — "Click to pause" */}
      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 z-40 pointer-events-none"
          >
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[9px] font-semibold"
              style={{
                background: 'rgba(4,5,16,0.92)',
                border: '1px solid rgba(99,102,241,0.3)',
                color: 'rgba(148,163,184,0.7)',
                backdropFilter: 'blur(16px)',
                boxShadow: '0 0 20px rgba(99,102,241,0.15)',
              }}>
              <span className="w-1 h-1 rounded-full" style={{ background: 'rgba(0,229,255,0.6)' }} />
              LIVE TRANSFORMATION PREVIEW · LOOPS AUTOMATICALLY
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom label — hidden on hover (replaced by tooltip) */}
      <AnimatePresence>
        {!hovered && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute bottom-0 inset-x-0 z-40 pointer-events-none flex items-center justify-center pb-2"
          >
            <span className="text-[8px] font-mono tracking-widest" style={{ color: 'rgba(148,163,184,0.18)' }}>
              LIVE TRANSFORMATION PREVIEW · LOOPS AUTOMATICALLY
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
