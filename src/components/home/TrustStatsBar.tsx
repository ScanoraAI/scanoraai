import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ShieldCheck, Zap, RefreshCw, Activity } from 'lucide-react';
import { engineConfig } from '@/lib/engine-config';

const STATS = [
  {
    value: String(engineConfig.signalCount),
    unit: '',
    label: 'Verified Signals',
    sub: '10 APIs · 5 parsers · 3 probes',
    accent: '#22d3ee',
    icon: Zap,
  },
  {
    value: '5×',
    unit: '',
    label: 'Median Runs',
    sub: 'Reduces Lighthouse score noise',
    accent: '#818cf8',
    icon: RefreshCw,
  },
  {
    value: '~30s',
    unit: '',
    label: 'Simple Site Scan',
    sub: 'Complex SPAs up to 5 min',
    accent: '#34d399',
    icon: Activity,
  },
  {
    // No figure here on purpose. The old "83/100" self-audit stat had no
    // stored measurement behind it (/api/transparency reported no completed
    // self-audit), so it was removed on 1 Jan 2027. The tile stays for the
    // layout and links to the page that publishes the real run when one lands.
    value: '—',
    unit: '',
    label: 'Self-Audit',
    sub: 'published when a run completes',
    accent: '#fbbf24',
    icon: ShieldCheck,
    href: '/self-audit',
  },
] as const;

export function TrustStatsBar() {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: 'easeOut' as const }}
      className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 w-full"
    >
      {STATS.map((stat) => {
        const Icon = stat.icon;
        const inner = (
          <div
            className="bx-card bx-card-topline h-full p-5 sm:p-6 flex flex-col justify-between gap-4"
            style={{ '--bx-line-color': `${stat.accent}cc` } as React.CSSProperties}
            onMouseMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty('--bx-mx', `${e.clientX - r.left}px`);
              e.currentTarget.style.setProperty('--bx-my', `${e.clientY - r.top}px`);
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{
                  background: `${stat.accent}18`,
                  border: `1px solid ${stat.accent}42`,
                  color: stat.accent,
                }}
              >
                <Icon size={17} />
              </span>
              {'href' in stat && (
                <ArrowUpRight size={15} style={{ color: stat.accent }} />
              )}
            </div>

            <div>
              <div className="flex items-baseline gap-1">
                <span
                  className="bx-stat-num"
                  style={{ color: '#f8fafc', textShadow: `0 0 28px ${stat.accent}35` }}
                >
                  {stat.value}
                </span>
                {stat.unit && (
                  <span
                    className="font-bold tabular-nums"
                    style={{
                      fontFamily: '"Sofia Sans Extra Condensed", ui-sans-serif, sans-serif',
                      fontSize: '1.65rem',
                      color: stat.accent,
                    }}
                  >
                    {stat.unit}
                  </span>
                )}
              </div>
              <p className="text-sm font-bold mt-1.5" style={{ color: '#e2e8f0' }}>
                {stat.label}
              </p>
              <p className="text-xs mt-0.5 leading-snug" style={{ color: '#94a3b8' }}>
                {stat.sub}
              </p>
            </div>
          </div>
        );

        return 'href' in stat ? (
          <Link
            key={stat.label}
            to={stat.href}
            className="block rounded-[22px] focus-visible:outline-none"
          >
            {inner}
          </Link>
        ) : (
          <div key={stat.label}>{inner}</div>
        );
      })}
    </motion.div>
  );
}
