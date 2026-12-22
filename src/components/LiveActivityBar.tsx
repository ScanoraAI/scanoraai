import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, Zap, ShieldCheck, CheckCircle2 } from 'lucide-react';

// ─── Simulated live audit events ─────────────────────────────────────────────
const AUDIT_EVENTS = [
  { domain: 'greenleaf-bakery.com',   country: '🇺🇸', score: 91, delta: '+53', issue: 'LCP fixed → 1.4 s' },
  { domain: 'northwave-saas.io',      country: '🇬🇧', score: 87, delta: '+41', issue: 'Meta + schema added' },
  { domain: 'kreativ-agency.de',      country: '🇩🇪', score: 94, delta: '+58', issue: 'Core Vitals fixed' },
  { domain: 'velvet-threads.store',   country: '🇦🇺', score: 79, delta: '+37', issue: 'Images → WebP' },
  { domain: 'apex-consulting.ca',     country: '🇨🇦', score: 96, delta: '+62', issue: 'Render-blocking JS removed' },
  { domain: 'pierre-design.fr',       country: '🇫🇷', score: 88, delta: '+44', issue: 'Mobile score ×2.1' },
  { domain: 'cloudpilot-b2b.com',     country: '🇸🇬', score: 92, delta: '+49', issue: 'Canonical + hreflang' },
  { domain: 'spice-route.in',         country: '🇮🇳', score: 83, delta: '+39', issue: 'Alt text + ARIA' },
  { domain: 'devcraft-blog.dev',      country: '🇯🇵', score: 97, delta: '+61', issue: 'TTFB −68%' },
  { domain: 'launchpad-mvp.app',      country: '🇧🇷', score: 85, delta: '+43', issue: 'Redirect chain fixed' },
  { domain: 'nordic-fintech.io',      country: '🇸🇪', score: 93, delta: '+55', issue: 'CLS → 0.02' },
  { domain: 'sunridge-realty.com',    country: '🇺🇸', score: 89, delta: '+47', issue: 'Structured data added' },
  { domain: 'pixel-forge.studio',     country: '🇳🇱', score: 95, delta: '+57', issue: 'Font-display fixed' },
  { domain: 'tasty-bites.co.uk',      country: '🇬🇧', score: 82, delta: '+38', issue: 'Local SEO schema' },
  { domain: 'vantage-analytics.ai',   country: '🇺🇸', score: 98, delta: '+64', issue: 'Perf score 34 → 98' },
];

// Deterministic "audits this hour" — starts at 47, ticks up slowly
function useHourlyCount(base = 47) {
  const [count, setCount] = useState(base);
  useEffect(() => {
    function schedule(): ReturnType<typeof setTimeout> {
      const delay = 18000 + Math.random() * 17000;
      return setTimeout(() => {
        setCount(c => c + 1);
        timerRef.current = schedule();
      }, delay);
    }
    const timerRef = { current: schedule() };
    return () => clearTimeout(timerRef.current);
  }, []);
  return count;
}

// Score colour
function scoreColor(s: number) {
  if (s >= 90) return '#10b981';
  if (s >= 70) return '#f59e0b';
  return '#ef4444';
}

const TRUST_BADGES = [
  { Icon: Lock,         label: 'SSL Secured',          color: '#6366F1' },
  { Icon: Zap,          label: 'Real Lighthouse Data',  color: '#f59e0b' },
  { Icon: ShieldCheck,  label: 'No Data Stored',        color: '#10b981' },
  { Icon: CheckCircle2, label: 'Consent-First',             color: '#a763f1' },
];

export default function LiveActivityBar() {
  const hourlyCount = useHourlyCount(47);
  const [recentEvent, setRecentEvent] = useState<typeof AUDIT_EVENTS[number]>(AUDIT_EVENTS[0]!);
  const [flash, setFlash] = useState(false);
  const indexRef = useRef(1);

  useEffect(() => {
    const interval = setInterval(() => {
      const next = AUDIT_EVENTS[indexRef.current % AUDIT_EVENTS.length];
      if (!next) return;
      indexRef.current += 1;
      setRecentEvent(next);
      setFlash(true);
      setTimeout(() => setFlash(false), 600);
    }, 4200);
    return () => clearInterval(interval);
  }, []);

  const sc = scoreColor(recentEvent.score);

  return (
    <div
      className="w-full relative overflow-hidden"
      style={{
        background: 'rgba(4,5,12,0.98)',
        borderBottom: '1px solid rgba(99,102,241,0.12)',
        backdropFilter: 'blur(20px)',
      }}
    >
      {/* Top glow line */}
      <div className="absolute inset-x-0 top-0 h-px pointer-events-none"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.4), rgba(0,229,255,0.25), transparent)' }} />

      <div className="container mx-auto max-w-7xl px-4">
        <div className="flex items-center justify-between py-2 gap-4 flex-wrap">

          {/* LEFT — live audits this hour + recent event */}
          <div className="flex items-center gap-3">

            {/* Pulsing live dot */}
            <div className="flex items-center gap-1.5">
              <div className="relative flex items-center justify-center">
                <motion.div
                  className="w-2 h-2 rounded-full"
                  style={{ background: '#10b981', boxShadow: '0 0 8px #10b981' }}
                  animate={{ opacity: [1, 0.3, 1], scale: [1, 1.4, 1] }}
                  transition={{ duration: 1.4, repeat: Infinity }}
                />
                {/* Expanding ring */}
                <motion.div
                  className="absolute w-2 h-2 rounded-full border"
                  style={{ borderColor: '#10b981' }}
                  animate={{ scale: [1, 2.4], opacity: [0.6, 0] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' as const }}
                />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-widest"
                style={{ color: '#10b981', letterSpacing: '0.1em' }}>Live</span>
            </div>

            {/* Hourly counter pill */}
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full"
              style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
              <AnimatePresence mode="wait">
                <motion.span
                  key={hourlyCount}
                  initial={{ y: -8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 8, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="text-sm font-extrabold tabular-nums"
                  style={{ color: '#10b981' }}
                >
                  {hourlyCount}
                </motion.span>
              </AnimatePresence>
              <span className="text-[11px] font-medium" style={{ color: 'rgba(148,163,184,0.55)' }}>
                audits this hour
              </span>
            </div>

            {/* Separator */}
            <div className="hidden sm:block w-px h-4" style={{ background: 'rgba(255,255,255,0.07)' }} />

            {/* Recent audit event — animated slide */}
            <AnimatePresence mode="wait">
              <motion.div
                key={recentEvent.domain}
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.28 }}
                className="hidden sm:flex items-center gap-2"
              >
                <span className="text-[11px]">{recentEvent.country}</span>
                <span className="text-[11px] font-mono" style={{ color: 'rgba(148,163,184,0.45)' }}>
                  {recentEvent.domain}
                </span>
                {/* Issue pill — flashes on change */}
                <span
                  className="text-[11px] font-semibold px-2 py-0.5 rounded-md transition-all duration-300"
                  style={{
                    background: flash ? 'rgba(99,102,241,0.22)' : 'rgba(99,102,241,0.1)',
                    color: '#a5b4fc',
                    border: `1px solid ${flash ? 'rgba(99,102,241,0.4)' : 'rgba(99,102,241,0.18)'}`,
                  }}
                >
                  {recentEvent.issue}
                </span>
                {/* Score badge */}
                <span
                  className="text-[11px] font-bold px-2 py-0.5 rounded-md"
                  style={{
                    background: `${sc}14`,
                    color: sc,
                    border: `1px solid ${sc}30`,
                  }}
                >
                  {recentEvent.score} <span style={{ opacity: 0.7 }}>({recentEvent.delta})</span>
                </span>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* RIGHT — trust micro-badges with lucide icons */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {TRUST_BADGES.map(({ Icon, label, color }) => (
              <div
                key={label}
                className="flex items-center gap-1.5 text-[10px] font-medium px-2 py-1 rounded-full"
                style={{
                  color: 'rgba(148,163,184,0.4)',
                  border: '1px solid rgba(255,255,255,0.05)',
                  background: 'rgba(255,255,255,0.02)',
                }}
              >
                <Icon size={9} style={{ color }} />
                <span>{label}</span>
              </div>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}
