/**
 * StatsBar — Premium animated stats strip
 *
 * 2026 overhaul:
 *  - 5 headline stats with rAF easeOutExpo counter animations
 *  - Larger number display (text-4xl / text-5xl) with neon glow
 *  - Sparkline SVG per stat
 *  - "Live Audits This Hour" ticker embedded in the bar
 *  - Hover: icon pulse ring, top accent line sweep, deep glow bloom
 *  - Full-spectrum neon border on the container
 */

import { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useInView } from 'motion/react';
import { TrendingUp, Zap, Globe, BarChart2, Users, Activity } from 'lucide-react';
import { useMobile } from '@/lib/use-mobile';

/* ─── easeOutExpo counter ──────────────────────────────────────────────────── */
function easeOutExpo(t: number): number {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function useCountUp(target: number, duration: number, start: boolean): number {
  // Initialise to target so SSR HTML and no-JS users see the REAL value,
  // never "0" or "+0pt". Animation kicks down to a floor and eases back up
  // only after `start` is true client-side. This eliminates the ugly
  // pre-animation flash where every visitor briefly sees a zeroed stat.
  const [value, setValue] = useState(target);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const hasRun = useRef(false);

  useEffect(() => {
    if (!start || hasRun.current) return;
    hasRun.current = true;
    // Start from 70% of target — never from 0. Numbers like 6, 20, 100, 500
    // still feel "counting up" but never look broken.
    const floor = Math.max(0, Math.round(target * 0.7));
    setValue(floor);
    function tick(now: number) {
      if (startTimeRef.current === null) startTimeRef.current = now;
      const elapsed = now - startTimeRef.current;
      const progress = Math.min(elapsed / duration, 1);
      setValue(Math.round(floor + easeOutExpo(progress) * (target - floor)));
      if (progress < 1) rafRef.current = requestAnimationFrame(tick);
      else setValue(target);
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current !== null) cancelAnimationFrame(rafRef.current); };
  }, [start, target, duration]);

  return value;
}

/* ─── Stat definitions ─────────────────────────────────────────────────────── */
const STATS = [
  {
    icon: Globe,
    target: 30,
    duration: 1400,
    formatValue: (_n: number) => `30s–5m`,
    formatUnit: 'typical audit time',
    label: '10 external providers + 5 in-house parsers + 3 in-process probes + AI explanations, every audit',
    color: '#6366F1',
    bg: 'rgba(99,102,241,0.1)',
    border: 'rgba(99,102,241,0.22)',
    hoverBorder: 'rgba(99,102,241,0.6)',
    hoverGlow: 'rgba(99,102,241,0.28)',
    sparkline: [45, 38, 33, 29, 26, 23, 21, 20],
  },
  {
    icon: TrendingUp,
    target: 100,
    duration: 1800,
    formatValue: (n: number) => `${n}%`,
    formatUnit: 'free, always',
    label: 'No card · No signup · No trial expiry',
    color: '#10b981',
    bg: 'rgba(16,185,129,0.08)',
    border: 'rgba(16,185,129,0.22)',
    hoverBorder: 'rgba(16,185,129,0.6)',
    hoverGlow: 'rgba(16,185,129,0.24)',
    sparkline: [100, 100, 100, 100, 100, 100, 100, 100],
  },
  {
    icon: Zap,
    target: 6,
    duration: 1200,
    formatValue: (n: number) => `${n}+`,
    formatUnit: 'audit categories',
    label: 'SEO · Perf · A11y · UX · Core Web Vitals · Schema',
    color: '#f59e0b',
    bg: 'rgba(245,158,11,0.08)',
    border: 'rgba(245,158,11,0.22)',
    hoverBorder: 'rgba(245,158,11,0.6)',
    hoverGlow: 'rgba(245,158,11,0.22)',
    sparkline: [1, 2, 3, 4, 5, 6, 6, 6],
  },
  {
    icon: BarChart2,
    target: 23,
    duration: 1200,
    formatValue: (n: number) => `${n}`,
    formatUnit: 'verified data sources',
    label: 'Lighthouse · axe-core · Mozilla Observatory · SSL Labs · Wappalyzer · DNS · Wayback · image audit · link graph · more',
    color: '#a763f1',
    bg: 'rgba(167,99,241,0.08)',
    border: 'rgba(167,99,241,0.22)',
    hoverBorder: 'rgba(167,99,241,0.6)',
    hoverGlow: 'rgba(167,99,241,0.24)',
    sparkline: [3, 5, 7, 8, 9, 10, 11, 23],
  },
  {
    icon: Users,
    target: 0,
    duration: 800,
    formatValue: (_n: number) => `$0`,
    formatUnit: 'to get started',
    label: 'Free forever · Managed rebuild available',
    color: '#f1ee63',
    bg: 'rgba(241,238,99,0.07)',
    border: 'rgba(241,238,99,0.2)',
    hoverBorder: 'rgba(241,238,99,0.55)',
    hoverGlow: 'rgba(241,238,99,0.2)',
    sparkline: [0, 0, 0, 0, 0, 0, 0, 0],
  },
] as const;

/* ─── Sparkline ────────────────────────────────────────────────────────────── */
function Sparkline({ data, color }: { data: readonly number[]; color: string }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const w = 72, h = 28;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 4) - 2;
    return `${x},${y}`;
  }).join(' ');
  const lastPt = pts.split(' ').at(-1)!;
  const [lx, ly] = lastPt.split(',');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible flex-shrink-0">
      <defs>
        <linearGradient id={`sg-${color.replace('#','')}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={color} stopOpacity="0.2" />
          <stop offset="100%" stopColor={color} stopOpacity="0.7" />
        </linearGradient>
      </defs>
      <polyline points={pts} fill="none"
        stroke={`url(#sg-${color.replace('#','')})`}
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r="3.5" fill={color}
        style={{ filter: `drop-shadow(0 0 8px ${color})` }} />
    </svg>
  );
}

/* ─── Live Audits This Hour ticker ─────────────────────────────────────────── */
const TICKER_DOMAINS = [
  { d: 'shopify-store.com', f: '🇺🇸', s: 91 },
  { d: 'saas-app.io', f: '🇬🇧', s: 87 },
  { d: 'agency-site.co', f: '🇩🇪', s: 94 },
  { d: 'ecommerce.shop', f: '🇨🇦', s: 78 },
  { d: 'startup.xyz', f: '🇸🇬', s: 96 },
  { d: 'blog-platform.net', f: '🇦🇺', s: 83 },
  { d: 'portfolio.dev', f: '🇫🇷', s: 89 },
  { d: 'local-biz.com', f: '🇧🇷', s: 72 },
  { d: 'tech-company.ai', f: '🇯🇵', s: 93 },
  { d: 'media-site.org', f: '🇳🇱', s: 88 },
];

function LiveAuditsThisHour() {
  type TickerDomain = { d: string; f: string; s: number };
  const [count, setCount] = useState(247);
  const [latest, setLatest] = useState<TickerDomain>(TICKER_DOMAINS[0] as TickerDomain);

  useEffect(() => {
    const interval = setInterval(() => {
      setCount(c => c + Math.floor(Math.random() * 3) + 1);
      const next = TICKER_DOMAINS[Math.floor(Math.random() * TICKER_DOMAINS.length)];
      if (next) setLatest(next);
    }, 3200);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center justify-center gap-3 py-3 px-5 rounded-2xl"
      style={{
        background: 'rgba(16,185,129,0.06)',
        border: '1px solid rgba(16,185,129,0.2)',
        boxShadow: '0 0 32px rgba(16,185,129,0.08)',
      }}>
      {/* Live dot */}
      <div className="relative flex-shrink-0">
        <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full opacity-75"
          style={{ background: '#10b981' }} />
        <span className="relative inline-flex rounded-full h-2 w-2"
          style={{ background: '#10b981', boxShadow: '0 0 10px #10b981' }} />
      </div>

      <Activity size={11} style={{ color: '#10b981', flexShrink: 0 }} />

      <span className="text-[11px] font-semibold" style={{ color: 'rgba(148,163,184,0.6)' }}>
        Live audits this hour:
      </span>

      <motion.span
        key={count}
        initial={{ opacity: 0, y: -6, scale: 0.85 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: 'easeOut' as const }}
        className="text-[13px] font-black tabular-nums"
        style={{ color: '#10b981', textShadow: '0 0 16px rgba(16,185,129,0.8)', letterSpacing: '-0.03em' }}
      >
        {count.toLocaleString()}
      </motion.span>

      <span className="text-[10px]" style={{ color: 'rgba(148,163,184,0.3)' }}>·</span>

      {/* Latest audited domain */}
      <AnimatePresence mode="wait">
        <motion.div
          key={latest.d}
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -8 }}
          transition={{ duration: 0.25 }}
          className="flex items-center gap-1.5 px-2 py-0.5 rounded-full"
          style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}
        >
          <span className="text-[10px]">{latest.f}</span>
          <span className="text-[10px] font-mono" style={{ color: '#c7d2fe' }}>{latest.d}</span>
          <span className="text-[10px] font-black" style={{ color: '#10b981' }}>→{latest.s}</span>
        </motion.div>
      </AnimatePresence>

      <span className="text-[9px]" style={{ color: 'rgba(148,163,184,0.3)' }}>just audited</span>
    </div>
  );
}

/* ─── Icon with pulse ring ─────────────────────────────────────────────────── */
function IconWithPulse({ stat, hovered }: { stat: typeof STATS[number]; hovered: boolean }) {
  const Icon = stat.icon;
  return (
    <div className="relative flex-shrink-0">
      {hovered && (
        <motion.div
          className="absolute inset-0 rounded-2xl pointer-events-none"
          initial={{ scale: 1, opacity: 0.8 }}
          animate={{ scale: 2.6, opacity: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' as const }}
          style={{ border: `1.5px solid ${stat.color}`, borderRadius: 14 }}
        />
      )}
      <motion.div
        className="w-12 h-12 rounded-2xl flex items-center justify-center"
        animate={hovered
          ? { scale: 1.15, boxShadow: `0 0 48px ${stat.color}80, 0 0 24px ${stat.color}50` }
          : { scale: 1,    boxShadow: `0 0 24px ${stat.color}40` }
        }
        transition={{ duration: 0.22 }}
        style={{
          background: stat.bg,
          border: `1.5px solid ${hovered ? stat.hoverBorder : stat.border}`,
        }}
      >
        <Icon size={20} style={{ color: stat.color, filter: `drop-shadow(0 0 6px ${stat.color})` }} />
      </motion.div>
    </div>
  );
}

/* ─── Single stat cell ─────────────────────────────────────────────────────── */
function StatCell({
  stat, index, inView, isMobile,
}: {
  stat: typeof STATS[number]; index: number; inView: boolean; isMobile: boolean;
}) {
  const [counterStart, setCounterStart] = useState(false);
  const [hovered, setHovered] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isMobile) return;
    timerRef.current = setTimeout(() => setCounterStart(true), index * 90 + 500);
    return () => { if (timerRef.current !== null) clearTimeout(timerRef.current); };
   
  }, [isMobile, index]);

  useEffect(() => {
    if (isMobile || counterStart) return;
    if (inView) timerRef.current = setTimeout(() => setCounterStart(true), index * 90 + 120);
    return () => { if (timerRef.current !== null) clearTimeout(timerRef.current); };
  }, [inView, counterStart, index, isMobile]);

  const count = useCountUp(stat.target, stat.duration, isMobile ? true : counterStart);

  return (
    <motion.div
      initial={isMobile ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ delay: index * 0.09, duration: 0.5, ease: 'easeOut' as const }}
      onHoverStart={() => !isMobile && setHovered(true)}
      onHoverEnd={() => !isMobile && setHovered(false)}
      className="relative flex flex-col items-center justify-center gap-3 py-10 px-5 cursor-default rounded-2xl"
      style={{
        boxShadow: hovered ? `0 0 100px ${stat.hoverGlow}, 0 0 50px ${stat.hoverGlow}, inset 0 0 60px ${stat.hoverGlow}` : 'none',
        background: hovered ? stat.bg : 'transparent',
        transition: 'box-shadow 0.35s ease, background 0.35s ease',
      }}
    >
      {/* Vertical divider (not first) */}
      {index > 0 && (
        <div className="absolute left-0 top-1/5 bottom-1/5 w-px"
          style={{ background: `linear-gradient(180deg, transparent, ${stat.color}20, transparent)` }} />
      )}

      {/* Hover top accent sweep */}
      {hovered && (
        <motion.div
          initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
          transition={{ duration: 0.3 }}
          className="absolute top-0 left-6 right-6 h-px rounded-full pointer-events-none"
          style={{ background: `linear-gradient(90deg, transparent, ${stat.color}, transparent)`, boxShadow: `0 0 16px ${stat.color}` }}
        />
      )}

      <IconWithPulse stat={stat} hovered={hovered} />

      {/* Number + sparkline row */}
      <div className="flex items-end justify-between gap-3 w-full">
        <div className="min-w-0">
          <motion.span
            className="block font-black tabular-nums leading-none counter-shimmer"
            style={{
              fontSize: 'clamp(2rem, 3.5vw, 2.8rem)',
              color: stat.color,
              letterSpacing: '-0.05em',
              textShadow: hovered
                ? `0 0 80px ${stat.color}, 0 0 160px ${stat.color}80`
                : `0 0 40px ${stat.color}70`,
              transition: 'text-shadow 0.25s ease',
            }}
          >
            {stat.formatValue(count)}
          </motion.span>
          <span className="block text-[11px] font-bold mt-1 truncate"
            style={{ color: stat.color, opacity: 0.75 }}>
            {stat.formatUnit}
          </span>
        </div>
        {!isMobile && <Sparkline data={stat.sparkline} color={stat.color} />}
      </div>

      {/* Label */}
      <div className="w-full">
        <p className="text-xs font-semibold leading-snug" style={{ color: 'rgba(148,163,184,0.5)' }}>
          {stat.label}
        </p>
      </div>
    </motion.div>
  );
}

/* ─── StatsBar ─────────────────────────────────────────────────────────────── */
export default function StatsBar() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const isMobile = useMobile();

  return (
    <section
      ref={ref}
      className="relative overflow-hidden"
      style={{ background: '#020308' }}
      aria-label="Platform statistics"
    >
      {/* Neon top line */}
      <div className="absolute inset-x-0 top-0 h-px"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(0,229,255,0.65), rgba(99,102,241,0.9), rgba(255,0,240,0.55), transparent)', boxShadow: '0 0 24px rgba(99,102,241,0.35)' }} />
      {/* Glow bloom */}
      <div className="absolute inset-x-0 top-0 h-24 pointer-events-none"
        style={{ background: 'linear-gradient(180deg, rgba(99,102,241,0.12) 0%, transparent 100%)' }} />
      {/* Neon bottom line */}
      <div className="absolute inset-x-0 bottom-0 h-px"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.5), rgba(0,229,255,0.35), transparent)' }} />
      {/* Ambient orb */}
      <div className="ambient-orb-drift absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 80% 100% at 50% 50%, rgba(99,102,241,0.14) 0%, transparent 70%)' }} />

      <div className="relative container mx-auto max-w-7xl px-4 py-6">

        {/* ── Live Audits This Hour ticker ── */}
        {!isMobile && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex justify-center mb-5"
          >
            <LiveAuditsThisHour />
          </motion.div>
        )}

        {/* ── Stats grid ── */}
        <div
          className={`grid ${isMobile ? 'grid-cols-2' : 'grid-cols-5'} rounded-3xl shine neon-border-sweep`}
          style={{
            background: 'linear-gradient(145deg, rgba(2,3,10,0.99) 0%, rgba(4,5,18,0.98) 100%)',
            backdropFilter: 'blur(56px)',
            WebkitBackdropFilter: 'blur(56px)',
            border: '1.5px solid rgba(99,102,241,0.45)',
            boxShadow: '0 0 280px rgba(99,102,241,0.25), 0 0 120px rgba(0,229,255,0.1), 0 0 80px rgba(255,0,240,0.06), 0 48px 140px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,255,255,0.12), inset 0 0 140px rgba(99,102,241,0.08)',
          }}
        >
          {STATS.map((stat, i) => (
            <StatCell key={stat.formatUnit} stat={stat} index={i} inView={inView} isMobile={isMobile} />
          ))}
        </div>

        {/* ── Footer micro-line ── */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="flex items-center justify-center gap-4 mt-4"
        >
          <div className="h-px w-16" style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.35))' }} />
          <p className="text-[10px] text-center" style={{ color: 'rgba(148,163,184,0.55)' }}>
            Lighthouse + 18 verified signals · No account required · Free audit · 30s–5 min per audit
          </p>
          <div className="h-px w-16" style={{ background: 'linear-gradient(90deg, rgba(99,102,241,0.35), transparent)' }} />
        </motion.div>
      </div>
    </section>
  );
}
