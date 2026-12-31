import { useState } from 'react';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import { ChevronDown, Zap, MessageCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { type RefObject } from 'react';
import { engineConfig } from '@/lib/engine-config';

export const FAQS = [
  {
    q: 'Is this a real audit or just an estimate?',
    a: "ScanoraAI requests and analyzes the public website you enter. It combines measured website signals with data from independent providers, and labels estimated or unavailable data rather than presenting every category as fully measured. Lighthouse and Chrome real-user field data are included only when available. See our methodology for what each source checks and the limits of automated audits.",
    accent: '#818cf8',
    tag: 'Authenticity',
  },
  {
    q: 'What data sources does Scanora use?',
    a: "The engine is designed around 18 counted signals: 10 third-party sources, 5 in-house parsers, and 3 in-process probes. Sources include Google PageSpeed Insights and Lighthouse, axe-core, Mozilla Observatory, SSL Labs, Google Safe Browsing, W3C Validator, Website Carbon, DNS lookups, technology detection, and Wayback Machine. The in-house checks inspect content, structured data, robots.txt and sitemaps, images, links, rendering and TLS. Additional probes report under those signals. Results depend on each source's availability; see our methodology for details and independent verification links.",
    accent: '#22d3ee',
    tag: `${engineConfig.signalCount} sources`,
  },
  {
    q: 'How many pages of my site do you actually crawl?',
    a: "Two modes, your choice. Single-page audit (default) deeply analyses one URL — the one you paste — plus probes robots.txt and sitemap.xml. Site audit (toggle below the URL field) deeply analyses up to 10 pages: your homepage plus up to 9 inner pages discovered from your most-linked internal anchors, with a sitemap.xml fallback when the homepage is link-sparse (SPAs, hero-only landing pages). Hard cap: 10 pages, server-enforced. Pages are crawled sequentially with a 3-second politeness delay between requests so we don't hammer your server. The robots/sitemap source additionally HEAD-samples up to 10 evenly-spaced URLs from your sitemap to spot broken links — a sample, not an exhaustive check. We do not crawl every URL on a 5,000-page site. For exhaustive full-site crawling, use Screaming Frog or Sitebulb — they do that job properly. Every result page shows the live \u201CAudited N pages\u201D count from your specific run so you always know exactly what we touched.",
    accent: '#34d399',
    tag: 'Scope',
  },
  {
    q: 'What will I actually learn from the audit?',
    a: "You'll see available SEO, performance, accessibility and other technical findings, with prioritized issues and plain-language explanations. Where possible, the report provides suggested code fixes and links to supporting evidence. The impact ranking is guidance, not a prediction of revenue or search position.",
    accent: '#a5b4fc',
    tag: 'What you get',
  },
  {
    q: 'How long does the audit take?',
    a: "Timing depends on site complexity, which audit mode you pick and external provider availability. Simple single-page audits typically take around 30 seconds; larger or JavaScript-heavy pages can take several minutes. Multi-page audits run sequentially and take longer. Live progress is shown while the audit runs, and some results may be unavailable.",
    accent: '#818cf8',
    tag: 'Speed',
  },
  {
    q: 'What happens after I get my results?',
    a: "You'll receive a report overview with prioritized findings and the available metrics. You can work through the guidance yourself. Optional paid upgrades include the Full Fix Plan and PDF, Weekly Shield, Site Optimization, and Full Rebuild. See the pricing page for details.",
    accent: '#a5b4fc',
    tag: 'Next steps',
  },
  {
    q: 'Is the audit really free? Any hidden costs?',
    a: "The basic audit overview and top findings are free, with no account or credit card required. The Full Fix Plan and PDF are optional paid upgrades, as are weekly checks and managed optimization or rebuild services. See the pricing page before purchasing.",
    accent: '#34d399',
    tag: 'Pricing',
  },
  {
    q: 'Will fixing these issues actually improve my traffic?',
    a: "Addressing performance, usability and technical SEO issues can improve the experience of visitors and help search engines access a website. Traffic and rankings depend on many other factors, including content relevance and competition. An audit score is a diagnostic measure, not a guarantee of ranking or traffic improvements.",
    accent: '#fbbf24',
    tag: 'ROI',
  },
  {
    q: 'Do I need any coding knowledge?',
    a: "You can read a report without coding knowledge. The findings explain what was detected and offer suggested fixes where available. Structural or code changes may require a developer; optional managed services are available.",
    accent: '#818cf8',
    tag: 'No-code',
  },
  {
    q: 'Can I trust the results?',
    a: "The report distinguishes provider measurements from structural checks and labels unavailable or estimated signals. When supporting data is available, source links and raw results can help you verify findings. Suggested fixes should still be reviewed and tested before changing your website.",
    accent: '#22d3ee',
    tag: 'Accuracy',
  },
] as const;

interface FaqSectionProps {
  faqRef: RefObject<HTMLDivElement | null>;
  fadeUp: Variants;
  stagger: Variants;
}

export default function FaqSection({ faqRef, fadeUp, stagger }: FaqSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  function toggle(i: number) {
    setOpenIndex((prev) => (prev === i ? null : i));
  }

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="bx-section-rule py-20 sm:py-24 px-4 sm:px-6 relative overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #05070f 0%, #070b18 100%)',
        contentVisibility: 'auto',
        containIntrinsicSize: 'auto 1200px',
      }}
    >
      <div
        aria-hidden="true"
        className="bx-mega-ghost"
        style={{
          fontSize: 'clamp(7rem, 22vw, 18rem)',
          top: '0.1em',
          left: '-2%',
        }}
      >
        FAQ
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        <motion.div
          ref={faqRef}
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 'some' }}
          className="grid grid-cols-1 lg:grid-cols-[0.82fr_1.18fr] gap-10 lg:gap-14 items-start"
        >
          {/* Left Sticky Editorial Column */}
          <motion.div variants={fadeUp} className="lg:sticky lg:top-28">
            <span className="bx-eyebrow mb-4">
              <MessageCircle size={12} /> Common Questions
            </span>
            <h2
              id="faq-heading"
              className="bx-display mb-4"
              style={{ fontSize: 'clamp(3rem, 6.2vw, 5.2rem)', color: '#f8fafc' }}
            >
              Everything you{' '}
              <span className="bx-grad-electric">need to know.</span>
            </h2>
            <p className="text-sm sm:text-base leading-relaxed mb-7 max-w-md" style={{ color: '#a5b4cf' }}>
              Straight answers about methodology, pricing, timing, and what ScanoraAI can — and cannot — claim.
            </p>

            <div className="bx-card p-5 space-y-3.5 max-w-md">
              {[
                { icon: ShieldCheck, stat: '83/100', label: 'Published self-audit (30 Dec 2026)', color: '#fbbf24' },
                { icon: Zap, stat: '30s–5m', label: 'Single-page audit runtime', color: '#22d3ee' },
                { icon: MessageCircle, stat: '$0', label: 'To run your first audit', color: '#34d399' },
              ].map(({ icon: Icon, stat, label, color }) => (
                <div key={stat} className="flex items-center gap-3">
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: `${color}18`, border: `1px solid ${color}40`, color }}
                  >
                    <Icon size={16} />
                  </span>
                  <div className="flex items-baseline gap-2 min-w-0">
                    <span className="font-bold tabular-nums text-sm" style={{ color }}>
                      {stat}
                    </span>
                    <span className="text-xs truncate" style={{ color: '#cbd5e1' }}>
                      {label}
                    </span>
                  </div>
                </div>
              ))}
              <div className="pt-3 border-t flex items-center justify-between gap-2" style={{ borderColor: 'rgba(124,140,255,0.16)' }}>
                <span className="text-xs" style={{ color: '#94a3b8' }}>Still have a question?</span>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-1 text-xs font-bold transition-colors hover:text-cyan-300"
                  style={{ color: '#a5b4fc' }}
                >
                  Contact <ArrowRight size={12} />
                </Link>
              </div>
            </div>
          </motion.div>

          {/* Right Accordion Column */}
          <motion.div variants={fadeUp} className="flex flex-col gap-3">
            {FAQS.map((faq, i) => {
              const isOpen = openIndex === i;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl overflow-hidden transition-colors"
                  style={{
                    border: `1px solid ${isOpen ? `${faq.accent}70` : 'rgba(124,140,255,0.18)'}`,
                    background: isOpen
                      ? `linear-gradient(155deg, ${faq.accent}14 0%, rgba(8,12,26,0.98) 100%)`
                      : 'rgba(10,15,30,0.82)',
                    boxShadow: isOpen ? `0 16px 50px rgba(0,0,0,0.42), 0 0 32px ${faq.accent}18` : 'none',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => toggle(i)}
                    className="w-full flex items-center gap-3.5 px-5 py-4 min-h-[60px] text-left cursor-pointer"
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? `faq-answer-${i}` : undefined}
                  >
                    <span
                      className="flex-shrink-0 font-bold tabular-nums w-9 text-center"
                      style={{
                        fontFamily: '"Sofia Sans Extra Condensed", ui-sans-serif, sans-serif',
                        fontSize: '1.65rem',
                        lineHeight: 1,
                        color: isOpen ? faq.accent : '#64748b',
                      }}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>

                    <span
                      className="flex-1 text-sm sm:text-[15px] font-bold leading-snug"
                      style={{ color: isOpen ? '#f8fafc' : '#dbeafe' }}
                    >
                      {faq.q}
                    </span>

                    {!isOpen && (
                      <span
                        className="hidden sm:inline-flex flex-shrink-0 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full"
                        style={{
                          background: `${faq.accent}14`,
                          color: faq.accent,
                          border: `1px solid ${faq.accent}35`,
                        }}
                      >
                        {faq.tag}
                      </span>
                    )}

                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.24 }}
                      className="flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center"
                      style={{
                        background: isOpen ? `${faq.accent}24` : 'rgba(255,255,255,0.06)',
                        color: isOpen ? faq.accent : '#cbd5e1',
                        border: `1px solid ${isOpen ? `${faq.accent}50` : 'rgba(255,255,255,0.12)'}`,
                      }}
                    >
                      <ChevronDown size={16} />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`faq-answer-${i}`}
                        key="answer"
                        role="region"
                        aria-label={faq.q}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: 'easeInOut' as const }}
                        style={{ overflow: 'hidden' }}
                      >
                        <div className="px-5 pb-5 pl-[4.25rem]">
                          <div
                            className="h-px mb-3.5"
                            style={{ background: `linear-gradient(90deg, ${faq.accent}66, transparent)` }}
                          />
                          <p className="text-sm leading-relaxed" style={{ color: '#c7d2e8' }}>
                            {faq.a}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <noscript>
                    <div className="px-5 pb-5 pl-[4.25rem]">
                      <p className="text-sm leading-relaxed" style={{ color: '#c7d2e8' }}>
                        {faq.a}
                      </p>
                    </div>
                  </noscript>
                </div>
              );
            })}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
