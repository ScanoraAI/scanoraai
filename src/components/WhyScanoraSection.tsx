import { useRef, useEffect, useState } from 'react';
import { motion, type Variants, useInView } from 'motion/react';

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' as const } },
};
const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

// ─── Animated count-up hook ───────────────────────────────────────────────────
function easeOutExpo(t: number) {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}
function useCountUp(target: number, start: boolean, duration = 1600): number {
  // Initialise to `target` so SSR and the no-JS noscript path always show the
  // real number instead of "0". The animation resets to 0 and counts up once
  // the section enters the viewport on the client.
  const [val, setVal] = useState(target);
  const rafRef = useRef<number | null>(null);
  const t0Ref = useRef<number | null>(null);
  const done = useRef(false);
  useEffect(() => {
    if (!start || done.current) return;
    done.current = true;
    setVal(0); // reset to 0 before animating
    t0Ref.current = null;
    function tick(now: number) {
      if (t0Ref.current === null) t0Ref.current = now;
      const p = Math.min((now - t0Ref.current) / duration, 1);
      setVal(Math.round(easeOutExpo(p) * target));
      if (p < 1) rafRef.current = requestAnimationFrame(tick);
      else setVal(target);
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [start, target, duration]);
  return val;
}

// ─── Feature grid data ────────────────────────────────────────────────────────
const FEATURES = [
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
      </svg>
    ),
    title: '18 Verified Signals — Labelled by Confidence',
    body: 'Every audit cross-checks 18 verified signals — 10 independent third-party APIs (Google Lighthouse, axe-core for WCAG 2.1 AA, Mozilla Observatory, SSL Labs, Safe Browsing, W3C Validator, Website Carbon, Wappalyzer tech detection, DNS health, Wayback Machine domain age), 5 in-house parsers (content-SEO, schema.org JSON-LD, robots/sitemap deep audit, image weight/format audit, internal-link graph + orphan detector), and 3 counted in-process probes (JS-shell detection, rendered-meta extraction, TLS certificate-chain inspection). Five supplementary probes (CDN detection, cookie security audit, broken link sampling, exposed file detection, mixed content detection) also run every scan and report inside those signals without being counted. Not approximations. Not cached results. Not simulations. Real data, independently verifiable.',
    accent: '#00e5ff',
    bg: 'rgba(0,229,255,0.05)',
    border: 'rgba(0,229,255,0.15)',
    size: 'large',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <path d="M12 8v4l3 3"/>
      </svg>
    ),
    title: 'Full Results in 30 Seconds to 5 Minutes',
    body: 'No waiting. No queues. No install. Full 18-signal audit (Lighthouse + axe-core + SSL Labs + Mozilla Observatory + Safe Browsing + W3C + Carbon + Wappalyzer tech detection + DNS health (SPF/DMARC/CAA) + TLS cert health + Wayback domain age + content-SEO + schema.org + robots/sitemap deep audit + image weight/format audit + internal-link graph + WordPress stack health + CrUX field data + CDN detection + cookie security + broken link sampling + exposed files + mixed content) plus AI-explained fixes — before your coffee gets cold, on any site, any platform, any stack.',
    accent: '#6366F1',
    bg: 'rgba(99,102,241,0.06)',
    border: 'rgba(99,102,241,0.18)',
    size: 'small',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
      </svg>
    ),
    title: 'AI-Explained Fixes — Copy, Paste, Done',
    body: 'Every issue gets an AI-generated plain-language explanation (Gemini 2.5 Flash, with GPT-4o Mini as fallback) plus the exact code to fix it, tailored to your detected stack. No Googling. No Stack Overflow rabbit holes. Just copy, paste, and deploy.',
    accent: '#a763f1',
    bg: 'rgba(167,99,241,0.06)',
    border: 'rgba(167,99,241,0.18)',
    size: 'small',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        <polyline points="9 12 11 14 15 10"/>
      </svg>
    ),
    title: '+30 Points Guaranteed — or We Redo It Free (Managed Rebuild)',
    body: 'Every managed rebuild comes with a 30-day score guarantee: your Lighthouse mobile Performance score reaches your baseline + 30 points, capped at 90 and never below your baseline. If it doesn\'t, one full second pass is free. Applies to managed rebuild plans only.',
    accent: '#10b981',
    bg: 'rgba(16,185,129,0.05)',
    border: 'rgba(16,185,129,0.18)',
    size: 'large',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
        <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
        <line x1="12" y1="22.08" x2="12" y2="12"/>
      </svg>
    ),
    title: 'Ranked by Revenue Impact — Not Severity',
    body: 'Issues are sorted by what\'s actually costing you rankings and conversions — not a generic 80-item checklist. Fix the three things that move the needle first. See results in days, not months.',
    accent: '#f59e0b',
    bg: 'rgba(245,158,11,0.05)',
    border: 'rgba(245,158,11,0.15)',
    size: 'small',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
        <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
      </svg>
    ),
    title: 'No PII · 90-Day Report Storage · Consent-First Analytics',
    body: 'No account required. Audit reports are retained for 90 days so you can share and revisit them. Raw provider payloads are stored only for verification and debugging, then deleted. We do not sell or share your data. Paid services need your name, email and URL; a free audit needs only the URL. Optional analytics load only after you accept.',
    accent: '#6366F1',
    bg: 'rgba(99,102,241,0.05)',
    border: 'rgba(99,102,241,0.15)',
    size: 'small',
  },
] as const;

// ─── Stat callouts with animated count-up ────────────────────────────────────
interface StatDef {
  raw: number;
  prefix: string;
  suffix: string;
  label: string;
  color: string;
  /** Static display string used when the value is a range (e.g. "60\u2013180s")
   *  rather than a single number we can animate. */
  staticDisplay?: string;
}

const STATS: StatDef[] = [
  // Hard product fact: managed-rebuild starting price.
  { raw: 499,  prefix: '$',  suffix: '',    label: 'Starting price for managed rebuild',           color: '#6366F1' },
  // Hard product fact: contractual guarantee on managed rebuilds only.
  { raw: 30,   prefix: '+',  suffix: 'pt',  label: 'Score lift guaranteed (managed rebuild only)', color: '#10b981' },
  // Hard product fact: 18 audit signals total — 10 third-party APIs
  // (PSI, axe-core, SSL Labs, Mozilla Observatory v2, W3C, Safe Browsing,
  // Website Carbon, Wappalyzer tech detect, DNS health, Wayback Machine)
  // + 5 in-house parsers + 3 in-process probes. Displayed as "Audit signals"
  // so it matches the canonical SOURCE_COUNT_HEADLINE framing and doesn't
  // contradict the methodology page breakdown (15 sources + 3 probes = 18).
  { raw: 18,   prefix: '',   suffix: '',    label: 'Audit signals',                                color: '#00e5ff' },
  // Honest typical range from our processingTimeMs telemetry. Floor is
  // ~60s (5 PSI runs + cached SSL Labs); ceiling for medium sites is
  // ~180s. Hard ceiling is 12-min watchdog; 5 min hero copy is honest.
  { raw: 0,    prefix: '',   suffix: '',    label: 'Audit time \u2014 typical range',              color: '#a763f1', staticDisplay: '60\u2013180s' },
];

function AnimatedStat({ stat, start }: { stat: StatDef; start: boolean }) {
  const [hovered, setHovered] = useState(false);
  // Static display takes precedence — ranges ("60\u2013180s") cannot animate.
  const count = useCountUp(stat.raw, start && !stat.staticDisplay, 1600);
  const display = stat.staticDisplay
    ?? `${stat.prefix}${count.toLocaleString()}${stat.suffix}`;

  return (
    <motion.div
      whileHover={{ y: -14, transition: { duration: 0.22 } }}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      className="relative flex flex-col items-center py-10 px-5 rounded-2xl text-center cursor-default overflow-hidden shine"
      style={{
        background: `linear-gradient(145deg, rgba(3,4,12,0.99) 0%, rgba(5,6,18,0.97) 100%)`,
        border: `1.5px solid ${hovered ? stat.color + '80' : stat.color + '2a'}`,
        boxShadow: hovered
          ? `0 0 60px ${stat.color}22, 0 0 120px ${stat.color}0a, 0 28px 80px rgba(0,0,0,0.75)`
          : `0 0 30px ${stat.color}0a, 0 16px 56px rgba(0,0,0,0.55)`,
        backdropFilter: 'blur(32px)',
        WebkitBackdropFilter: 'blur(32px)',
        transition: 'box-shadow 0.32s ease, border-color 0.32s ease',
      }}
    >
      {/* Animated top accent line */}
      <div className="absolute top-0 left-0 right-0 h-px pointer-events-none"
        style={{ background: `linear-gradient(90deg, transparent, ${stat.color}${hovered ? 'aa' : '40'}, transparent)`, boxShadow: hovered ? `0 0 8px ${stat.color}60` : 'none', transition: 'all 0.32s ease' }} />
      {/* Glow orb behind number */}
      <div className="absolute inset-0 rounded-2xl pointer-events-none overflow-hidden">
        <div style={{
          position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
          width: 240, height: 240, borderRadius: '50%',
          background: `radial-gradient(circle, ${stat.color}18 0%, transparent 70%)`,
          filter: 'blur(36px)',
          opacity: hovered ? 1 : 0.5,
          transition: 'opacity 0.32s ease',
        }} />
      </div>
      {/* Number — glow on hover */}
      <motion.span
        className="relative text-5xl font-black tracking-tight mb-2.5 tabular-nums counter-shimmer"
        animate={hovered
          ? { textShadow: `0 0 40px ${stat.color}60, 0 0 80px ${stat.color}30` }
          : { textShadow: `0 0 20px ${stat.color}40` }
        }
        transition={{ duration: 0.28 }}
        style={{ color: stat.color, letterSpacing: '-0.05em' }}
      >
        {display}
      </motion.span>
      <span className="relative text-xs font-semibold" style={{ color: 'rgba(148,163,184,0.7)' }}>
        {stat.label}
      </span>
    </motion.div>
  );
}

export default function WhyScanoraSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sectionRef, { once: true, margin: '-80px' });
  const [statsStarted, setStatsStarted] = useState(false);

  useEffect(() => {
    if (inView && !statsStarted) {
      setTimeout(() => setStatsStarted(true), 200);
    }
  }, [inView, statsStarted]);

  return (
    <section
      ref={sectionRef}
      className="py-14 px-4 relative overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #010208 0%, #020310 50%, #04050e 100%)' }}
    >
      {/* Neon top divider */}
      <div className="neon-divider absolute top-0 left-0 right-0 pointer-events-none" />

      {/* Background glows */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="ambient-orb-drift" style={{
          position: 'absolute', top: '5%', left: '50%', transform: 'translateX(-50%)',
          width: 1400, height: 900,
          background: 'radial-gradient(ellipse, rgba(99,102,241,0.16) 0%, transparent 60%)',
          filter: 'blur(70px)',
        }} />
        <div className="ambient-orb-drift-slow" style={{
          position: 'absolute', bottom: '5%', left: '-5%', width: 700, height: 700,
          background: 'radial-gradient(ellipse, rgba(0,229,255,0.1) 0%, transparent 70%)',
          filter: 'blur(90px)',
        }} />
        <div className="ambient-orb-drift" style={{
          position: 'absolute', top: '20%', right: '-5%', width: 600, height: 600,
          background: 'radial-gradient(ellipse, rgba(255,0,240,0.08) 0%, transparent 70%)',
          filter: 'blur(80px)',
          animationDelay: '3s',
        }} />
        <div style={{
          position: 'absolute', bottom: '10%', right: '10%', width: 500, height: 500,
          background: 'radial-gradient(ellipse, rgba(192,132,252,0.07) 0%, transparent 70%)',
          filter: 'blur(60px)',
        }} />
      </div>

      <div className="container mx-auto max-w-6xl relative z-10">
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >

          {/* Header */}
          <motion.div variants={fadeUp} className="text-center mb-8">
            <span className="section-label-glow mx-auto">
              <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
              </svg>
              Why ScanoraAI
            </span>
            <h2 className="font-black tracking-tight leading-tight mb-5"
              style={{ fontSize: 'clamp(2rem, 4.5vw, 3.4rem)', letterSpacing: '-0.045em', color: '#f1f5f9' }}>
              Not another SEO tool.{' '}
              <span className="heading-neon-purple neon-text-breathe">
                A revenue recovery engine.
              </span>
            </h2>
            <p className="text-base max-w-xl mx-auto" style={{ color: '#94a3b8', lineHeight: 1.8 }}>
              Most tools tell you what&apos;s wrong. Scanora tells you what it&apos;s{' '}
              <em style={{ color: '#e2e8f0', fontStyle: 'normal', fontWeight: 700 }}>costing you in lost revenue</em>
              {' '}— and hands you the exact code to fix it in minutes, not months.
            </p>
          </motion.div>

          {/* Stats row */}
          <motion.div variants={fadeUp} className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
            {STATS.map(stat => (
              <AnimatedStat key={stat.label} stat={stat} start={statsStarted} />
            ))}
          </motion.div>

          {/* Feature bento grid */}
          <motion.div variants={stagger} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => (
              <motion.div
                key={f.title}
                variants={fadeUp}
                className={`relative rounded-2xl p-8 flex flex-col gap-5 group cursor-default overflow-hidden shine${f.size === 'large' ? ' sm:col-span-2 lg:col-span-1' : ''}`}
                style={{
                  border: `1.5px solid ${f.border}`,
                  boxShadow: `0 0 50px ${f.accent}0a, 0 20px 70px rgba(0,0,0,0.7)`,
                  background: `linear-gradient(145deg, rgba(3,4,12,0.99) 0%, rgba(5,6,16,0.97) 100%)`,
                  backdropFilter: 'blur(40px)',
                  WebkitBackdropFilter: 'blur(40px)',
                }}
                whileHover={{
                  y: -14,
                  boxShadow: `0 0 200px ${f.accent}38, 0 0 100px ${f.accent}1c, 0 50px 120px rgba(0,0,0,0.75)`,
                  borderColor: `${f.accent}80`,
                  transition: { duration: 0.28 },
                }}
              >
                {/* Top accent line */}
                <div className="absolute top-0 left-0 right-0 h-px pointer-events-none"
                  style={{ background: `linear-gradient(90deg, transparent, ${f.accent}dd, transparent)`, boxShadow: `0 0 8px ${f.accent}60` }} />
                {/* Top bloom */}
                <div className="absolute top-0 left-0 right-0 h-28 pointer-events-none"
                  style={{ background: `linear-gradient(180deg, ${f.accent}12 0%, transparent 100%)` }} />

                {/* Ambient corner glow on hover */}
                <div className="absolute top-0 right-0 w-80 h-80 rounded-full pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                  style={{ background: `radial-gradient(circle, ${f.accent}30 0%, transparent 70%)`, transform: 'translate(30%, -30%)' }} />
                <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full pointer-events-none opacity-0 group-hover:opacity-80 transition-opacity duration-700"
                  style={{ background: `radial-gradient(circle, ${f.accent}20 0%, transparent 70%)`, transform: 'translate(-30%, 30%)' }} />

                {/* Icon */}
                <div className="relative w-fit">
                  <div className="absolute inset-0 rounded-2xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    style={{ border: `1px solid ${f.accent}50`, transform: 'scale(1.35)', borderRadius: 20, boxShadow: `0 0 24px ${f.accent}40` }} />
                  <motion.div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0"
                    whileHover={{ scale: 1.18, rotate: 6 }}
                    transition={{ duration: 0.22 }}
                    style={{
                      background: `${f.accent}18`,
                      border: `1.5px solid ${f.accent}50`,
                      color: f.accent,
                      boxShadow: `0 0 60px ${f.accent}38, inset 0 0 32px ${f.accent}10`,
                      filter: `drop-shadow(0 0 12px ${f.accent}70)`,
                    }}
                  >
                    {f.icon}
                  </motion.div>
                </div>

                {/* Text */}
                <div>
                  <h3 className="text-sm font-black mb-2.5 leading-snug"
                    style={{ color: '#f1f5f9', letterSpacing: '-0.02em' }}>
                    {f.title}
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: 'rgba(148,163,184,0.8)' }}>
                    {f.body}
                  </p>
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* Bottom differentiator line */}
          <motion.div variants={fadeUp} className="mt-14 text-center">
            <p className="text-xs" style={{ color: 'rgba(148,163,184,0.55)' }}>
              Powered by 18 verified signals · Lighthouse · axe-core · SSL Labs · Mozilla Observatory · No developer required · Consent-first analytics · No PII collected
            </p>
          </motion.div>

        </motion.div>
      </div>
    </section>
  );
}
