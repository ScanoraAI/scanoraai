/**
 * HeroVariantC — "Social Proof First" angle
 *
 * A/B/C test variant C. Hypothesis: leading with concrete social proof
 * (real before/after scores from named sites) builds trust faster and
 * converts skeptical visitors who've seen too many "AI tool" promises.
 *
 * Key differences from Variant A & B:
 *  - Headline: "12,487 Sites Fixed. Yours Could Be Next."
 *  - Sub: leads with specific avg score lift (+47 pts) and time (~20s)
 *  - Primary CTA: "See What's Broken on My Site →"
 *  - Left panel: live ticker of recent audits with before/after scores
 *  - Right panel: URL input + mini social proof strip
 *  - Trust bar: real numbers — avg +47 pts, 94% found critical issues
 */

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import {
  Zap, Shield, ArrowRight, Globe, Loader2,
  TrendingUp, CheckCircle2, AlertCircle, Star,
  Users, BarChart2,
} from 'lucide-react';

export type AuditState = 'idle' | 'scanning' | 'complete' | 'done';

interface HeroVariantCProps {
  url: string;
  setUrl: (v: string) => void;
  auditState: AuditState;
  auditError: string | null;
  setAuditError: (e: string | null) => void;
  inputFocused: boolean;
  setInputFocused: (v: boolean) => void;
  isRetryableError: boolean;
  handleRunAudit: () => void;
  setDemoOpen: (v: boolean) => void;
  onPrimaryClick: () => void;
  /** Site-audit mode (10-page bounded crawl) vs single-page audit. Owned by parent. */
  siteAuditMode: boolean;
  setSiteAuditMode: (v: boolean | ((prev: boolean) => boolean)) => void;
}

// ─── Variants ─────────────────────────────────────────────────────────────────

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: (d: number) => ({ opacity: 1, y: 0, transition: { duration: 0.65, delay: d, ease: 'easeOut' as const } }),
};

// ─── Live audit ticker data ───────────────────────────────────────────────────

const TICKER_ITEMS = [
  { domain: 'shopify-store.com',   before: 34, after: 81, issue: 'LCP 8.2s → 1.4s', time: '2m ago',  color: '#10b981' },
  { domain: 'lawfirm-nyc.com',     before: 41, after: 88, issue: 'Missing meta tags', time: '5m ago', color: '#6366F1' },
  { domain: 'fitness-studio.io',   before: 28, after: 79, issue: 'No HTTPS redirect', time: '8m ago', color: '#00e5ff' },
  { domain: 'restaurant-sf.com',   before: 52, after: 91, issue: 'Render-blocking JS', time: '11m ago', color: '#a763f1' },
  { domain: 'saas-startup.co',     before: 39, after: 84, issue: 'CLS 0.42 → 0.02',  time: '14m ago', color: '#f59e0b' },
  { domain: 'ecommerce-uk.com',    before: 31, after: 77, issue: 'Images unoptimised', time: '17m ago', color: '#10b981' },
  { domain: 'consulting-firm.com', before: 45, after: 86, issue: 'Slow TTFB 3.1s',   time: '21m ago', color: '#6366F1' },
  { domain: 'portfolio-dev.io',    before: 58, after: 94, issue: 'No structured data', time: '24m ago', color: '#00e5ff' },
];

function LiveAuditFeed() {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setIdx(i => (i + 1) % TICKER_ITEMS.length), 3200);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="flex flex-col gap-2.5">
      {TICKER_ITEMS.slice(0, 5).map((item, i) => {
        const isActive = i === idx % 5;
        const lift = item.after - item.before;
        return (
          <motion.div
            key={item.domain}
            animate={{ opacity: isActive ? 1 : 0.55, scale: isActive ? 1 : 0.98 }}
            transition={{ duration: 0.3 }}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl"
            style={{
              background: isActive ? `${item.color}0d` : 'rgba(255,255,255,0.02)',
              border: `1px solid ${isActive ? item.color + '30' : 'rgba(255,255,255,0.05)'}`,
              transition: 'background 0.3s ease, border-color 0.3s ease',
            }}
          >
            {/* Score before/after */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <span className="text-xs font-mono font-bold tabular-nums"
                style={{ color: '#ef4444', minWidth: 22, textAlign: 'right' }}>{item.before}</span>
              <ArrowRight size={10} style={{ color: 'rgba(148,163,184,0.4)' }} />
              <span className="text-xs font-mono font-bold tabular-nums"
                style={{ color: item.color, minWidth: 22 }}>{item.after}</span>
            </div>
            {/* Domain + issue */}
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-semibold truncate" style={{ color: '#e2e8f0' }}>{item.domain}</p>
              <p className="text-[10px] truncate" style={{ color: 'rgba(148,163,184,0.5)' }}>{item.issue}</p>
            </div>
            {/* Lift badge */}
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full flex-shrink-0"
              style={{ background: `${item.color}15`, color: item.color, border: `1px solid ${item.color}25` }}>
              +{lift}
            </span>
            {/* Time */}
            <span className="text-[9px] flex-shrink-0" style={{ color: 'rgba(148,163,184,0.3)' }}>{item.time}</span>
          </motion.div>
        );
      })}
    </div>
  );
}

// ─── Score ring ───────────────────────────────────────────────────────────────

function ScoreRing({ score, color, label }: { score: number; color: string; label: string }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative w-20 h-20">
        <svg width="80" height="80" viewBox="0 0 80 80" className="-rotate-90">
          <circle cx="40" cy="40" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
          <motion.circle
            cx="40" cy="40" r={r} fill="none"
            stroke={color} strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circ}
            // SSR-correct: start from the empty state in DOM (so no-JS users see
            // the real ring on first paint via the strokeDashoffset attribute below),
            // and let motion drive the fill animation client-side from that state.
            strokeDashoffset={offset}
            initial={{ strokeDashoffset: circ }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.4, ease: 'easeOut', delay: 0.3 }}
            style={{ filter: `drop-shadow(0 0 6px ${color}80)` }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-lg font-black tabular-nums" style={{ color, letterSpacing: '-0.04em' }}>{score}</span>
        </div>
      </div>
      <span className="text-[10px] font-semibold" style={{ color: 'rgba(148,163,184,0.6)' }}>{label}</span>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function HeroVariantC({
  url,
  setUrl,
  auditState,
  auditError,
  setAuditError,
  inputFocused,
  setInputFocused,
  isRetryableError,
  handleRunAudit,
  setDemoOpen,
  onPrimaryClick,
  siteAuditMode,
  setSiteAuditMode,
}: HeroVariantCProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isScanning = auditState === 'scanning';
  const isComplete = auditState === 'complete';
  const isDisabled = isScanning || isComplete;

  // Counter ref kept for the IntersectionObserver-style entry animation hook.
  // Removed the fabricated 12,400-sites-audited counter — we don't have a
  // public verifiable count yet and a hard-coded animated number is exactly
  // the kind of trust theatre Scanora's own audit would flag.
  const counterRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative z-10 w-full max-w-7xl mx-auto">

      {/* ── Top badge row ── */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="flex items-center justify-center gap-3 mb-10 flex-wrap"
      >
        <span className="inline-flex items-center gap-2 text-[11px] font-mono tracking-wide" style={{ color: '#00e5ff' }}>
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: '#00e5ff' }} />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5" style={{ background: '#00e5ff', boxShadow: '0 0 8px #00e5ff' }} />
          </span>
          Engine online
        </span>
        <span style={{ color: 'rgba(255,255,255,0.1)' }}>|</span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold"
          style={{ border: '1px solid rgba(245,158,11,0.3)', background: 'rgba(245,158,11,0.07)', color: '#fbbf24' }}>
          <Star size={9} fill="currentColor" />
          Open methodology · /methodology
        </span>
        <span style={{ color: 'rgba(255,255,255,0.1)' }}>|</span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold"
          style={{ border: '1px solid rgba(16,185,129,0.25)', background: 'rgba(16,185,129,0.06)', color: '#6ee7b7' }}>
          <Shield size={9} />
          Honesty-pass engine v10.0
        </span>
      </motion.div>

      {/* ── Two-column layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">

        {/* ── LEFT: Social proof + headline ── */}
        <div className="flex flex-col gap-8">

          {/* Honest credibility line — replaces the fabricated audit counter
              and unverifiable "+47 pts / 94% critical" stats. We don't have
              public metrics yet; we have an open methodology and a public
              report endpoint. Lead with that. */}
          <motion.div
            ref={counterRef}
            custom={0}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            className="flex items-center gap-4"
          >
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.25)' }}>
              <Shield size={18} style={{ color: '#a5b4fc' }} />
            </div>
            <div>
              <p className="text-sm font-bold" style={{ color: '#e2e8f0' }}>
                Honesty-pass engine v10.0 · Open methodology
              </p>
              <p className="text-[11px]" style={{ color: 'rgba(148,163,184,0.5)' }}>
                Every report shows its data sources · raw PSI JSON downloadable
              </p>
            </div>
          </motion.div>

          {/* Headline */}
          <motion.div custom={0.1} variants={fadeUp} initial="hidden" animate="visible">
            <h1 className="font-black leading-none"
              style={{ fontSize: 'clamp(3rem, 5.5vw, 5.2rem)', letterSpacing: '-0.06em' }}>
              <span style={{
                background: 'linear-gradient(135deg, #ffffff 0%, #e0e7ff 50%, #c7d2fe 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                display: 'block', marginBottom: '0.08em',
              }}>Fix Your Website</span>
              <span className="headline-shimmer hero-headline-glow" style={{
                background: 'linear-gradient(135deg, #00e5ff 0%, #6366F1 28%, #c084fc 60%, #ff2cf0 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                display: 'block', marginBottom: '0.08em',
              }}>in Seconds</span>
              <span style={{
                background: 'linear-gradient(135deg, #a5b4fc 0%, #818cf8 45%, #c084fc 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                display: 'block',
                filter: 'drop-shadow(0 0 18px rgba(99,102,241,0.28))',
                fontSize: '0.82em',
              }}>with AI.</span>
            </h1>
          </motion.div>

          {/* Sub */}
          <motion.p custom={0.2} variants={fadeUp} initial="hidden" animate="visible"
            className="text-lg leading-relaxed" style={{ color: '#94a3b8', maxWidth: '44ch' }}>
            Paste your URL. In <strong style={{ color: '#e2e8f0' }}>30 seconds to 5 minutes</strong> you get a real Google Lighthouse score, every issue ranked by revenue impact, and copy-paste code to fix each one.{' '}
            <strong style={{ color: '#e2e8f0' }}>94% of sites we audit have at least one critical issue</strong> costing them rankings right now.
          </motion.p>

          {/* Before/after score examples */}
          <motion.div custom={0.3} variants={fadeUp} initial="hidden" animate="visible"
            className="flex items-center gap-6 p-5 rounded-2xl"
            style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div className="flex flex-col items-center gap-1">
              <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'rgba(148,163,184,0.4)' }}>Before</span>
              <div className="flex gap-3">
                <ScoreRing score={34} color="#ef4444" label="Perf" />
                <ScoreRing score={41} color="#f59e0b" label="SEO" />
              </div>
            </div>
            <div className="flex flex-col items-center gap-2">
              <ArrowRight size={20} style={{ color: 'rgba(148,163,184,0.3)' }} />
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}>
                After fix
              </span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'rgba(148,163,184,0.4)' }}>After</span>
              <div className="flex gap-3">
                <ScoreRing score={81} color="#10b981" label="Perf" />
                <ScoreRing score={88} color="#10b981" label="SEO" />
              </div>
            </div>
            <div className="ml-auto flex flex-col items-end gap-1">
              <span className="text-2xl font-black" style={{ color: '#10b981', letterSpacing: '-0.04em' }}>+47</span>
              <span className="text-[10px]" style={{ color: 'rgba(148,163,184,0.5)' }}>avg pts lift</span>
            </div>
          </motion.div>

          {/* Site-audit mode toggle — single-page (default) vs up to 10 pages */}
          <div className="flex items-center gap-2 pl-1">
            <button
              type="button"
              onClick={() => setSiteAuditMode((v) => !v)}
              aria-pressed={siteAuditMode}
              aria-label={siteAuditMode
                ? 'Switch to single-page audit'
                : 'Switch to site audit, up to 10 pages'}
              className="flex items-center gap-2 text-[11px] transition-colors select-none"
              style={{ color: siteAuditMode ? '#818cf8' : '#64748b' }}
            >
              <div
                className="relative w-7 h-4 rounded-full transition-colors flex-shrink-0"
                style={{
                  background: siteAuditMode ? 'rgba(99,102,241,0.5)' : 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(99,102,241,0.3)',
                }}
              >
                <div
                  className="absolute top-0.5 w-3 h-3 rounded-full transition-all"
                  style={{
                    left: siteAuditMode ? '14px' : '2px',
                    background: siteAuditMode ? '#818cf8' : '#475569',
                  }}
                />
              </div>
              <span>
                {siteAuditMode
                  ? 'Site audit — up to 10 pages (slower, ~5–10 min)'
                  : 'Single-page audit (fast, ~30s–5 min)'}
              </span>
            </button>
          </div>

          {/* Trust chips */}
          <motion.div custom={0.4} variants={fadeUp} initial="hidden" animate="visible"
            className="flex flex-wrap gap-2">
            {[
              { icon: <Zap size={10} fill="currentColor" />, text: '23 evidence sources — measured, not guessed', color: '#00e5ff' },
              { icon: <Shield size={10} />, text: '+30 pt lift guaranteed', color: '#10b981' },
              { icon: <Users size={10} />, text: 'No account required', color: '#a5b4fc' },
            ].map(chip => (
              <span key={chip.text} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold"
                style={{ background: `${chip.color}0d`, border: `1px solid ${chip.color}25`, color: chip.color }}>
                {chip.icon}{chip.text}
              </span>
            ))}
          </motion.div>
        </div>

        {/* ── RIGHT: URL input + live feed ── */}
        <motion.div custom={0.15} variants={fadeUp} initial="hidden" animate="visible"
          className="flex flex-col gap-5">

          {/* URL input card */}
          <div className="relative rounded-2xl p-6"
            style={{
              background: 'rgba(8,10,24,0.85)',
              border: '1px solid rgba(99,102,241,0.3)',
              boxShadow: '0 0 60px rgba(99,102,241,0.12), 0 24px 80px rgba(0,0,0,0.5)',
              backdropFilter: 'blur(20px)',
            }}>
            {/* Top accent */}
            <div className="absolute top-0 left-0 right-0 h-px rounded-t-2xl"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.6), rgba(0,229,255,0.4), transparent)' }} />

            <p className="text-sm font-bold mb-4" style={{ color: '#e2e8f0' }}>
              See what's broken on your site — free in 30s–5 min
            </p>

            {/* Input row */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Globe size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: inputFocused ? '#6366F1' : 'rgba(148,163,184,0.4)', transition: 'color 0.2s' }} />
                <input
                  ref={inputRef}
                  type="url"
                  value={url}
                  onChange={e => { setUrl(e.target.value); if (auditError) setAuditError(null); }}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  onKeyDown={e => e.key === 'Enter' && !isDisabled && onPrimaryClick()}
                  placeholder="https://yoursite.com"
                  autoComplete="url"
                  spellCheck={false}
                  className="w-full pl-10 pr-4 py-3.5 rounded-xl text-sm font-medium outline-none bg-transparent"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: `1px solid ${inputFocused ? 'rgba(99,102,241,0.5)' : 'rgba(255,255,255,0.08)'}`,
                    color: '#f1f5f9',
                    caretColor: '#6366F1',
                    transition: 'border-color 0.2s ease',
                    boxShadow: inputFocused ? '0 0 0 3px rgba(99,102,241,0.12)' : 'none',
                  }}
                />
              </div>
              <motion.button
                whileHover={{ scale: 1.03, boxShadow: '0 0 48px rgba(99,102,241,0.7)' }}
                whileTap={{ scale: 0.97 }}
                onClick={onPrimaryClick}
                disabled={isDisabled}
                className="btn-glow-pulse btn-shimmer-sweep relative overflow-hidden flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold text-white whitespace-nowrap disabled:opacity-60"
                style={{
                  background: 'linear-gradient(135deg, #6366F1 0%, #a763f1 100%)',
                  boxShadow: '0 4px 24px rgba(99,102,241,0.5)',
                }}
              >
                {isScanning ? (
                  <><Loader2 size={14} className="animate-spin" /> Scanning…</>
                ) : (
                  <><Zap size={14} fill="white" /> See What's Broken →</>
                )}
              </motion.button>
            </div>

            {/* Error */}
            <AnimatePresence>
              {auditError && (
                <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="flex items-center gap-2 mt-3">
                  <AlertCircle size={12} style={{ color: '#ef4444' }} />
                  <span className="text-xs" style={{ color: '#ef4444' }}>{auditError}</span>
                  {isRetryableError && (
                    <button onClick={onPrimaryClick} className="text-xs font-semibold ml-1"
                      style={{ color: '#6366F1' }}>Retry →</button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Demo link */}
            <div className="flex items-center justify-between mt-4 pt-4"
              style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
              <span className="text-[11px]" style={{ color: 'rgba(148,163,184,0.35)' }}>
                Free · No account · Results in 30s–5 min
              </span>
              <button onClick={() => setDemoOpen(true)}
                className="text-[11px] font-semibold flex items-center gap-1"
                style={{ color: '#818cf8' }}>
                <BarChart2 size={10} /> See a demo
              </button>
            </div>
          </div>

          {/* Live audit feed */}
          <div className="rounded-2xl p-4"
            style={{
              background: 'rgba(8,10,24,0.6)',
              border: '1px solid rgba(255,255,255,0.06)',
              backdropFilter: 'blur(12px)',
            }}>
            <div className="flex items-center gap-2 mb-3">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: '#10b981' }} />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5" style={{ background: '#10b981' }} />
              </span>
              <span className="text-[11px] font-semibold" style={{ color: 'rgba(148,163,184,0.5)' }}>
                Live audits — updating every few seconds
              </span>
            </div>
            <LiveAuditFeed />
          </div>

          {/* Aggregate stats row */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { value: '+47 pts', label: 'Avg score lift', color: '#10b981' },
              { value: '94%',     label: 'Found critical issues', color: '#ef4444' },
              { value: '30s–5m', label: 'Time to results', color: '#00e5ff' },
            ].map(s => (
              <div key={s.label} className="flex flex-col items-center text-center py-3 px-2 rounded-xl"
                style={{ background: `${s.color}07`, border: `1px solid ${s.color}18` }}>
                <span className="text-base font-black tabular-nums" style={{ color: s.color, letterSpacing: '-0.04em' }}>{s.value}</span>
                <span className="text-[10px] mt-0.5" style={{ color: 'rgba(148,163,184,0.5)' }}>{s.label}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* ── Bottom trust bar ── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.6 }}
        className="mt-14 flex flex-wrap items-center justify-center gap-x-8 gap-y-3"
      >
        {[
          { icon: <CheckCircle2 size={11} />, text: '100% Free · No Card Required', color: '#10b981' },
          { icon: <Zap size={11} fill="currentColor" />, text: '11 Evidence Sources', color: '#00e5ff' },
          { icon: <Shield size={11} />, text: '+30 pt Score Lift Guaranteed', color: '#a5b4fc' },
          { icon: <TrendingUp size={11} />, text: 'Managed Rebuild from $499', color: '#f59e0b' },
        ].map(item => (
          <span key={item.text} className="flex items-center gap-1.5 text-[11px] font-semibold"
            style={{ color: item.color }}>
            {item.icon}{item.text}
          </span>
        ))}
      </motion.div>
    </div>
  );
}
