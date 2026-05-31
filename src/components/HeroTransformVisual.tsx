/**
 * HeroTransformVisual
 * Animated "before → after" site transformation panel.
 * Auto-loops AND supports interactive drag-to-reveal slider.
 * Pure CSS + motion/react — no images needed.
 */

import { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, TrendingUp, CheckCircle2, XCircle, AlertTriangle, Globe, Wifi } from 'lucide-react';

type Phase = 'before' | 'morphing' | 'after';

// ─── Score ring ───────────────────────────────────────────────────────────────
function Ring({ score, color, label, size = 52 }: { score: number; color: string; label: string; size?: number }) {
  const r = (size / 2) - 5;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3.5" />
          <circle
            cx={size/2} cy={size/2} r={r} fill="none"
            stroke={color} strokeWidth="3.5"
            strokeDasharray={`${dash} ${circ}`}
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 6px ${color}90)`, transition: 'stroke-dasharray 1.2s cubic-bezier(0.4,0,0.2,1)' }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold"
          style={{ color }}>
          {score}
        </span>
      </div>
      <span className="text-[9px] font-semibold tracking-wide" style={{ color: 'rgba(148,163,184,0.45)' }}>{label}</span>
    </div>
  );
}

// ─── Fake browser chrome ──────────────────────────────────────────────────────
function BrowserChrome({ url, phase }: { url: string; phase: Phase }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2.5 border-b"
      style={{ borderColor: 'rgba(255,255,255,0.05)', background: 'rgba(255,255,255,0.02)' }}>
      <div className="flex gap-1.5 flex-shrink-0">
        <div className="w-2 h-2 rounded-full" style={{ background: '#ef4444', opacity: 0.6 }} />
        <div className="w-2 h-2 rounded-full" style={{ background: '#f59e0b', opacity: 0.6 }} />
        <div className="w-2 h-2 rounded-full" style={{ background: '#10b981', opacity: 0.6 }} />
      </div>
      <div className="flex-1 flex items-center gap-1.5 px-2.5 py-1 rounded-md"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <Globe size={9} style={{ color: phase === 'after' ? '#10b981' : '#64748b', flexShrink: 0 }} />
        <span className="text-[9px] truncate font-mono" style={{ color: 'rgba(148,163,184,0.5)' }}>{url}</span>
        {phase === 'after' && (
          <span className="ml-auto flex-shrink-0 text-[8px] font-bold px-1.5 py-0.5 rounded"
            style={{ background: 'rgba(16,185,129,0.12)', color: '#6ee7b7' }}>
            FAST
          </span>
        )}
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <Wifi size={9} style={{ color: phase === 'after' ? '#10b981' : '#ef4444', opacity: 0.7 }} />
      </div>
    </div>
  );
}

// ─── Before site mock ─────────────────────────────────────────────────────────
function BeforeSite() {
  return (
    <div className="flex flex-col gap-2 p-3">
      <div className="rounded-lg p-3 flex flex-col gap-2"
        style={{ background: 'rgba(239,68,68,0.04)', border: '1px solid rgba(239,68,68,0.12)' }}>
        <div className="flex items-center gap-2 mb-1">
          <XCircle size={10} style={{ color: '#ef4444' }} />
          <span className="text-[9px] font-bold" style={{ color: '#f87171' }}>3 Critical Issues</span>
        </div>
        <div className="h-3 rounded" style={{ background: 'rgba(239,68,68,0.15)', width: '85%' }} />
        <div className="h-2 rounded" style={{ background: 'rgba(239,68,68,0.08)', width: '60%' }} />
        <div className="h-8 rounded mt-1" style={{ background: 'rgba(239,68,68,0.06)', border: '1px dashed rgba(239,68,68,0.2)' }} />
      </div>
      {[
        { text: 'Render-blocking JS (3.4s LCP)', color: '#ef4444' },
        { text: 'No meta description', color: '#ef4444' },
        { text: 'Images uncompressed (4.8 MB)', color: '#f97316' },
        { text: 'Missing mobile viewport', color: '#f97316' },
      ].map((issue, i) => (
        <div key={i} className="flex items-center gap-2 px-2 py-1.5 rounded-lg"
          style={{ background: 'rgba(239,68,68,0.04)', border: `1px solid ${issue.color}18` }}>
          <XCircle size={9} style={{ color: issue.color, flexShrink: 0 }} />
          <span className="text-[9px]" style={{ color: 'rgba(148,163,184,0.55)' }}>{issue.text}</span>
        </div>
      ))}
      <div className="flex items-center justify-around pt-2 pb-1">
        <Ring score={28} color="#ef4444" label="Perf" size={44} />
        <Ring score={34} color="#f97316" label="SEO" size={44} />
        <Ring score={58} color="#eab308" label="A11y" size={44} />
        <Ring score={31} color="#ef4444" label="Mobile" size={44} />
      </div>
    </div>
  );
}

// ─── After site mock ──────────────────────────────────────────────────────────
function AfterSite() {
  return (
    <div className="flex flex-col gap-2 p-3">
      <div className="rounded-lg p-3 flex flex-col gap-2"
        style={{ background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.18)' }}>
        <div className="flex items-center gap-2 mb-1">
          <CheckCircle2 size={10} style={{ color: '#10b981' }} />
          <span className="text-[9px] font-bold" style={{ color: '#6ee7b7' }}>All Issues Fixed</span>
          <span className="ml-auto text-[8px] font-bold px-1.5 py-0.5 rounded-full"
            style={{ background: 'rgba(16,185,129,0.12)', color: '#6ee7b7' }}>+63 pts</span>
        </div>
        <div className="h-3 rounded" style={{ background: 'rgba(99,102,241,0.25)', width: '85%' }} />
        <div className="h-2 rounded" style={{ background: 'rgba(99,102,241,0.15)', width: '60%' }} />
        <div className="h-8 rounded mt-1 flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(0,229,255,0.1))', border: '1px solid rgba(99,102,241,0.2)' }}>
          <span className="text-[8px] font-bold" style={{ color: '#a5b4fc' }}>⚡ 0.9s LCP · 97 Score</span>
        </div>
      </div>
      {[
        { text: 'JS deferred — LCP 0.9s', color: '#10b981' },
        { text: 'Meta description added', color: '#10b981' },
        { text: 'Images compressed −91%', color: '#10b981' },
        { text: 'Mobile viewport fixed', color: '#10b981' },
      ].map((item, i) => (
        <div key={i} className="flex items-center gap-2 px-2 py-1.5 rounded-lg"
          style={{ background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.12)' }}>
          <CheckCircle2 size={9} style={{ color: item.color, flexShrink: 0 }} />
          <span className="text-[9px]" style={{ color: 'rgba(148,163,184,0.65)' }}>{item.text}</span>
        </div>
      ))}
      <div className="flex items-center justify-around pt-2 pb-1">
        <Ring score={97} color="#10b981" label="Perf" size={44} />
        <Ring score={98} color="#10b981" label="SEO" size={44} />
        <Ring score={95} color="#10b981" label="A11y" size={44} />
        <Ring score={99} color="#10b981" label="Mobile" size={44} />
      </div>
    </div>
  );
}

// ─── Morph overlay ────────────────────────────────────────────────────────────
function MorphOverlay() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0] }}
      transition={{ duration: 1.5, times: [0, 0.15, 0.85, 1] }}
      className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl z-20"
      style={{ background: 'rgba(4,5,14,0.94)', backdropFilter: 'blur(10px)' }}
    >
      <motion.div
        initial={{ top: 0 }}
        animate={{ top: '100%' }}
        transition={{ duration: 1.2, ease: 'linear' as const }}
        className="absolute left-0 right-0 h-0.5 pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, transparent, #00e5ff, #6366F1, #c084fc, transparent)',
          boxShadow: '0 0 24px rgba(0,229,255,0.7), 0 0 48px rgba(99,102,241,0.5)',
        }}
      />
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' as const }}
        className="w-10 h-10 rounded-full border-2 border-t-transparent"
        style={{ borderColor: 'rgba(0,229,255,0.3)', borderTopColor: '#00e5ff' }}
      />
      <div className="flex flex-col items-center gap-1">
        <span className="text-xs font-bold" style={{ color: '#00e5ff' }}>AI Applying Fixes…</span>
        <span className="text-[10px]" style={{ color: 'rgba(148,163,184,0.5)' }}>Optimising 47 issues</span>
      </div>
      <div className="w-36 h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <motion.div
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ duration: 1.3, ease: 'easeInOut' as const }}
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(90deg, #6366F1, #00e5ff, #c084fc)' }}
        />
      </div>
    </motion.div>
  );
}

// ─── Interactive drag slider ──────────────────────────────────────────────────
function DragSlider() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [sliderX, setSliderX] = useState(50); // percent
  const [isDragging, setIsDragging] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const updateSlider = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pct = Math.max(5, Math.min(95, ((clientX - rect.left) / rect.width) * 100));
    setSliderX(pct);
    setHasInteracted(true);
  }, []);

  const onMouseDown = (e: React.MouseEvent) => { setIsDragging(true); updateSlider(e.clientX); };
  const onMouseMove = useCallback((e: MouseEvent) => { if (isDragging) updateSlider(e.clientX); }, [isDragging, updateSlider]);
  const onMouseUp = useCallback(() => setIsDragging(false), []);
  const onTouchMove = useCallback((e: TouchEvent) => { if (e.touches[0]) updateSlider(e.touches[0].clientX); }, [updateSlider]);

  useEffect(() => {
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onMouseUp);
    };
  }, [onMouseMove, onMouseUp, onTouchMove]);

  // Auto-animate to 80% then back to 20% on first load to hint interactivity
  useEffect(() => {
    if (hasInteracted) return;
    let frame: number;
    let start: number | null = null;
    const DURATION = 2800;
    const animate = (ts: number) => {
      if (!start) start = ts;
      const t = Math.min((ts - start) / DURATION, 1);
      // ease in-out sine
      const eased = -(Math.cos(Math.PI * t) - 1) / 2;
      setSliderX(50 + eased * 30); // 50 → 80
      if (t < 1) frame = requestAnimationFrame(animate);
    };
    const delay = setTimeout(() => { frame = requestAnimationFrame(animate); }, 1200);
    return () => { clearTimeout(delay); cancelAnimationFrame(frame); };
  }, [hasInteracted]);

  return (
    <div
      ref={containerRef}
      className="relative w-full rounded-xl overflow-hidden select-none"
      style={{ height: 280, cursor: isDragging ? 'col-resize' : 'ew-resize' }}
      onMouseDown={onMouseDown}
      onTouchStart={e => { if (e.touches[0]) { setIsDragging(true); updateSlider(e.touches[0].clientX); } }}
    >
      {/* AFTER layer — full width underneath */}
      <div className="absolute inset-0 overflow-hidden">
        <AfterSite />
      </div>

      {/* BEFORE layer — clipped to left of slider */}
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - sliderX}% 0 0)` }}>
        <BeforeSite />
      </div>

      {/* Divider line */}
      <div
        className="absolute top-0 bottom-0 w-0.5 z-20 pointer-events-none"
        style={{
          left: `${sliderX}%`,
          background: 'linear-gradient(180deg, #00e5ff, #6366F1, #c084fc)',
          boxShadow: '0 0 16px rgba(0,229,255,0.8), 0 0 32px rgba(99,102,241,0.5)',
          transform: 'translateX(-50%)',
        }}
      />

      {/* Drag handle */}
      <div
        className="absolute top-1/2 z-30 flex items-center justify-center"
        style={{
          left: `${sliderX}%`,
          transform: 'translate(-50%, -50%)',
          width: 36, height: 36,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #6366F1, #00b4d8)',
          border: '2px solid rgba(255,255,255,0.3)',
          boxShadow: '0 0 24px rgba(0,229,255,0.6), 0 0 48px rgba(99,102,241,0.4), 0 4px 16px rgba(0,0,0,0.5)',
          cursor: 'col-resize',
          transition: isDragging ? 'none' : 'box-shadow 0.2s ease',
        }}
      >
        {/* Arrow icons */}
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M5 8H11M5 8L7 6M5 8L7 10M11 8L9 6M11 8L9 10" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>

      {/* Labels */}
      <div className="absolute top-2 left-2 z-10 pointer-events-none">
        <span className="flex items-center gap-1 px-2 py-1 rounded-lg text-[9px] font-bold"
          style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171' }}>
          <AlertTriangle size={8} /> BEFORE
        </span>
      </div>
      <div className="absolute top-2 right-2 z-10 pointer-events-none">
        <span className="flex items-center gap-1 px-2 py-1 rounded-lg text-[9px] font-bold"
          style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)', color: '#6ee7b7' }}>
          <CheckCircle2 size={8} /> AFTER
        </span>
      </div>

      {/* Hint text — fades out after interaction */}
      <AnimatePresence>
        {!hasInteracted && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.5, duration: 0.4 }}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none"
          >
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-semibold"
              style={{ background: 'rgba(6,8,20,0.85)', border: '1px solid rgba(99,102,241,0.3)', color: '#a5b4fc', backdropFilter: 'blur(8px)' }}>
              ← Drag to compare →
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

const BEFORE_MS  = 4200;
const MORPH_MS   = 1600;
const AFTER_MS   = 4200;
const TOTAL_MS   = BEFORE_MS + MORPH_MS + AFTER_MS;

export default function HeroTransformVisual() {
  const [phase, setPhase] = useState<Phase>('before');
  const [cycle, setCycle] = useState(0);
  const [mode, setMode] = useState<'auto' | 'slider'>('auto');

  useEffect(() => {
    if (mode === 'slider') return;
    let t1: ReturnType<typeof setTimeout>;
    let t2: ReturnType<typeof setTimeout>;
    let t3: ReturnType<typeof setTimeout>;

    setPhase('before');
    t1 = setTimeout(() => setPhase('morphing'), BEFORE_MS);
    t2 = setTimeout(() => setPhase('after'),    BEFORE_MS + MORPH_MS);
    t3 = setTimeout(() => setCycle(c => c + 1), TOTAL_MS);

    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
   
  }, [cycle, mode]);

  const url = 'acmeconsulting.com';

  return (
    <div className="relative w-full select-none" style={{ fontFamily: '"Inter", sans-serif' }}>

      {/* Outer glow */}
      <div className="absolute -inset-4 rounded-3xl pointer-events-none"
        style={{
          background: phase === 'after'
            ? 'radial-gradient(ellipse, rgba(16,185,129,0.15) 0%, transparent 70%)'
            : phase === 'morphing'
            ? 'radial-gradient(ellipse, rgba(0,229,255,0.18) 0%, transparent 70%)'
            : 'radial-gradient(ellipse, rgba(239,68,68,0.1) 0%, transparent 70%)',
          filter: 'blur(24px)',
          transition: 'background 0.8s ease',
        }}
      />

      {/* Card */}
      <div className="relative rounded-2xl overflow-hidden"
        style={{
          background: 'rgba(4,6,16,0.97)',
          border: `1px solid ${phase === 'after' ? 'rgba(16,185,129,0.35)' : phase === 'morphing' ? 'rgba(0,229,255,0.45)' : 'rgba(239,68,68,0.22)'}`,
          boxShadow: phase === 'after'
            ? '0 0 80px rgba(16,185,129,0.15), 0 24px 80px rgba(0,0,0,0.7)'
            : '0 0 40px rgba(239,68,68,0.07), 0 24px 80px rgba(0,0,0,0.7)',
          transition: 'border-color 0.6s ease, box-shadow 0.6s ease',
        }}
      >
        {/* Browser chrome */}
        <BrowserChrome url={url} phase={phase} />

        {/* Mode tabs */}
        <div className="flex items-center justify-between px-3 py-2 border-b"
          style={{ borderColor: 'rgba(255,255,255,0.05)', background: 'rgba(255,255,255,0.01)' }}>
          <AnimatePresence mode="wait">
            {mode === 'auto' ? (
              phase === 'before' ? (
                <motion.div key="before-label"
                  initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 6 }}
                  className="flex items-center gap-1.5">
                  <AlertTriangle size={9} style={{ color: '#ef4444' }} />
                  <span className="text-[9px] font-bold tracking-wide uppercase" style={{ color: '#f87171' }}>Before ScanoraAI</span>
                </motion.div>
              ) : phase === 'morphing' ? (
                <motion.div key="morph-label"
                  initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 6 }}
                  className="flex items-center gap-1.5">
                  <Zap size={9} fill="#00e5ff" style={{ color: '#00e5ff' }} />
                  <span className="text-[9px] font-bold tracking-wide uppercase" style={{ color: '#00e5ff' }}>AI Fixing…</span>
                </motion.div>
              ) : (
                <motion.div key="after-label"
                  initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 6 }}
                  className="flex items-center gap-1.5">
                  <CheckCircle2 size={9} style={{ color: '#10b981' }} />
                  <span className="text-[9px] font-bold tracking-wide uppercase" style={{ color: '#6ee7b7' }}>After ScanoraAI</span>
                </motion.div>
              )
            ) : (
              <motion.div key="slider-label"
                initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 6 }}
                className="flex items-center gap-1.5">
                <span className="text-[9px] font-bold tracking-wide uppercase" style={{ color: '#a5b4fc' }}>Drag to compare</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Mode toggle */}
          <div className="flex items-center gap-1">
            {(['auto', 'slider'] as const).map(m => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className="px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wide transition-all"
                style={{
                  background: mode === m ? 'rgba(99,102,241,0.2)' : 'transparent',
                  color: mode === m ? '#a5b4fc' : 'rgba(100,116,139,0.5)',
                  border: `1px solid ${mode === m ? 'rgba(99,102,241,0.35)' : 'transparent'}`,
                }}
              >
                {m === 'auto' ? '▶ Auto' : '⇔ Slider'}
              </button>
            ))}
          </div>
        </div>

        {/* Content area */}
        {mode === 'slider' ? (
          <DragSlider />
        ) : (
          <div className="relative min-h-[280px]">
            <AnimatePresence mode="wait">
              {phase === 'before' && (
                <motion.div key="before"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}>
                  <BeforeSite />
                </motion.div>
              )}
              {phase === 'after' && (
                <motion.div key="after"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.4 }}>
                  <AfterSite />
                </motion.div>
              )}
            </AnimatePresence>
            {phase === 'morphing' && <MorphOverlay />}
          </div>
        )}

        {/* Bottom progress bar */}
        {mode === 'auto' && (
          <div className="h-0.5" style={{ background: 'rgba(255,255,255,0.04)' }}>
            <motion.div
              className="h-full"
              style={{
                background: phase === 'after'
                  ? 'linear-gradient(90deg, #10b981, #6ee7b7)'
                  : 'linear-gradient(90deg, #6366F1, #00e5ff)',
              }}
              animate={{
                width: phase === 'before' ? '0%' : phase === 'morphing' ? '60%' : '100%',
              }}
              transition={{ duration: phase === 'morphing' ? 1.5 : 0.6, ease: 'easeInOut' as const }}
            />
          </div>
        )}
      </div>

      {/* Floating score delta badge */}
      <AnimatePresence>
        {mode === 'auto' && phase === 'after' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.7, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.4, type: 'spring', stiffness: 300, damping: 20 }}
            className="absolute -top-4 -right-4 flex items-center gap-1.5 px-3 py-2 rounded-full"
            style={{
              background: 'linear-gradient(135deg, #10b981, #059669)',
              boxShadow: '0 0 28px rgba(16,185,129,0.6), 0 4px 16px rgba(0,0,0,0.5)',
              border: '1px solid rgba(16,185,129,0.5)',
            }}
          >
            <TrendingUp size={12} style={{ color: '#fff' }} />
            <span className="text-[12px] font-extrabold text-white">+63 pts</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating time badge */}
      <AnimatePresence>
        {mode === 'auto' && phase === 'morphing' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute -bottom-4 -left-4 flex items-center gap-1.5 px-3 py-2 rounded-full"
            style={{
              background: 'linear-gradient(135deg, #6366F1, #00b4d8)',
              boxShadow: '0 0 24px rgba(0,229,255,0.5)',
              border: '1px solid rgba(0,229,255,0.35)',
            }}
          >
            <Zap size={11} fill="white" style={{ color: '#fff' }} />
            <span className="text-[11px] font-bold text-white">30s – 5 min</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
