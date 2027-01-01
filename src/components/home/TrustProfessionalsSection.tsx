/**
 * TrustProfessionalsSection — "Why Professionals Trust ScanoraAI"
 *
 * A compact, high-trust credibility section that sits between the engine
 * transparency section and pricing. Emphasises real data, methodology
 * transparency, and the early-access framing.
 */
import { motion, useInView } from 'motion/react';
import { Shield, BarChart2, RefreshCw, Users, CheckCircle2, Zap, Lock, Eye, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useRef } from 'react';


const PILLARS = [
  {
    icon: <BarChart2 size={22} />,
    color: '#00e5ff',
    glow: 'rgba(0,229,255,0.22)',
    bg: 'rgba(0,229,255,0.07)',
    border: 'rgba(0,229,255,0.22)',
    title: 'Real data, not estimates',
    desc: 'Every score comes from a live HTTP request to your site. We never simulate, cache, or guess. If Google PageSpeed is unavailable, we tell you — we never substitute a fake score.',
    badge: 'Verified',
    badgeColor: '#10b981',
  },
  {
    icon: <RefreshCw size={22} />,
    color: '#6366F1',
    glow: 'rgba(99,102,241,0.22)',
    bg: 'rgba(99,102,241,0.07)',
    border: 'rgba(99,102,241,0.22)',
    title: 'median of up to 5 runs',
    desc: 'Lighthouse scores vary run-to-run by ±5–10 points. We fire 5 independent PSI audits per device and take the median — giving you a stable, reproducible number, not a lucky outlier.',
    badge: 'Stable',
    badgeColor: '#6366F1',
  },
  {
    icon: <Eye size={22} />,
    color: '#a763f1',
    glow: 'rgba(167,99,241,0.22)',
    bg: 'rgba(167,99,241,0.07)',
    border: 'rgba(167,99,241,0.22)',
    title: 'Full audit trail',
    desc: 'Every result links back to its source. Lighthouse score? Verify it on pagespeed.web.dev. TLS grade? Check it on SSL Labs. We show our work — no black boxes.',
    badge: 'Transparent',
    badgeColor: '#a763f1',
  },
  {
    icon: <Users size={22} />,
    color: '#10b981',
    glow: 'rgba(16,185,129,0.22)',
    bg: 'rgba(16,185,129,0.07)',
    border: 'rgba(16,185,129,0.22)',
    title: 'Human-reviewed managed rebuilds',
    desc: 'AI generates the fix plan. A human engineer reviews every managed rebuild before delivery. You get AI speed with professional accountability — not a fully automated black box.',
    badge: 'Accountable',
    badgeColor: '#10b981',
  },
  {
    icon: <Lock size={22} />,
    color: '#f59e0b',
    glow: 'rgba(245,158,11,0.22)',
    bg: 'rgba(245,158,11,0.07)',
    border: 'rgba(245,158,11,0.22)',
    title: 'Open methodology',
    desc: 'Our full scoring formula, signal weights, and data sources are published at /methodology. You can audit our engine the same way we audit yours.',
    badge: 'Open',
    badgeColor: '#f59e0b',
  },
  {
    icon: <Zap size={22} />,
    color: '#c084fc',
    glow: 'rgba(192,132,252,0.22)',
    bg: 'rgba(192,132,252,0.07)',
    border: 'rgba(192,132,252,0.22)',
    title: 'Confidence intervals documented',
    desc: 'We publish the ±5pt Lighthouse variance window in our methodology. You always know the precision of your score — not just the number.',
    badge: 'Honest',
    badgeColor: '#c084fc',
  },
];

export default function TrustProfessionalsSection() {
  return (
    <section
      className="relative py-20 overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #060818 0%, #04050f 100%)' }}
    >
      {/* Grid overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      {/* Ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% 50%, rgba(99,102,241,0.06) 0%, transparent 70%)',
        }}
      />
      {/* Top divider */}
      <div
        className="absolute top-0 inset-x-0 h-px"
        style={{
          background:
            'linear-gradient(90deg, transparent, rgba(99,102,241,0.4), rgba(0,229,255,0.3), transparent)',
        }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55 }}
          className="text-center mb-14"
        >
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-5 text-xs font-bold uppercase tracking-widest"
            style={{
              background: 'rgba(99,102,241,0.1)',
              border: '1px solid rgba(99,102,241,0.3)',
              color: '#818cf8',
              boxShadow: '0 0 20px rgba(99,102,241,0.12)',
            }}
          >
            <Shield size={11} /> Why Professionals Trust ScanoraAI
          </div>
          <h2
            className="font-black text-white mb-4"
            style={{
              fontSize: 'clamp(1.9rem, 3.5vw, 2.8rem)',
              letterSpacing: '-0.04em',
              lineHeight: 1.1,
            }}
          >
            Built on{' '}
            <span
              style={{
                background: 'linear-gradient(135deg, #00e5ff, #6366F1)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              radical transparency
            </span>
          </h2>
          <p
            className="text-sm leading-relaxed mx-auto"
            style={{ color: 'rgba(148,163,184,0.7)', maxWidth: '52ch' }}
          >
            We publish our scoring formula, data sources, and confidence intervals.
            Every result is independently verifiable. No black boxes — ever.
          </p>
        </motion.div>

        {/* Pillars grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-14">
          {PILLARS.map((p, i) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: i * 0.07 }}
              whileHover={{ y: -4 }}
              className="relative flex flex-col gap-4 p-6 rounded-2xl"
              style={{
                background: 'rgba(255,255,255,0.025)',
                border: `1px solid ${p.border}`,
                backdropFilter: 'blur(16px)',
                boxShadow: `0 0 0 1px rgba(255,255,255,0.03), 0 8px 32px rgba(0,0,0,0.4), 0 0 40px ${p.glow}`,
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
              }}
            >
              {/* Top accent line */}
              <div
                className="absolute top-0 inset-x-0 h-px rounded-t-2xl"
                style={{
                  background: `linear-gradient(90deg, transparent, ${p.color}80, transparent)`,
                }}
              />

              {/* Icon + badge row */}
              <div className="flex items-start justify-between">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{
                    background: p.bg,
                    border: `1px solid ${p.border}`,
                    color: p.color,
                    boxShadow: `0 0 20px ${p.glow}`,
                  }}
                >
                  {p.icon}
                </div>
                <span
                  className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full"
                  style={{
                    background: `${p.badgeColor}15`,
                    border: `1px solid ${p.badgeColor}35`,
                    color: p.badgeColor,
                  }}
                >
                  {p.badge}
                </span>
              </div>

              {/* Text */}
              <div>
                <div
                  className="text-sm font-bold text-white mb-2"
                  style={{ letterSpacing: '-0.01em' }}
                >
                  {p.title}
                </div>
                <div
                  className="text-xs leading-relaxed"
                  style={{ color: 'rgba(148,163,184,0.72)' }}
                >
                  {p.desc}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Early Access counter strip */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="relative flex flex-col sm:flex-row items-center justify-between gap-6 p-7 rounded-2xl overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(99,102,241,0.1) 0%, rgba(0,229,255,0.05) 100%)',
            border: '1px solid rgba(99,102,241,0.3)',
            boxShadow: '0 0 60px rgba(99,102,241,0.1)',
          }}
        >
          {/* Accent line */}
          <div
            className="absolute top-0 inset-x-0 h-[2px]"
            style={{
              background:
                'linear-gradient(90deg, transparent, #6366f1, #00e5ff, #a763f1, transparent)',
              boxShadow: '0 0 12px rgba(99,102,241,0.5)',
            }}
          />

          <div className="text-center sm:text-left">
            <div
              className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest mb-2 px-3 py-1 rounded-full"
              style={{ color: '#818cf8', background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.3)' }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              Early Access — Now Open
            </div>
            <div
              className="text-2xl font-black text-white mb-1"
              style={{ letterSpacing: '-0.04em' }}
            >
              Be Among the First 500 Users
            </div>
            <p className="text-sm" style={{ color: 'rgba(148,163,184,0.7)' }}>
              ScanoraAI launched in 2025. Join early — shape the product and get
              priority support.
            </p>
          </div>

          <div className="flex flex-col items-center gap-3 flex-shrink-0">
            {/* Early access badge — no fake counter */}
            <div
              className="flex items-center gap-3 px-6 py-4 rounded-xl"
              style={{
                background: 'rgba(4,5,16,0.9)',
                border: '1px solid rgba(99,102,241,0.3)',
                backdropFilter: 'blur(16px)',
              }}
            >
              <div className="text-center">
                <div className="flex items-center justify-center gap-1.5 mb-1">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: '#00e5ff' }} />
                    <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: '#00e5ff' }} />
                  </span>
                  <span className="text-2xl font-black tabular-nums" style={{ color: '#00e5ff', letterSpacing: '-0.05em', textShadow: '0 0 24px rgba(0,229,255,0.6)' }}>
                    Early Access
                  </span>
                </div>
                <div
                  className="text-[10px] font-bold uppercase tracking-widest"
                  style={{ color: 'rgba(148,163,184,0.5)' }}
                >
                  Now Open · Limited Spots
                </div>
              </div>
              <div
                className="w-px h-10 self-center"
                style={{ background: 'rgba(99,102,241,0.25)' }}
              />
              <div className="text-center">
                <div className="flex items-center gap-1 mb-0.5">
                  {[...Array(5)].map((_, i) => (
                    <CheckCircle2
                      key={i}
                      size={12}
                      style={{ color: '#10b981' }}
                    />
                  ))}
                </div>
                <div
                  className="text-[10px] font-bold uppercase tracking-widest"
                  style={{ color: 'rgba(148,163,184,0.5)' }}
                >
                  Free Forever
                </div>
              </div>
            </div>

            <Link
              to="/#hero-input"
              onClick={(e) => {
                e.preventDefault();
                if (typeof window !== 'undefined') {
                  const el = document.getElementById('hero-input');
                  if (el) {
                    const top =
                      el.getBoundingClientRect().top +
                      window.scrollY -
                      96;
                    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
                  }
                }
              }}
              className="w-full text-center py-3 px-8 rounded-xl text-sm font-black text-white flex items-center justify-center gap-2"
              style={{
                background: 'linear-gradient(135deg, #6366f1, #a763f1)',
                boxShadow: '0 0 28px rgba(99,102,241,0.4)',
                transition: 'box-shadow 0.15s, transform 0.15s',
                textDecoration: 'none',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.boxShadow =
                  '0 0 48px rgba(99,102,241,0.65)';
                (e.currentTarget as HTMLAnchorElement).style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.boxShadow =
                  '0 0 28px rgba(99,102,241,0.4)';
                (e.currentTarget as HTMLAnchorElement).style.transform = 'translateY(0)';
              }}
            >
              Claim Your Free Audit <ArrowRight size={14} />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
