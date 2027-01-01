/**
 * HowItWorksSection — Bold numbered 4-step workflow with huge outlined numerals
 * and spotlight hover bento cards.
 */
import { motion } from 'motion/react';
import { Zap, Globe, BarChart2, Code2 } from 'lucide-react';
import { RevealSection } from '@/components/ui/motion-primitives';

const STEPS = [
  {
    step: '01',
    icon: Globe,
    title: 'Paste your URL',
    desc: 'Drop in any live website address. No account, no plugin, no card — your scan kicks off in a single click.',
    color: '#818cf8',
    meta: 'Instant start',
  },
  {
    step: '02',
    icon: Zap,
    title: 'Live audit, median of up to 5 runs',
    desc: 'Hits Google PageSpeed Insights directly plus 18 verified signals across security, SEO, accessibility, DNS, and CWV.',
    color: '#22d3ee',
    meta: 'Never cached',
  },
  {
    step: '03',
    icon: BarChart2,
    title: 'Ranked by real impact',
    desc: 'Every finding comes with a plain-English explanation, evidence source label, and priority ordering.',
    color: '#a5b4fc',
    meta: '18 signals',
  },
  {
    step: '04',
    icon: Code2,
    title: 'Fix DIY or Done For You',
    desc: 'Copy-paste code snippets yourself for free, unlock the full PDF plan for $9, or hand off top fixes for $499.',
    color: '#34d399',
    meta: '$0 to $499',
  },
] as const;

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="bx-section-rule relative py-20 sm:py-24 overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #05070f 0%, #080d1e 100%)',
        scrollMarginTop: '96px',
      }}
    >
      <div className="bx-dot-bg" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="bx-mega-ghost"
        style={{
          fontSize: 'clamp(6rem, 20vw, 17rem)',
          top: '0.15em',
          right: '-2%',
        }}
      >
        PROCESS
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6">
        <RevealSection className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <span className="bx-eyebrow mb-4">
              <Zap size={12} fill="currentColor" /> How It Works
            </span>
            <h2
              className="bx-display"
              style={{ fontSize: 'clamp(3rem, 7vw, 5.8rem)', color: '#f8fafc' }}
            >
              From URL to fixes in{' '}
              <span className="bx-grad-electric">4 clear steps.</span>
            </h2>
          </div>
          <p className="text-sm sm:text-base leading-relaxed max-w-md" style={{ color: '#a5b4cf' }}>
            Simple sites finish in ~30 seconds; heavy SPAs take up to 5 minutes because five Lighthouse runs are averaged for stability.
          </p>
        </RevealSection>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            return (
              <motion.div
                key={s.step}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.45, delay: i * 0.08 }}
                className="flex"
              >
                <div
                  className="bx-card bx-card-topline w-full p-6 flex flex-col justify-between gap-6"
                  style={
                    {
                      '--bx-line-color': `${s.color}cc`,
                      '--bx-step-color': `${s.color}99`,
                    } as React.CSSProperties
                  }
                  onMouseMove={(e) => {
                    const r = e.currentTarget.getBoundingClientRect();
                    e.currentTarget.style.setProperty('--bx-mx', `${e.clientX - r.left}px`);
                    e.currentTarget.style.setProperty('--bx-my', `${e.clientY - r.top}px`);
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="bx-step-num" aria-hidden="true">
                      {s.step}
                    </span>
                    <span
                      className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
                      style={{
                        background: `${s.color}1a`,
                        border: `1px solid ${s.color}48`,
                        color: s.color,
                        boxShadow: `0 0 24px ${s.color}28`,
                      }}
                    >
                      <Icon size={20} />
                    </span>
                  </div>

                  <div>
                    <span
                      className="inline-block text-[10px] font-bold uppercase tracking-[0.14em] mb-2"
                      style={{ color: s.color }}
                    >
                      {s.meta}
                    </span>
                    <h3
                      className="bx-display-tight text-[1.95rem] mb-2"
                      style={{ color: '#f8fafc' }}
                    >
                      {s.title}
                    </h3>
                    <p className="text-sm leading-relaxed" style={{ color: '#a5b4cf' }}>
                      {s.desc}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
