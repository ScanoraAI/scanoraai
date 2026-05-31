/**
 * SocialProofBar — compact, high-contrast stat strip shown just below the hero.
 * Honest numbers only: no fabricated counts. Uses real product facts.
 *
 * The "Audits run" stat is fetched live from GET /api/stats/audits so it
 * reflects the real DB count. The chip is hidden entirely below a 500-audit
 * threshold (see AUDIT_COUNT_DISPLAY_THRESHOLD below) — a low absolute
 * number ("7 audits run") is a negative trust signal, so omitting it is
 * better than showing it. The chip also stays hidden if the fetch fails.
 */
import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Zap, Shield, Clock, Star, Activity } from 'lucide-react';

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M+`;
  if (n >= 1_000)     return `${Math.floor(n / 1_000)}k+`;
  return String(n);
}

const STATIC_STATS = [
  {
    Icon: Clock,
    value: '30s–5m',
    label: 'Typical audit time',
    color: '#00e5ff',
    bg: 'rgba(0,229,255,0.07)',
    border: 'rgba(0,229,255,0.2)',
  },
  {
    Icon: Zap,
    value: '6+',
    label: 'Audit categories',
    color: '#6366F1',
    bg: 'rgba(99,102,241,0.08)',
    border: 'rgba(99,102,241,0.22)',
  },
  {
    Icon: Shield,
    value: '$0',
    label: 'To get started',
    color: '#22c55e',
    bg: 'rgba(34,197,94,0.07)',
    border: 'rgba(34,197,94,0.2)',
  },
  {
    Icon: Star,
    value: '100%',
    label: 'Real Lighthouse data',
    color: '#f59e0b',
    bg: 'rgba(245,158,11,0.07)',
    border: 'rgba(245,158,11,0.2)',
  },
] as const;

export default function SocialProofBar() {
  const [liveCount, setLiveCount] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch('/api/stats/audits')
      .then(r => r.json())
      .then((d: { total?: number }) => {
        if (typeof d.total === 'number') setLiveCount(d.total);
      })
      .catch(() => { /* silent — chip stays hidden if fetch fails */ })
      .finally(() => setLoaded(true));
  }, []);

  // Threshold gate: a low audit count (e.g. "7 audits run") is a *negative*
  // trust signal — competitors can screenshot it and frame us as not-yet-launched.
  // We only render the chip once we cross a meaningful volume floor. Below
  // that threshold, omitting the stat entirely is neutral; showing a low
  // number is damaging.
  //
  // Rationale for 500: that's roughly the volume at which "k+" formatting
  // (`formatCount` rounds to thousands at >=1000) starts to feel honest. Until
  // then, the absolute number is more revealing than reassuring.
  const AUDIT_COUNT_DISPLAY_THRESHOLD = 500;
  const showLiveCount =
    loaded && liveCount !== null && liveCount >= AUDIT_COUNT_DISPLAY_THRESHOLD;
  const liveStatValue = liveCount !== null ? formatCount(liveCount) : '';

  return (
    <section
      aria-label="Key product stats"
      className="relative py-6 overflow-hidden"
      style={{ background: 'rgba(3,4,16,0.98)', borderTop: '1px solid rgba(255,255,255,0.05)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}
    >
      <div className="container mx-auto max-w-5xl px-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="flex items-center justify-center gap-3 flex-wrap"
        >
          {/* Live audit counter — only renders when we have real data */}
          {showLiveCount && (
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: 0 }}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl"
              style={{ background: 'rgba(167,99,241,0.08)', border: '1px solid rgba(167,99,241,0.22)' }}
              aria-label={`${liveStatValue} audits run`}
            >
              <Activity size={14} style={{ color: '#a763f1', flexShrink: 0 }} />
              <motion.span
                key={liveStatValue}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="text-sm font-black"
                style={{ color: '#a763f1' }}
              >
                {liveStatValue}
              </motion.span>
              <span className="text-xs font-medium" style={{ color: 'rgba(148,163,184,0.65)' }}>Audits run</span>
            </motion.div>
          )}

          {/* Static stats */}
          {STATIC_STATS.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, scale: 0.92 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: (i + 1) * 0.07 }}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl"
              style={{ background: s.bg, border: `1px solid ${s.border}` }}
            >
              <s.Icon size={14} style={{ color: s.color, flexShrink: 0 }} />
              <span className="text-sm font-black" style={{ color: s.color }}>{s.value}</span>
              <span className="text-xs font-medium" style={{ color: 'rgba(148,163,184,0.65)' }}>{s.label}</span>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
