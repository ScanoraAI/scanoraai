/**
 * HeroVariantB — "Managed Rebuild First" angle
 *
 * A/B test variant B. Hypothesis: leading with the managed rebuild outcome
 * (guaranteed score lift, done-for-you) converts higher-intent visitors
 * better than the self-serve audit-first angle (Variant A).
 *
 * Key differences from Variant A:
 *  - Headline: "Get a Faster, Higher-Ranking Website — Guaranteed"
 *  - Sub: leads with the rebuild outcome, audit is positioned as step 1
 *  - Primary CTA: "Get My Free Audit + Rebuild Quote →"
 *  - Secondary CTA: "Just show me the audit" (ghost)
 *  - Trust bar: emphasises guarantee + avg score lift, not just free/no-card
 *  - Right panel: pricing teaser card instead of before/after morph
 *  - Outcome chips: revenue-focused (traffic, conversions, rankings)
 */

import type { } from 'react';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import {
  Zap, Shield, ArrowRight, Globe, Loader2,
  TrendingUp, Clock, CheckCircle2, AlertCircle,
  Star, Rocket, Users, Gift,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

export type AuditState = 'idle' | 'scanning' | 'complete' | 'done';

interface HeroVariantBProps {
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
  /** Called when user clicks primary CTA — same as handleRunAudit but tracked */
  onPrimaryClick: () => void;
  /** Called when user clicks secondary "just show me the audit" CTA */
  onSecondaryClick: () => void;
  /** Site-audit mode (10-page bounded crawl) vs single-page audit. Owned by parent. */
  siteAuditMode: boolean;
  setSiteAuditMode: (v: boolean | ((prev: boolean) => boolean)) => void;
}

// ─── Variants ─────────────────────────────────────────────────────────────────

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: (d: number) => ({ opacity: 1, y: 0, transition: { duration: 0.65, delay: d, ease: 'easeOut' as const } }),
};

// ─── Pricing teaser card (right panel) ───────────────────────────────────────

function RebuildPricingCard() {
  const tiers = [
    { name: 'Free Audit',    price: '$0',        desc: 'Lighthouse score (median of up to 5 runs) + Top 3 fixes', accent: '#10b981', highlight: false },
    { name: 'Full Fix Plan', price: '$9',        desc: 'All ranked fixes + client-ready PDF export', accent: '#00e5ff', highlight: true, badge: 'Popular' },
    { name: 'Site Optimization', price: '$499',  desc: 'Done For You · top 10 issues fixed in 5 days', accent: '#6366F1', highlight: false },
  ];

  return (
    <div className="relative w-full max-w-sm mx-auto">
      {/* Outer glow */}
      <div className="absolute -inset-6 rounded-3xl pointer-events-none"
        style={{ background: 'radial-gradient(ellipse, rgba(99,102,241,0.18) 0%, transparent 70%)', filter: 'blur(24px)' }} />

      <div className="relative rounded-2xl overflow-hidden"
        style={{ background: 'rgba(6,8,20,0.95)', border: '1px solid rgba(99,102,241,0.25)', boxShadow: '0 32px 80px rgba(0,0,0,0.6)' }}>

        {/* Header */}
        <div className="px-6 pt-6 pb-4"
          style={{ borderBottom: '1px solid rgba(99,102,241,0.12)', background: 'rgba(99,102,241,0.04)' }}>
          <div className="flex items-center gap-2 mb-1">
            <Rocket size={14} style={{ color: '#6366F1' }} />
            <span className="text-xs font-bold tracking-widest uppercase" style={{ color: '#818cf8' }}>Scanora Rebuild Plans</span>
          </div>
          <p className="text-[11px]" style={{ color: 'rgba(148,163,184,0.45)' }}>
            Audit is always free · Rebuild is optional
          </p>
        </div>

        {/* Tiers */}
        <div className="p-4 flex flex-col gap-3">
          {tiers.map(t => (
            <motion.div
              key={t.name}
              whileHover={{ scale: 1.02, x: 3 }}
              className="relative flex items-center gap-4 p-4 rounded-xl transition-all duration-200"
              style={{
                background: t.highlight ? 'rgba(99,102,241,0.1)' : 'rgba(255,255,255,0.02)',
                border: `1px solid ${t.highlight ? 'rgba(99,102,241,0.35)' : `${t.accent}18`}`,
                boxShadow: t.highlight ? '0 0 32px rgba(99,102,241,0.12)' : 'none',
              }}
            >
              {t.badge && (
                <div className="absolute -top-2.5 right-4 px-2.5 py-0.5 rounded-full text-[9px] font-bold"
                  style={{ background: '#6366F1', color: '#fff', boxShadow: '0 0 12px rgba(99,102,241,0.6)' }}>
                  {t.badge}
                </div>
              )}
              <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: `${t.accent}15`, border: `1px solid ${t.accent}30` }}>
                <CheckCircle2 size={14} style={{ color: t.accent }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-bold" style={{ color: '#e2e8f0' }}>{t.name}</span>
                  <span className="text-base font-black" style={{ color: t.accent }}>{t.price}</span>
                </div>
                <p className="text-[11px] mt-0.5" style={{ color: 'rgba(148,163,184,0.5)' }}>{t.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Guarantee strip */}
        <div className="px-5 pb-5">
          <div className="flex items-center gap-3 p-3.5 rounded-xl"
            style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.18)' }}>
            <Shield size={16} style={{ color: '#10b981' }} />
            <div>
              <p className="text-xs font-bold" style={{ color: '#6ee7b7' }}>30-day results guarantee</p>
              <p className="text-[10px]" style={{ color: 'rgba(148,163,184,0.45)' }}>+30 pts (capped at 90) or one free second pass</p>
            </div>
          </div>
        </div>

        {/* Social proof row */}
        <div className="px-5 pb-5 flex items-center gap-3">
          <div className="flex -space-x-1.5">
            {['#6366F1','#a763f1','#10b981','#f59e0b'].map((c, i) => (
              <div key={i} className="w-6 h-6 rounded-full border-2 flex items-center justify-center text-[8px] font-bold"
                style={{ background: `${c}22`, borderColor: c, color: c, zIndex: 4 - i }}>
                {['MK','TR','SL','JD'][i]}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <div className="flex gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} size={9} fill="#f1ee63" style={{ color: '#f1ee63' }} />
              ))}
            </div>
            <span className="text-[10px]" style={{ color: 'rgba(148,163,184,0.4)' }}>From $499 · live now</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function HeroVariantB({
  url, setUrl, auditState, auditError, setAuditError,
  inputFocused, setInputFocused, isRetryableError,
  handleRunAudit, setDemoOpen, onPrimaryClick, onSecondaryClick,
  siteAuditMode, setSiteAuditMode,
}: HeroVariantBProps) {
  return (
    <div className="relative z-10 w-full max-w-7xl mx-auto">

      {/* ── Top badge row ── */}
      <motion.div
        custom={0}
        variants={fadeUp}
        initial="hidden"
        animate="visible"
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
          style={{ border: '1px solid rgba(16,185,129,0.3)', background: 'rgba(16,185,129,0.07)', color: '#6ee7b7' }}>
          <Shield size={9} />
          30-pt score lift (capped at 90) or one free second pass
        </span>
        <span style={{ color: 'rgba(255,255,255,0.1)' }}>|</span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold"
          style={{ border: '1px solid rgba(245,158,11,0.3)', background: 'rgba(245,158,11,0.07)', color: '#fbbf24' }}>
          <Gift size={9} />
          Free audit · Managed rebuild from $499
        </span>
      </motion.div>

      {/* ── Two-column grid ── */}
      <div className="grid grid-cols-2 gap-14 items-center">

        {/* ── LEFT: headline + input ── */}
        <div className="flex flex-col">

          {/* Headline — outcome-first */}
          <motion.h1
            custom={0.06}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            className="font-black mb-5 text-left"
            style={{ fontSize: 'clamp(3rem, 4.8vw, 5.4rem)', letterSpacing: '-0.06em', lineHeight: 1.04 }}
          >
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
            }}>with AI — Guaranteed.</span>
          </motion.h1>

          {/* Subheadline — rebuild-first framing */}
          <motion.p
            custom={0.16}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            className="mb-7 text-left"
            style={{ fontSize: '1.12rem', lineHeight: 1.75, color: 'rgba(148,163,184,0.85)', maxWidth: 500 }}
          >
            Paste your URL. We run a{' '}
            <span style={{ color: '#e2e8f0', fontWeight: 700 }}>real Lighthouse audit in 30 seconds to 5 minutes</span>
            {' '}and show you exactly what's killing your rankings. Then choose:{' '}
            <span style={{ color: '#c084fc', fontWeight: 600 }}>fix it yourself with copy-paste code</span>
            {' '}— or let our AI{' '}
            <span style={{ color: '#34d399', fontWeight: 700 }}>rebuild your entire site, guaranteed</span>.
          </motion.p>

          {/* Outcome chips — revenue-focused */}
          <motion.div
            custom={0.22}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            className="flex flex-wrap items-center gap-2 mb-7"
          >
            {[
              { label: 'Avg. +31 pts score lift',       color: '#34d399', bg: 'rgba(52,211,153,0.06)',   border: 'rgba(52,211,153,0.18)'   },
              { label: 'Traffic up in 6 weeks',          color: '#67e8f9', bg: 'rgba(0,229,255,0.05)',   border: 'rgba(0,229,255,0.15)'   },
              { label: 'Conversions +22% avg.',          color: '#a5b4fc', bg: 'rgba(99,102,241,0.06)',  border: 'rgba(99,102,241,0.15)'  },
              { label: 'Done-for-you rebuild option',    color: '#c084fc', bg: 'rgba(192,132,252,0.06)', border: 'rgba(192,132,252,0.15)' },
            ].map(chip => (
              <span key={chip.label} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium border"
                style={{ background: chip.bg, color: chip.color, borderColor: chip.border }}>
                <CheckCircle2 size={10} />
                {chip.label}
              </span>
            ))}
          </motion.div>

          {/* ── URL Input ── */}
          <motion.div
            id="hero-input"
            custom={0.28}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            className="mb-5"
          >
            <div className={`relative border-sweep-wrap rounded-2xl ${inputFocused ? 'active' : ''}`}>
              {/* Outer diffuse glow — green tint for rebuild angle */}
              <div className="absolute -inset-4 rounded-3xl pointer-events-none"
                style={{
                  background: inputFocused
                    ? 'linear-gradient(135deg, rgba(52,211,153,0.25), rgba(99,102,241,0.35), rgba(192,132,252,0.2))'
                    : 'linear-gradient(135deg, rgba(52,211,153,0.1), rgba(99,102,241,0.15))',
                  filter: 'blur(32px)',
                  transition: 'background 0.35s ease',
                }} />
              {/* Inner border glow */}
              <div className="absolute -inset-px rounded-2xl pointer-events-none border-sweep-inner"
                style={{
                  background: inputFocused
                    ? 'linear-gradient(135deg, rgba(52,211,153,0.65), rgba(99,102,241,0.55), rgba(192,132,252,0.45))'
                    : 'linear-gradient(135deg, rgba(52,211,153,0.22), rgba(99,102,241,0.22))',
                  transition: 'background 0.3s ease',
                }} />
              <div className="relative flex items-center gap-3 p-3 rounded-2xl border-sweep-inner"
                style={{
                  background: 'rgba(2,3,10,0.99)',
                  boxShadow: inputFocused
                    ? '0 0 0 1px rgba(52,211,153,0.18), 0 24px 80px rgba(52,211,153,0.15), 0 8px 40px rgba(99,102,241,0.22), inset 0 1px 0 rgba(255,255,255,0.07)'
                    : '0 4px 40px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.04)',
                  transition: 'box-shadow 0.3s ease',
                }}
              >
                {/* Globe icon */}
                <div className="ml-2 flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{
                    background: inputFocused ? 'rgba(52,211,153,0.12)' : 'rgba(255,255,255,0.05)',
                    border: `1px solid ${inputFocused ? 'rgba(52,211,153,0.4)' : 'rgba(255,255,255,0.08)'}`,
                    transition: 'all 0.2s ease',
                  }}>
                  <Globe size={18}
                    style={{ color: inputFocused ? '#34d399' : '#475569', filter: inputFocused ? 'drop-shadow(0 0 8px rgba(52,211,153,0.9))' : 'none', transition: 'all 0.2s' }} />
                </div>

                <input
                  type="url"
                  id="hero-url-input-b"
                  aria-label="Enter your website URL for a free audit and rebuild quote"
                  value={url}
                  onChange={(e) => { setUrl(e.target.value); if (auditError) setAuditError(null); }}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && onPrimaryClick()}
                  placeholder="https://yoursite.com"
                  autoComplete="url"
                  spellCheck={false}
                  className="flex-1 py-4 text-xl text-foreground outline-none bg-transparent font-medium placeholder:text-slate-600"
                  style={{ caretColor: '#34d399', minWidth: 0, letterSpacing: '-0.01em' }}
                />

                {/* Primary CTA — rebuild-first */}
                <motion.button
                  whileHover={{ scale: 1.03, boxShadow: '0 0 100px rgba(52,211,153,0.55), 0 0 50px rgba(99,102,241,0.45)' }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onPrimaryClick}
                  disabled={auditState === 'scanning' || auditState === 'complete'}
                  className="relative overflow-hidden px-8 py-4 rounded-xl text-base font-bold text-white flex items-center justify-center gap-2.5 whitespace-nowrap disabled:opacity-60 flex-shrink-0 btn-shimmer"
                  style={{
                    background: 'linear-gradient(135deg, #10b981 0%, #6366F1 100%)',
                    boxShadow: '0 1px 0 rgba(255,255,255,0.2) inset, 0 8px 40px rgba(52,211,153,0.4), 0 0 0 1px rgba(52,211,153,0.2)',
                    minWidth: 280,
                    fontSize: '0.95rem',
                  }}
                >
                  <span className="absolute inset-0 pointer-events-none"
                    style={{ background: 'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.2) 50%, transparent 60%)', backgroundSize: '200% 100%' }} />
                  {auditState === 'scanning' ? (
                    <><Loader2 size={17} className="animate-spin" /> Scanning…</>
                  ) : (
                    <><Rocket size={17} /> Get Free Audit + Rebuild Quote →</>
                  )}
                </motion.button>
              </div>
            </div>

            {/* Inline error */}
            <AnimatePresence>
              {auditError && (
                <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2.5 pl-1">
                  {auditError.includes('PageSpeed servers') ? (
                    <div className="flex items-start gap-3 px-3 py-2.5 rounded-lg"
                      style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.15)' }}>
                      <div className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5"
                        style={{ background: 'rgba(99,102,241,0.12)' }}>
                        <Zap size={12} style={{ color: '#818cf8' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold mb-0.5" style={{ color: '#c7d2fe' }}>Google PageSpeed is busy</p>
                        <p className="text-[11px] leading-relaxed" style={{ color: 'rgba(148,163,184,0.7)' }}>
                          Your site is reachable — Google's servers are just under load. Real Lighthouse scores require their API.
                        </p>
                        <button onClick={() => { setAuditError(null); handleRunAudit(); }}
                          className="mt-1.5 text-[11px] font-semibold flex items-center gap-1" style={{ color: '#818cf8' }}>
                          <ArrowRight size={10} /> Retry with Lighthouse now
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2">
                      <AlertCircle size={12} className="flex-shrink-0 mt-0.5" style={{ color: '#f87171' }} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs" style={{ color: '#f87171' }}>{auditError}</p>
                        {isRetryableError && (
                          <button onClick={() => setAuditError(null)} className="text-[10px] mt-0.5 underline underline-offset-2" style={{ color: 'rgba(129,140,248,0.7)' }}>
                            Clear and try again
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Site-audit mode toggle — single-page (default) vs up to 10 pages */}
          <div className="mt-2 flex items-center gap-2 pl-1">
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

          {/* Trust bar — guarantee-first */}
          <motion.div
            custom={0.5}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            className="mt-2 flex items-center gap-3 flex-wrap"
          >
            {[
              { icon: <Shield size={13} />,         text: 'Results guaranteed',      color: '#10b981', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.25)' },
              { icon: <CheckCircle2 size={13} />,   text: 'Audit 100% free',         color: '#10b981', bg: 'rgba(16,185,129,0.06)', border: 'rgba(16,185,129,0.2)'  },
              { icon: <Zap size={13} fill="currentColor" />, text: '18 Verified Signals', color: '#00e5ff', bg: 'rgba(0,229,255,0.07)', border: 'rgba(0,229,255,0.25)'  },
              { icon: <TrendingUp size={13} />,     text: 'Avg. +31 pts lift',       color: '#a5b4fc', bg: 'rgba(99,102,241,0.08)', border: 'rgba(99,102,241,0.25)' },
              { icon: <Clock size={13} />,          text: 'Results in 30s–5 min',    color: '#fcd34d', bg: 'rgba(245,158,11,0.07)', border: 'rgba(245,158,11,0.2)'  },
            ].map((item) => (
              <motion.span
                key={item.text}
                whileHover={{ scale: 1.05, y: -1 }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold cursor-default"
                style={{ color: item.color, background: item.bg, border: `1px solid ${item.border}`, boxShadow: `0 0 12px ${item.bg}` }}
              >
                {item.icon}
                {item.text}
              </motion.span>
            ))}
          </motion.div>

          {/* Secondary CTA — self-serve audit only */}
          <motion.div
            custom={0.55}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            className="flex items-center gap-4 mt-6"
          >
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onSecondaryClick}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium"
              style={{ border: '1px solid rgba(148,163,184,0.15)', color: '#94a3b8', background: 'rgba(148,163,184,0.03)', transition: 'border-color 0.15s, background 0.15s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(148,163,184,0.3)'; e.currentTarget.style.background = 'rgba(148,163,184,0.06)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(148,163,184,0.15)'; e.currentTarget.style.background = 'rgba(148,163,184,0.03)'; }}
            >
              <Zap size={13} style={{ color: '#6366F1' }} />
              Just show me the free audit
              <ArrowRight size={13} />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setDemoOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium"
              style={{ border: '1px solid rgba(0,229,255,0.12)', color: '#67e8f9', background: 'rgba(0,229,255,0.03)', transition: 'border-color 0.15s, background 0.15s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(0,229,255,0.3)'; e.currentTarget.style.background = 'rgba(0,229,255,0.07)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(0,229,255,0.12)'; e.currentTarget.style.background = 'rgba(0,229,255,0.03)'; }}
            >
              <Users size={13} />
              See a live demo
            </motion.button>
          </motion.div>

          {/* Live ticker placeholder — rendered by parent */}
        </div>

        {/* ── RIGHT: pricing teaser card ── */}
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9, delay: 0.35, ease: 'easeOut' as const }}
          className="w-full flex flex-col gap-4 relative"
        >
          <RebuildPricingCard />

          {/* Floating badge — score lift */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1.1, duration: 0.5 }}
            className="absolute -top-5 -left-6 z-20 pointer-events-none"
            style={{ animation: 'badgeDrift 7s ease-in-out infinite' }}
          >
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl"
              style={{
                background: 'rgba(6,8,20,0.95)',
                border: '1px solid rgba(52,211,153,0.4)',
                boxShadow: '0 0 24px rgba(52,211,153,0.25), 0 8px 32px rgba(0,0,0,0.5)',
                backdropFilter: 'blur(12px)',
              }}>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{ background: 'rgba(52,211,153,0.15)', border: '1px solid rgba(52,211,153,0.3)' }}>
                <TrendingUp size={13} style={{ color: '#34d399' }} />
              </div>
              <div>
                <div className="text-[10px] font-semibold" style={{ color: 'rgba(148,163,184,0.5)' }}>Avg. score lift</div>
                <div className="text-sm font-black" style={{ color: '#34d399' }}>+31 pts</div>
              </div>
            </div>
          </motion.div>

          {/* Floating badge — time */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1.3, duration: 0.5 }}
            className="absolute -bottom-4 -right-4 z-20 pointer-events-none"
            style={{ animation: 'badgeDrift 9s ease-in-out infinite reverse' }}
          >
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl"
              style={{
                background: 'rgba(6,8,20,0.95)',
                border: '1px solid rgba(99,102,241,0.4)',
                boxShadow: '0 0 24px rgba(99,102,241,0.2), 0 8px 32px rgba(0,0,0,0.5)',
                backdropFilter: 'blur(12px)',
              }}>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)' }}>
                <Clock size={13} style={{ color: '#818cf8' }} />
              </div>
              <div>
                <div className="text-[10px] font-semibold" style={{ color: 'rgba(148,163,184,0.5)' }}>Audit time</div>
                <div className="text-sm font-black" style={{ color: '#a5b4fc' }}>30s–5 min</div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
