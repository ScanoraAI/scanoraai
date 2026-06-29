import { motion, type Variants } from 'motion/react';
import { Link } from 'react-router-dom';
import { ArrowRight, FileText, Activity, Database, Code2, ExternalLink, Zap } from 'lucide-react';

/**
 * "Built in the open" receipts strip.
 *
 * Replaces the testimonials section pre-launch (no real customer case studies
 * yet — see roadmap). Surfaces verifiable trust signals instead of synthetic
 * social proof: methodology, reliability, transparency endpoint, engine
 * version, and the open self-audit invitation.
 *
 * Each card links to a real, public artifact a sceptical visitor can click
 * and verify in one step. This is the same screen real estate, used for
 * proof rather than persuasion.
 */

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
};

const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

type Receipt = {
  icon: typeof FileText;
  label: string;
  title: string;
  description: string;
  href: string;
  external?: boolean;
  accent: string;
  glow: string;
};

const RECEIPTS: Receipt[] = [
  {
    icon: FileText,
    label: 'Methodology',
    title: 'How every score is computed',
    description: '18 verified signals, scoring math, and the exact rules behind every signal. Read it before you trust the number.',
    href: '/methodology',
    accent: '#6366F1',
    glow: 'rgba(99,102,241,0.18)',
  },
  {
    icon: Activity,
    label: 'Reliability',
    title: 'What happens when a source fails',
    description: 'Per-provider quotas, throttling policies, and failure modes. We never invent a number to cover a gap — when a source is down, the audit says so.',
    href: '/reliability',
    accent: '#00e5ff',
    glow: 'rgba(0,229,255,0.18)',
  },
  {
    icon: Database,
    label: 'Transparency',
    title: 'Live engine receipts',
    description: 'Real-time JSON: engine version, source health, recent audit counts, error rates. Refreshed automatically — no curated demo data.',
    href: '/transparency',
    accent: '#a763f1',
    glow: 'rgba(167,99,241,0.18)',
  },
  {
    icon: Code2,
    label: 'Engine v10.0',
    title: 'Audit engine changelog',
    description: 'Every release, every signal added, every scoring change — versioned and dated. JS-shell detection, rendered-meta extraction, 5-run PSI median.',
    href: '/methodology#changelog',
    accent: '#10b981',
    glow: 'rgba(16,185,129,0.18)',
  },
];

export default function BuiltInOpenSection({ onAuditClick }: { onAuditClick?: () => void }) {
  return (
    <section
      id="built-in-open"
      className="section-offscreen py-16 md:py-20 relative overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #030510 0%, #080a14 100%)',
        scrollMarginTop: '96px',
      }}
      aria-labelledby="built-in-open-heading"
    >
      <div className="neon-divider absolute inset-x-0 top-0 pointer-events-none" />

      {/* Ambient glow */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div style={{ position: 'absolute', top: '15%', left: '50%', transform: 'translateX(-50%)', width: 900, height: 450, background: 'radial-gradient(ellipse, rgba(99,102,241,0.10) 0%, transparent 70%)', filter: 'blur(60px)' }} />
        <div style={{ position: 'absolute', bottom: '10%', right: '8%', width: 420, height: 360, background: 'radial-gradient(ellipse, rgba(0,229,255,0.07) 0%, transparent 70%)', filter: 'blur(50px)' }} />
      </div>

      <motion.div
        variants={stagger}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-80px' }}
        className="container mx-auto max-w-7xl px-4 relative z-10"
      >
        {/* Header */}
        <motion.div variants={fadeUp} className="text-center mb-10 md:mb-12">
          <span
            className="section-label-glow mb-4 inline-flex items-center gap-1.5"
            style={{
              color: '#a5b4fc',
              background: 'rgba(99,102,241,0.10)',
              border: '1px solid rgba(99,102,241,0.30)',
              boxShadow: '0 0 24px rgba(99,102,241,0.14)',
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px rgba(16,185,129,0.6)' }} />
            Built in the open
          </span>
          <h2
            id="built-in-open-heading"
            className="font-black tracking-tight leading-tight mb-4"
            style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', letterSpacing: '-0.05em' }}
          >
            <span style={{ color: '#f1f5f9' }}>No testimonials. </span>
            <span
              style={{
                background: 'linear-gradient(135deg, #00e5ff 0%, #6366F1 50%, #c084fc 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                filter: 'drop-shadow(0 0 28px rgba(99,102,241,0.45))',
              }}
            >
              Just receipts.
            </span>
          </h2>
          <p
            className="text-base leading-relaxed mx-auto"
            style={{ color: 'rgba(148,163,184,0.7)', maxWidth: '64ch' }}
          >
            We&apos;re early — building in public. We don&apos;t have a wall of customer quotes yet, and we&apos;d rather show you the audit
            engine&apos;s actual receipts than invent ones. Every link below is a public artifact you can verify in one click.
          </p>
        </motion.div>

        {/* Receipt cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          {RECEIPTS.map((r) => {
            const Icon = r.icon;
            const cardContent = (
              <div
                className="h-full rounded-2xl p-5 border transition-all duration-300 group relative overflow-hidden"
                style={{
                  background: 'rgba(8,10,20,0.7)',
                  borderColor: 'rgba(99,102,241,0.15)',
                  backdropFilter: 'blur(12px)',
                }}
              >
                {/* Hover glow */}
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                  style={{ background: `radial-gradient(ellipse at top, ${r.glow} 0%, transparent 70%)` }}
                  aria-hidden="true"
                />

                <div className="relative z-10">
                  {/* Icon + label */}
                  <div className="flex items-center justify-between mb-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{
                        background: `${r.accent}18`,
                        border: `1px solid ${r.accent}35`,
                        boxShadow: `0 0 16px ${r.glow}`,
                      }}
                    >
                      <Icon size={18} style={{ color: r.accent }} aria-hidden="true" />
                    </div>
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full"
                      style={{
                        color: r.accent,
                        background: `${r.accent}10`,
                        border: `1px solid ${r.accent}25`,
                      }}
                    >
                      {r.label}
                    </span>
                  </div>

                  {/* Title */}
                  <h3
                    className="text-sm md:text-base font-bold mb-2 leading-tight"
                    style={{ color: '#f1f5f9', letterSpacing: '-0.01em' }}
                  >
                    {r.title}
                  </h3>

                  {/* Description */}
                  <p
                    className="text-xs leading-relaxed mb-4"
                    style={{ color: 'rgba(148,163,184,0.7)' }}
                  >
                    {r.description}
                  </p>

                  {/* Link arrow */}
                  <div
                    className="inline-flex items-center gap-1.5 text-xs font-bold"
                    style={{ color: r.accent }}
                  >
                    {r.external ? (
                      <>
                        Open <ExternalLink size={11} />
                      </>
                    ) : (
                      <>
                        Read <ArrowRight size={11} className="group-hover:translate-x-0.5 transition-transform" />
                      </>
                    )}
                  </div>
                </div>
              </div>
            );

            return (
              <motion.div key={r.label} variants={fadeUp}>
                {r.external ? (
                  <a href={r.href} target="_blank" rel="noopener noreferrer" className="block h-full">
                    {cardContent}
                  </a>
                ) : (
                  <Link to={r.href} className="block h-full">
                    {cardContent}
                  </Link>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Bottom CTA — the strongest receipt is the user running it themselves */}
        <motion.div variants={fadeUp} className="text-center">
          <p
            className="text-sm mb-5 mx-auto"
            style={{ color: 'rgba(148,163,184,0.75)', maxWidth: '52ch' }}
          >
            The fastest way to verify any of this: run a free audit on your own URL. No signup, no card,
            same engine, real numbers.
          </p>
          <a
            href="#hero-input"
            onClick={(e) => {
              e.preventDefault();
              if (onAuditClick) onAuditClick();
            }}
            className="btn-shimmer-sweep inline-flex items-center gap-2 px-6 py-3.5 text-sm font-black text-white rounded-xl relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, #00b4d8 0%, #6366F1 50%, #a763f1 100%)',
              boxShadow:
                '0 0 32px rgba(0,180,216,0.5), 0 0 16px rgba(99,102,241,0.4), inset 0 2px 0 rgba(255,255,255,0.2)',
            }}
          >
            <span
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.12) 50%, transparent 70%)',
                backgroundSize: '200% 100%',
                animation: 'btn-shimmer 3.5s linear infinite',
              }}
              aria-hidden="true"
            />
            <Zap size={13} fill="white" className="relative z-10" aria-hidden="true" />
            <span className="relative z-10">Analyze My Site Free →</span>
          </a>
          <p
            className="text-[11px] mt-4"
            style={{ color: 'rgba(100,116,139,0.6)' }}
          >
            Once we have customer case studies with public URLs, this section will become real testimonials.
            We won&apos;t fake it in the meantime.
          </p>
        </motion.div>
      </motion.div>
    </section>
  );
}
