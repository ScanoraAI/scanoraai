/**
 * BeforeAfterSection — Illustrative transformation showcase.
 * Clearly labeled as a simulated example — never real customer data.
 */
import { motion, type Variants, useReducedMotion } from 'motion/react';
import { Zap, ArrowRight, AlertTriangle } from 'lucide-react';
import { useMobile } from '@/lib/use-mobile';
import BeforeAfterSlider from '@/components/BeforeAfterSlider';

const METRICS = [
  { label: 'SEO Score', before: 38, after: 97, delta: '+59 pts', color: '#22d3ee' },
  { label: 'Load Time', before: '4.2s', after: '1.1s', delta: '−74%', color: '#34d399' },
  { label: 'Mobile Score', before: 41, after: 98, delta: '+57 pts', color: '#818cf8' },
  { label: 'Accessibility', before: 52, after: 97, delta: '+45 pts', color: '#fbbf24' },
] as const;

const BARS = [
  { label: 'SEO', before: 22, after: 97, color: '#22d3ee' },
  { label: 'Performance', before: 38, after: 94, color: '#34d399' },
  { label: 'Mobile', before: 41, after: 98, color: '#818cf8' },
  { label: 'Accessibility', before: 52, after: 97, color: '#fbbf24' },
] as const;

export default function BeforeAfterSection() {
  const isMobile = useMobile();
  const prefersReducedMotion = useReducedMotion();

  const fadeUp: Variants = prefersReducedMotion
    ? { hidden: { opacity: 1, y: 0 }, visible: { opacity: 1, y: 0 } }
    : {
        hidden: { opacity: 0, y: isMobile ? 12 : 24 },
        visible: { opacity: 1, y: 0, transition: { duration: isMobile ? 0.3 : 0.45, ease: 'easeOut' as const } },
      };
  const stagger: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: prefersReducedMotion ? 0 : isMobile ? 0.04 : 0.08 } },
  };

  return (
    <section
      id="before-after"
      className="section-offscreen bx-section-rule py-20 sm:py-24 relative overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #080d1e 0%, #05070f 100%)',
        scrollMarginTop: '96px',
        contentVisibility: 'auto',
        containIntrinsicSize: 'auto 950px',
      }}
    >
      <div
        aria-hidden="true"
        className="bx-mega-ghost bx-mega-ghost-cyan"
        style={{
          fontSize: 'clamp(6rem, 21vw, 18rem)',
          top: '0.1em',
          left: '-2%',
        }}
      >
        IMPACT
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 'some' }}>
          {/* Header */}
          <motion.div variants={fadeUp} className="text-center max-w-3xl mx-auto mb-10">
            <span className="bx-eyebrow mb-4">
              <Zap size={12} fill="currentColor" /> Illustrative Transformation
            </span>
            <h2
              className="bx-display mb-4"
              style={{ fontSize: 'clamp(3rem, 7.2vw, 5.8rem)', color: '#f8fafc' }}
            >
              This is what a{' '}
              <span className="bx-grad-shimmer">fixed site looks like.</span>
            </h2>
            <p className="text-sm sm:text-base leading-relaxed mb-5" style={{ color: '#a5b4cf' }}>
              Side-by-side sample comparison. Actual outcomes depend on your starting codebase, hosting, and third-party scripts.
            </p>
            <p
              className="text-xs sm:text-sm font-bold inline-flex items-center gap-2 px-4 py-2 rounded-full"
              style={{
                color: '#fcd34d',
                background: 'rgba(245,158,11,0.12)',
                border: '1px solid rgba(245,158,11,0.42)',
              }}
              role="note"
              aria-label="Simulated example — not real customer data"
            >
              <AlertTriangle size={14} aria-hidden="true" />
              Simulated Example — Not Real Customer Data
            </p>
          </motion.div>

          {/* Big Metric Delta Band */}
          <motion.div variants={fadeUp} className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
            {METRICS.map((m) => (
              <div
                key={m.label}
                className="bx-card bx-card-topline p-5 text-center"
                style={{ '--bx-line-color': m.color } as React.CSSProperties}
                onMouseMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty('--bx-mx', `${e.clientX - r.left}px`);
                  e.currentTarget.style.setProperty('--bx-my', `${e.clientY - r.top}px`);
                }}
              >
                <p className="text-xs font-bold uppercase tracking-[0.14em] mb-2" style={{ color: '#94a3b8' }}>
                  {m.label}
                </p>
                <div className="flex items-center justify-center gap-2 mb-2">
                  <span className="text-base font-bold line-through tabular-nums" style={{ color: '#f87171' }}>
                    {m.before}
                  </span>
                  <ArrowRight size={14} style={{ color: m.color }} />
                  <span
                    className="font-bold tabular-nums leading-none"
                    style={{
                      fontFamily: '"Sofia Sans Extra Condensed", ui-sans-serif, sans-serif',
                      fontSize: '3.2rem',
                      color: m.color,
                      textShadow: `0 0 22px ${m.color}44`,
                    }}
                  >
                    {m.after}
                  </span>
                </div>
                <span
                  className="inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-full tabular-nums"
                  style={{
                    background: `${m.color}1a`,
                    color: m.color,
                    border: `1px solid ${m.color}44`,
                  }}
                >
                  {m.delta}
                </span>
              </div>
            ))}
          </motion.div>

          {/* Interactive Comparison Frame (mobile-safeguarded via .bx-ba-wrap) */}
          <motion.div
            variants={fadeUp}
            className="bx-ba-wrap bx-card p-4 sm:p-6 mb-8 max-w-5xl mx-auto"
            style={{
              borderColor: 'rgba(124,140,255,0.34)',
              boxShadow: '0 26px 80px rgba(0,0,0,0.55), 0 0 50px rgba(91,115,255,0.14)',
            }}
          >
            <BeforeAfterSlider />
          </motion.div>

          {/* Score Comparison Bars */}
          <motion.div variants={fadeUp} className="bx-card p-6 sm:p-8 max-w-5xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-7">
              <h3 className="bx-display-tight text-[2rem]" style={{ color: '#f8fafc' }}>
                Sample Score Comparison
              </h3>
              <div className="flex items-center gap-4 text-xs font-semibold">
                <span className="flex items-center gap-2" style={{ color: '#cbd5e1' }}>
                  <span className="w-3 h-2 rounded-full" style={{ background: '#ef4444' }} /> Before
                </span>
                <span className="flex items-center gap-2" style={{ color: '#cbd5e1' }}>
                  <span className="w-3 h-2 rounded-full" style={{ background: 'linear-gradient(90deg, #5b73ff, #22d3ee)' }} /> After (sample)
                </span>
              </div>
            </div>

            <div className="space-y-5">
              {BARS.map((m) => (
                <div key={m.label} className="grid grid-cols-[100px_1fr_72px] sm:grid-cols-[120px_1fr_80px] items-center gap-3 sm:gap-5">
                  <span className="text-xs sm:text-sm font-bold text-right" style={{ color: '#cbd5e1' }}>
                    {m.label}
                  </span>
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${m.before}%`,
                          background: 'linear-gradient(90deg, rgba(239,68,68,0.55), #f87171)',
                        }}
                      />
                    </div>
                    <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                      <motion.div
                        className="h-full rounded-full"
                        style={{
                          background: `linear-gradient(90deg, #5b73ff, ${m.color})`,
                          boxShadow: `0 0 12px ${m.color}66`,
                        }}
                        initial={{ width: '0%' }}
                        whileInView={{ width: `${m.after}%` }}
                        viewport={{ once: true, amount: 'some' }}
                        transition={{ duration: 0.9, ease: 'easeOut' as const }}
                      />
                    </div>
                  </div>
                  <span
                    className="text-xs sm:text-sm font-extrabold tabular-nums text-right"
                    style={{ color: m.color }}
                  >
                    +{m.after - m.before} pts
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
