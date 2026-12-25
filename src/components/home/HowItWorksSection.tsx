/**
 * HowItWorksSection — 4-step "from URL to fixes" explainer.
 *
 * Extracted from src/pages/index.tsx as part of the index.tsx parse-budget
 * reduction sweep (~3,134 line file). Fully self-contained: no closures over
 * HomePage state. Safe to render anywhere.
 */
import { motion } from 'motion/react';
import { Zap, Globe, BarChart2, Code2 } from 'lucide-react';
import { RevealSection, SpotlightCard } from '@/components/ui/motion-primitives';

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="relative py-14 overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #03040e 0%, #060818 100%)',
        scrollMarginTop: '96px',
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />
      {/* Ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 80% 50% at 50% 50%, rgba(99,102,241,0.07) 0%, transparent 70%)',
        }}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-6">
        {/* Header */}
        <RevealSection className="text-center mb-10">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-5 text-xs font-bold uppercase tracking-widest"
            style={{
              background: 'rgba(99,102,241,0.12)',
              border: '1px solid rgba(99,102,241,0.3)',
              color: '#818cf8',
            }}
          >
            <Zap size={11} fill="currentColor" /> How It Works
          </div>
          <h2
            className="text-3xl md:text-4xl font-black text-white mb-3"
            style={{ letterSpacing: '-0.02em' }}
          >
            From URL to fixes in{' '}
            <span
              style={{
                background: 'linear-gradient(90deg, #6366f1, #a763f1)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              30s to a few minutes
            </span>
          </h2>
          <p
            className="text-sm"
            style={{
              color: 'rgba(148,163,184,0.7)',
              maxWidth: '52ch',
              margin: '0 auto',
            }}
          >
            No sign-up. No fluff. Lighthouse + 23 verified signals, AI-explained
            fixes, copy-paste code. Timing depends on site complexity.
          </p>
        </RevealSection>

        {/* Steps grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {(
            [
              {
                step: '01',
                icon: <Globe size={22} />,
                title: 'Paste your URL',
                desc: 'Enter any live URL. No account, no install — scan starts in one click.',
                color: '#6366f1',
                glow: 'rgba(99,102,241,0.25)',
              },
              {
                step: '02',
                icon: <Zap size={22} />,
                title: 'Live Lighthouse run',
                desc: "We hit Google's PageSpeed API directly. Fresh data every time — never cached.",
                color: '#00e5ff',
                glow: 'rgba(0,229,255,0.2)',
              },
              {
                step: '03',
                icon: <BarChart2 size={22} />,
                title: 'AI ranks every fix',
                desc: 'Each issue explained in plain English, sorted by the impact it has on your rankings.',
                color: '#a763f1',
                glow: 'rgba(167,99,241,0.25)',
              },
              {
                step: '04',
                icon: <Code2 size={22} />,
                title: 'Fix it yourself or let us',
                desc: 'Copy-paste code snippets for DIY fixes, or hand it off for a full AI-powered rebuild.',
                color: '#22c55e',
                glow: 'rgba(34,197,94,0.2)',
              },
            ] as const
          ).map((s, i) => (
            <motion.div
              key={s.step}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: i * 0.1 }}
              whileHover={{ y: -5 }}
              className="relative flex"
            >
              <SpotlightCard
                spotlightColor={s.glow}
                className="relative flex flex-col gap-4 p-6 rounded-2xl w-full"
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.07)',
                  backdropFilter: 'blur(12px)',
                  boxShadow: `0 0 0 1px rgba(255,255,255,0.04), 0 8px 32px rgba(0,0,0,0.4)`,
                }}
              >
                {/* Step number */}
                <div
                  className="absolute top-4 right-5 text-[11px] font-black"
                  style={{
                    color: 'rgba(255,255,255,0.1)',
                    letterSpacing: '0.05em',
                  }}
                >
                  {s.step}
                </div>

                {/* Icon */}
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{
                    background: `rgba(${
                      s.color === '#6366f1'
                        ? '99,102,241'
                        : s.color === '#00e5ff'
                        ? '0,229,255'
                        : s.color === '#a763f1'
                        ? '167,99,241'
                        : '34,197,94'
                    },0.12)`,
                    border: `1px solid ${s.color}30`,
                    color: s.color,
                    boxShadow: `0 0 20px ${s.glow}`,
                  }}
                >
                  {s.icon}
                </div>

                {/* Text */}
                <div>
                  <div className="text-sm font-bold text-white mb-1.5">
                    {s.title}
                  </div>
                  <div
                    className="text-xs leading-relaxed"
                    style={{ color: 'rgba(148,163,184,0.75)' }}
                  >
                    {s.desc}
                  </div>
                </div>
              </SpotlightCard>

              {/* Connector arrow (not on last) */}
              {i < 3 && (
                <div
                  className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 z-10 text-xs"
                  style={{ color: 'rgba(99,102,241,0.4)' }}
                >
                  ›
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
