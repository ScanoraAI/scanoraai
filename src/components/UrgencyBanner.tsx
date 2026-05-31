/**
 * UrgencyBanner
 * Full-width urgency strip shown above the pricing section.
 * "First 500 users this month get 30% off first rebuild"
 * — animated spots counter, live countdown to end-of-month, pulsing dot.
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Gift, Clock, Zap, X } from 'lucide-react';

// ─── Spots counter (same deterministic base as PricingTeaserSection) ──────────
const TOTAL_SPOTS = 500;
const CLAIMED_BASE = 347;

function useSpotsClaimed() {
  const [claimed, setClaimed] = useState(CLAIMED_BASE);
  useEffect(() => {
    function schedule(): ReturnType<typeof setTimeout> {
      const delay = 28000 + Math.random() * 32000;
      return setTimeout(() => {
        setClaimed(c => Math.min(c + 1, TOTAL_SPOTS - 1));
        timerRef.current = schedule();
      }, delay);
    }
    const timerRef = { current: schedule() };
    return () => clearTimeout(timerRef.current);
  }, []);
  return claimed;
}

// ─── Countdown to end of current month ───────────────────────────────────────
function useEndOfMonthCountdown() {
  function getRemaining() {
    const now = new Date();
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0);
    const diff = endOfMonth.getTime() - now.getTime();
    const days    = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours   = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    return { days, hours, minutes, seconds };
  }
  const [remaining, setRemaining] = useState(getRemaining());
  useEffect(() => {
    const id = setInterval(() => setRemaining(getRemaining()), 1000);
    return () => clearInterval(id);
  }, []);
  return remaining;
}

function pad(n: number) { return String(n).padStart(2, '0'); }

// ─── Component ────────────────────────────────────────────────────────────────
interface UrgencyBannerProps {
  onCtaClick?: () => void;
}

export default function UrgencyBanner({ onCtaClick }: UrgencyBannerProps) {
  const [dismissed, setDismissed] = useState(false);
  const claimed = useSpotsClaimed();
  const remaining = TOTAL_SPOTS - claimed;
  const { days, hours, minutes, seconds } = useEndOfMonthCountdown();
  const pct = Math.round((claimed / TOTAL_SPOTS) * 100);

  if (dismissed) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.4, ease: 'easeOut' as const }}
        className="relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, rgba(245,158,11,0.12) 0%, rgba(99,102,241,0.1) 50%, rgba(245,158,11,0.08) 100%)',
          borderTop: '1px solid rgba(245,158,11,0.25)',
          borderBottom: '1px solid rgba(245,158,11,0.2)',
        }}
      >
        {/* Shimmer sweep */}
        <motion.div
          className="absolute inset-y-0 w-32 pointer-events-none"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(245,158,11,0.08), transparent)' }}
          animate={{ x: ['-100%', '120vw'] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'linear', repeatDelay: 6 }}
        />

        <div className="container mx-auto max-w-6xl px-4 py-3 flex items-center justify-between gap-4 flex-wrap">

          {/* Left: gift + message */}
          <div className="flex items-center gap-3 flex-wrap">
            {/* Pulsing dot */}
            <motion.div
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ background: '#f59e0b', boxShadow: '0 0 8px rgba(245,158,11,0.8)' }}
              animate={{ opacity: [1, 0.3, 1], scale: [1, 1.5, 1] }}
              transition={{ duration: 1.4, repeat: Infinity }}
            />

            <div className="flex items-center gap-2">
              <Gift size={14} style={{ color: '#fbbf24', flexShrink: 0 }} />
              <span className="text-sm font-bold" style={{ color: '#fde68a' }}>
                Managed rebuild{' '}
                <span style={{
                  background: 'linear-gradient(135deg, #f59e0b, #fbbf24)',
                  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                }}>live now</span>
                {' '}— Starter $499 · Full $1,499 · free audit always free
              </span>
            </div>

            {/* Spots pill */}
            <AnimatePresence mode="wait">
              <motion.span
                key={remaining}
                initial={{ y: -4, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 4, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold"
                style={{
                  background: 'rgba(245,158,11,0.12)',
                  border: '1px solid rgba(245,158,11,0.3)',
                  color: '#f59e0b',
                }}
              >
                <Zap size={9} fill="currentColor" />
                {remaining} spots left
              </motion.span>
            </AnimatePresence>
          </div>

          {/* Center: countdown */}
          <div className="flex items-center gap-2">
            <Clock size={12} style={{ color: 'rgba(148,163,184,0.5)', flexShrink: 0 }} />
            <span className="text-[11px]" style={{ color: 'rgba(148,163,184,0.5)' }}>Offer ends in</span>
            <div className="flex items-center gap-1">
              {[
                { val: days,    label: 'd' },
                { val: hours,   label: 'h' },
                { val: minutes, label: 'm' },
                { val: seconds, label: 's' },
              ].map(({ val, label }, i) => (
                <span key={label} className="flex items-center gap-0.5">
                  {i > 0 && <span style={{ color: 'rgba(148,163,184,0.3)', fontSize: 10 }}>:</span>}
                  <span
                    className="inline-flex items-center justify-center rounded font-mono font-bold text-[12px] tabular-nums"
                    style={{
                      background: 'rgba(245,158,11,0.1)',
                      border: '1px solid rgba(245,158,11,0.2)',
                      color: '#fbbf24',
                      minWidth: 28,
                      padding: '1px 4px',
                    }}
                  >
                    {pad(val)}
                  </span>
                  <span className="text-[9px] ml-0.5" style={{ color: 'rgba(148,163,184,0.35)' }}>{label}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Right: CTA + dismiss */}
          <div className="flex items-center gap-3">
            {/* Mini progress bar */}
            <div className="hidden sm:flex flex-col gap-1 w-28">
              <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(245,158,11,0.1)' }}>
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: 'linear-gradient(90deg, #f59e0b, #fbbf24)' }}
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 1.5, ease: 'easeOut' as const }}
                />
              </div>
              <span className="text-[9px] text-right" style={{ color: 'rgba(148,163,184,0.35)' }}>
                {pct}% claimed
              </span>
            </div>

            <motion.button
              whileHover={{ scale: 1.04, boxShadow: '0 0 32px rgba(245,158,11,0.6)' }}
              whileTap={{ scale: 0.97 }}
              onClick={onCtaClick}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap"
              style={{
                background: 'linear-gradient(135deg, #f59e0b, #fbbf24)',
                color: '#0a0a0a',
                boxShadow: '0 0 20px rgba(245,158,11,0.4)',
              }}
            >
              <Gift size={11} />
              Claim 30% Off — Free Audit First
            </motion.button>

            <button
              onClick={() => setDismissed(true)}
              className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors"
              style={{ color: 'rgba(148,163,184,0.3)', background: 'rgba(255,255,255,0.04)' }}
              onMouseEnter={e => { e.currentTarget.style.color = 'rgba(148,163,184,0.6)'; }}
              onMouseLeave={e => { e.currentTarget.style.color = 'rgba(148,163,184,0.3)'; }}
              aria-label="Dismiss"
            >
              <X size={12} />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
