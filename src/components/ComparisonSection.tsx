import { motion, type Variants } from 'motion/react';
import { Check, X, Minus, Zap, TrendingUp, Building2, Wrench } from 'lucide-react';
import { scrollToId } from '@/lib/scroll-utils';

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
};
const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07 } },
};

type CellValue = true | false | null | string;

const ROWS: {
  feature: string;
  category: string;
  scanora: CellValue;
  scanners: CellValue;
  agencies: CellValue;
}[] = [
  // Speed & Ease
  { category: 'Speed & Ease',   feature: 'Audit ready in 30s–5 min',          scanora: true,          scanners: null,          agencies: false },
  { category: 'Speed & Ease',   feature: 'No account or signup required',      scanora: true,          scanners: false,         agencies: false },
  { category: 'Speed & Ease',   feature: 'Shareable report link',              scanora: true,          scanners: true,          agencies: null  },
  // Intelligence
  { category: 'Intelligence',   feature: 'Real Lighthouse / CWV scores',       scanora: true,          scanners: true,          agencies: true  },
  { category: 'Intelligence',   feature: '18 verified data sources',          scanora: true,          scanners: false,         agencies: null  },
  { category: 'Intelligence',   feature: 'WCAG 2.1 AA via axe-core',             scanora: true,          scanners: null,          agencies: null  },
  { category: 'Intelligence',   feature: 'TLS / security-headers grade',        scanora: true,          scanners: false,         agencies: null  },
  { category: 'Intelligence',   feature: 'Malware / phishing screen',           scanora: true,          scanners: false,         agencies: null  },
  { category: 'Intelligence',   feature: 'AI-ranked fix priority list',         scanora: true,          scanners: false,         agencies: false },
  { category: 'Intelligence',   feature: 'AI-explained per-issue fixes',        scanora: true,          scanners: false,         agencies: null  },
  { category: 'Intelligence',   feature: 'SEO + UX + Accessibility in one',     scanora: true,          scanners: false,         agencies: true  },
  { category: 'Intelligence',   feature: 'Copy-paste code fix suggestions',     scanora: true,          scanners: false,         agencies: false },
  // Service
  { category: 'Service',        feature: 'Managed full-site rebuild option',    scanora: true,          scanners: false,         agencies: true  },
  { category: 'Service',        feature: 'Turnaround < 1 week',                 scanora: true,          scanners: 'N/A',         agencies: false },
  { category: 'Service',        feature: 'Transparent flat-rate pricing',       scanora: true,          scanners: null,          agencies: false },
  // Cost
  { category: 'Cost',           feature: 'Free forever tier',                   scanora: true,          scanners: null,          agencies: false },
  { category: 'Cost',           feature: 'Starting price',                      scanora: 'Free',        scanners: '$15–130/mo',  agencies: '$2k–10k' },
  { category: 'Cost',           feature: 'Avg. time to first result',           scanora: '30s–5 min',   scanners: '~1–2 min',    agencies: '2–4 weeks' },
];

const COLS = [
  {
    key: 'scanora' as const,
    label: 'ScanoraAI',
    sublabel: 'AI-powered audit + rebuild',
    highlight: true,
    accent: '#6366F1',
    icon: Zap,
    badge: 'Best Value',
    badgeBg: '#6366F1',
  },
  {
    key: 'scanners' as const,
    label: 'Generic Scanners',
    sublabel: 'GTmetrix, SEMrush, etc.',
    highlight: false,
    accent: '#64748b',
    icon: Wrench,
    badge: null,
    badgeBg: '',
  },
  {
    key: 'agencies' as const,
    label: 'Web Agencies',
    sublabel: 'Traditional dev shops',
    highlight: false,
    accent: '#64748b',
    icon: Building2,
    badge: null,
    badgeBg: '',
  },
];

function Cell({ value, highlight }: { value: CellValue; highlight: boolean }) {
  if (value === true)  return (
    <div className="flex items-center justify-center">
      <motion.div
        whileHover={{ scale: 1.15 }}
        className="w-6 h-6 rounded-full flex items-center justify-center"
        style={{
          background: highlight ? 'rgba(16,185,129,0.18)' : 'rgba(71,85,105,0.12)',
          border: `1px solid ${highlight ? 'rgba(16,185,129,0.4)' : 'rgba(71,85,105,0.2)'}`,
          boxShadow: highlight ? '0 0 12px rgba(16,185,129,0.25)' : 'none',
        }}>
        <Check size={11} style={{ color: highlight ? '#10b981' : '#475569' }} />
      </motion.div>
    </div>
  );
  if (value === false) return (
    <div className="flex items-center justify-center">
      <div className="w-6 h-6 rounded-full flex items-center justify-center"
        style={{ background: 'rgba(30,30,40,0.5)', border: '1px solid rgba(55,65,81,0.3)' }}>
        <X size={10} style={{ color: '#374151' }} />
      </div>
    </div>
  );
  if (value === null)  return (
    <div className="flex items-center justify-center">
      <Minus size={13} style={{ color: 'rgba(55,65,81,0.5)' }} />
    </div>
  );
  return (
    <span className="text-xs font-bold text-center block" style={{ color: highlight ? '#a5b4fc' : '#475569' }}>
      {value}
    </span>
  );
}

// Group rows by category
function groupRows() {
  const groups: { category: string; rows: typeof ROWS }[] = [];
  for (const row of ROWS) {
    const existing = groups.find(g => g.category === row.category);
    if (existing) existing.rows.push(row);
    else groups.push({ category: row.category, rows: [row] });
  }
  return groups;
}

const CATEGORY_COLORS: Record<string, string> = {
  'Speed & Ease': '#00e5ff',
  'Intelligence': '#a5b4fc',
  'Service': '#10b981',
  'Cost': '#f59e0b',
};

export default function ComparisonSection() {
  const groups = groupRows();

  return (
    <section
      className="py-14 px-4 relative overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #020308 0%, #04050f 100%)' }}
    >
      {/* Neon top divider */}
      <div className="neon-divider absolute top-0 left-0 right-0 pointer-events-none" />
      {/* Bottom divider */}
      <div className="neon-divider absolute bottom-0 left-0 right-0 pointer-events-none" />

      {/* Background radial glows — stronger */}
      <div className="absolute inset-0 pointer-events-none">
        <div style={{ position: 'absolute', top: '5%', left: '50%', transform: 'translateX(-50%)', width: 1000, height: 700,
          background: 'radial-gradient(ellipse, rgba(99,102,241,0.07) 0%, transparent 65%)', filter: 'blur(40px)' }} />
        <div style={{ position: 'absolute', bottom: '5%', right: '5%', width: 500, height: 500,
          background: 'radial-gradient(ellipse, rgba(0,229,255,0.07) 0%, transparent 70%)', filter: 'blur(60px)' }} />
        <div style={{ position: 'absolute', top: '40%', left: '5%', width: 400, height: 400,
          background: 'radial-gradient(ellipse, rgba(192,132,252,0.06) 0%, transparent 70%)', filter: 'blur(50px)' }} />
      </div>

      <div className="container mx-auto max-w-5xl relative z-10">
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          {/* Header */}
          <motion.div variants={fadeUp} className="text-center mb-8">
            <span className="section-label-indigo">
              <TrendingUp size={10} /> How we compare
            </span>
            <h2 className="font-bold text-center tracking-tight leading-tight mb-5"
              style={{ fontSize: 'clamp(2rem, 4.5vw, 3.2rem)', letterSpacing: '-0.04em', color: '#f1f5f9' }}>
              Not just another{' '}
              <span className="heading-neon-cyan">speed checker.</span>
            </h2>
            <p className="text-base max-w-lg mx-auto" style={{ color: '#94a3b8', lineHeight: 1.75 }}>
              Most tools tell you your score. ScanoraAI tells you exactly what to fix — and can fix it for you.
            </p>
          </motion.div>

          {/* Table */}
          <motion.div variants={fadeUp} className="rounded-2xl overflow-hidden"
            style={{
              border: '1px solid rgba(99,102,241,0.28)',
              background: 'rgba(3,4,14,0.97)',
              backdropFilter: 'blur(32px)',
              WebkitBackdropFilter: 'blur(32px)',
              boxShadow: '0 0 0 1px rgba(255,255,255,0.04) inset, 0 40px 120px rgba(0,0,0,0.7), 0 0 40px rgba(99,102,241,0.04)',
            }}>

            {/* Column headers */}
            <div className="grid" style={{ gridTemplateColumns: '1.4fr repeat(3, minmax(0, 1fr))' }}>
              <div className="px-5 py-6 border-b border-r" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: 'rgba(148,163,184,0.3)' }}>
                  Feature
                </p>
              </div>
              {COLS.map(col => (
                <div key={col.key}
                  className="px-4 py-6 text-center border-b border-r last:border-r-0 relative"
                  style={{
                    borderColor: 'rgba(255,255,255,0.06)',
                    background: col.highlight
                      ? 'linear-gradient(180deg, rgba(99,102,241,0.14) 0%, rgba(99,102,241,0.06) 100%)'
                      : 'transparent',
                  }}>
                  {/* Top accent line for Scanora — glowing */}
                  {col.highlight && (
                    <>
                      <div className="absolute top-0 left-0 right-0 h-0.5"
                        style={{ background: 'linear-gradient(90deg, transparent, #6366F1, #00e5ff, #c084fc, transparent)', boxShadow: '0 0 6px rgba(99,102,241,0.35), 0 0 12px rgba(0,229,255,0.18)' }} />
                      <div className="absolute top-0 left-0 right-0 h-16 pointer-events-none"
                        style={{ background: 'linear-gradient(180deg, rgba(99,102,241,0.1) 0%, transparent 100%)' }} />
                    </>
                  )}
                  {col.badge && (
                    <div className="flex justify-center mb-2.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold"
                        style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', color: '#fff', boxShadow: '0 0 20px rgba(99,102,241,0.6), 0 0 40px rgba(99,102,241,0.2)' }}>
                        <Zap size={8} fill="white" /> {col.badge}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-center gap-1.5 mb-1.5">
                    <col.icon size={13} style={{ color: col.highlight ? '#a5b4fc' : '#475569' }} />
                    <p className="text-xs font-bold" style={{ color: col.highlight ? '#e2e8f0' : '#64748b' }}>
                      {col.label}
                    </p>
                  </div>
                  <p className="text-[10px]" style={{ color: col.highlight ? 'rgba(165,180,252,0.75)' : 'rgba(100,116,139,0.65)' }}>
                    {col.sublabel}
                  </p>
                </div>
              ))}
            </div>

            {/* Grouped rows */}
            {groups.map((group) => (
              <div key={group.category}>
                {/* Category header */}
                <div className="grid" style={{ gridTemplateColumns: '1.4fr repeat(3, minmax(0, 1fr))' }}>
                  <div className="px-5 py-2.5 border-b col-span-4 flex items-center gap-2.5"
                    style={{ borderColor: 'rgba(255,255,255,0.04)', background: 'rgba(255,255,255,0.02)' }}>
                    <div className="w-2 h-2 rounded-full"
                      style={{ background: CATEGORY_COLORS[group.category] || '#6366F1', boxShadow: `0 0 10px ${CATEGORY_COLORS[group.category] || '#6366F1'}, 0 0 20px ${CATEGORY_COLORS[group.category] || '#6366F1'}60` }} />
                    <span className="text-[10px] font-bold uppercase tracking-widest"
                      style={{ color: CATEGORY_COLORS[group.category] || '#6366F1', letterSpacing: '0.12em' }}>
                      {group.category}
                    </span>
                  </div>
                </div>

                {group.rows.map((row, i) => (
                  <motion.div key={row.feature}
                    className="grid neon-row-hover"
                    style={{
                      gridTemplateColumns: '1.4fr repeat(3, minmax(0, 1fr))',
                      background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.008)',
                    }}>
                    {/* Feature label */}
                    <div className="px-5 py-4 border-b border-r flex items-center"
                      style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                      <span className="text-xs font-medium leading-snug" style={{ color: 'rgba(203,213,225,0.85)' }}>
                        {row.feature}
                      </span>
                    </div>
                    {COLS.map(col => (
                      <div key={col.key}
                        className="px-4 py-4 border-b border-r last:border-r-0 flex items-center justify-center"
                        style={{
                          borderColor: 'rgba(255,255,255,0.04)',
                          background: col.highlight ? 'rgba(99,102,241,0.04)' : 'transparent',
                        }}>
                        <Cell value={row[col.key]} highlight={col.highlight} />
                      </div>
                    ))}
                  </motion.div>
                ))}
              </div>
            ))}

            {/* Footer CTA row */}
            <div className="grid" style={{ gridTemplateColumns: '1.4fr repeat(3, minmax(0, 1fr))' }}>
              <div className="px-5 py-6 border-t" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
                <p className="text-xs font-semibold" style={{ color: 'rgba(148,163,184,0.6)' }}>Ready to start?</p>
              </div>
              {COLS.map(col => (
                <div key={col.key}
                  className="px-4 py-6 border-t border-r last:border-r-0 flex items-center justify-center"
                  style={{
                    borderColor: 'rgba(255,255,255,0.07)',
                    background: col.highlight ? 'rgba(99,102,241,0.08)' : 'transparent',
                  }}>
                  {col.highlight ? (
                    <motion.a
                      href="#hero-input"
                      whileHover={{ scale: 1.06 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={e => { e.preventDefault(); scrollToId('hero-input'); }}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-white btn-neon-primary"
                      style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)' }}>
                      <Zap size={10} fill="white" /> Try Free →
                    </motion.a>
                  ) : (
                    <span className="text-[11px]" style={{ color: 'rgba(100,116,139,0.65)' }}>
                      {col.key === 'scanners' ? 'Sign up required' : 'Contact for quote'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </motion.div>

          {/* Footer note */}
          <motion.p variants={fadeUp} className="text-center text-[11px] mt-6"
            style={{ color: 'rgba(100,116,139,0.65)' }}>
            Comparison based on publicly available free-tier features as of 2026. Agency pricing based on industry averages.
          </motion.p>

        </motion.div>
      </div>
    </section>
  );
}

