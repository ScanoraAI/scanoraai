/**
 * InstantFixesSection — "Instant AI Fixes You Can Apply Today"
 * Bold bento grid of interactive FixCards + honest DIY vs Done-For-You fork.
 */
import { Link } from 'react-router-dom';
import { motion, type Variants, useReducedMotion } from 'motion/react';
import { Zap, Rocket, CheckCircle2, ArrowRight } from 'lucide-react';
import { FixCard, type FixCardData } from '@/components/home/HeroComponents';
import { useMobile } from '@/lib/use-mobile';
import { siteClaims } from '@/lib/site-claims';

interface Props {
  onScrollToHero: () => void;
}

export default function InstantFixesSection({ onScrollToHero }: Props) {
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
    visible: { transition: { staggerChildren: prefersReducedMotion ? 0 : isMobile ? 0.04 : 0.06 } },
  };

  const fixes: FixCardData[] = [
    {
      category: 'SEO',
      title: 'Add Meta Description',
      time: '2 min',
      gain: 'High CTR impact',
      difficulty: 'Easy',
      accent: '#22d3ee',
      code: '<meta name="description" content="Your compelling 155-char description that includes your main keyword and a clear value proposition." />',
      instruction: 'Add this inside your <head> tag. Keep it under 160 characters. Include your primary keyword naturally.',
      impact: 'Clarifies your search snippet for higher click-through',
    },
    {
      category: 'Performance',
      title: 'Add Viewport Meta Tag',
      time: '1 min',
      gain: 'Mobile fix',
      difficulty: 'Easy',
      accent: '#34d399',
      code: '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
      instruction: 'Add this inside your <head> tag. This single line enables responsive mobile rendering.',
      impact: 'Fixes zoomed-out layouts on mobile devices',
    },
    {
      category: 'SEO',
      title: 'Add JSON-LD Schema',
      time: '10 min',
      gain: 'Rich results',
      difficulty: 'Medium',
      accent: '#818cf8',
      code: `<script type="application/ld+json">
{"@context":"https://schema.org","@type":"Organization","name":"Your Business","url":"https://yoursite.com","description":"What you do"}
</script>`,
      instruction: 'Add before </body>. Replace values with your real info so search engines understand your entity.',
      impact: 'Eligible for rich snippets and breadcrumbs',
    },
    {
      category: 'Performance',
      title: 'Lazy Load Images',
      time: '5 min',
      gain: 'Faster LCP',
      difficulty: 'Easy',
      accent: '#fbbf24',
      code: '<!-- Add loading="lazy" to all images below the fold -->\n<img src="photo.jpg" alt="Description" loading="lazy" />\n\n<!-- Hero/LCP image: use eager -->\n<img src="hero.jpg" alt="Hero" loading="eager" fetchpriority="high" />',
      instruction: 'Add loading="lazy" to images below the fold and fetchpriority="high" on the hero LCP image.',
      impact: 'Defers off-screen bytes during initial load',
    },
    {
      category: 'SEO',
      title: 'Fix Missing Alt Text',
      time: '15 min',
      gain: 'A11y + SEO',
      difficulty: 'Easy',
      accent: '#60a5fa',
      code: '<!-- Bad: missing alt text -->\n<img src="product.jpg" />\n\n<!-- Good: descriptive alt text -->\n<img src="product.jpg" alt="Blue running shoes side profile" />\n\n<!-- Decorative: empty alt -->\n<img src="divider.png" alt="" role="presentation" />',
      instruction: 'Every content image needs descriptive alt text. Decorative images use alt="".',
      impact: 'Improves screen-reader support & image indexing',
    },
    {
      category: 'Performance',
      title: 'Defer Render-Blocking JS',
      time: '5 min',
      gain: 'Lower TBT',
      difficulty: 'Medium',
      accent: '#f87171',
      code: '<!-- Bad: blocks rendering -->\n<script src="analytics.js"></script>\n\n<!-- Good: defer non-critical scripts -->\n<script src="analytics.js" defer></script>\n\n<!-- Or async for independent scripts -->\n<script src="widget.js" async></script>',
      instruction: 'Add defer to non-critical scripts so the browser paints visible content before executing JavaScript.',
      impact: 'Unblocks first paint and reduces main-thread stall',
    },
    {
      category: 'SEO',
      title: 'Add Canonical URL',
      time: '3 min',
      gain: 'Clean index',
      difficulty: 'Easy',
      accent: '#a78bfa',
      code: "<!-- Add to every page's <head> -->\n<link rel=\"canonical\" href=\"https://yoursite.com/this-page/\" />\n\n<!-- For your homepage -->\n<link rel=\"canonical\" href=\"https://yoursite.com/\" />",
      instruction: 'Point each page to its preferred canonical URL to consolidate duplicate indexing signals.',
      impact: 'Prevents split authority across duplicate URLs',
    },
    {
      category: 'UX',
      title: 'Fix Color Contrast',
      time: '20 min',
      gain: 'WCAG AA',
      difficulty: 'Medium',
      accent: '#fbbf24',
      code: '/* Bad: low contrast (fails WCAG AA) */\n.text { color: #999; background: #fff; }\n/* Ratio: 2.85:1 — FAILS */\n\n/* Good: passes WCAG AA (4.5:1 minimum) */\n.text { color: #595959; background: #fff; }\n/* Ratio: 7.0:1 — PASSES */',
      instruction: 'Aim for 4.5:1 contrast for body copy and 3:1 for large display headings.',
      impact: 'Passes WCAG AA readability guidelines',
    },
  ];

  return (
    <section
      className="bx-section-rule py-20 sm:py-24 relative overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #05070f 0%, #080d1e 100%)' }}
    >
      <div className="bx-grid-bg" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="bx-mega-ghost"
        style={{
          fontSize: 'clamp(7rem, 22vw, 19rem)',
          top: '0.1em',
          right: '-3%',
        }}
      >
        FIXES
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 'some' }}>
          <motion.div variants={fadeUp} className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <span className="bx-eyebrow bx-eyebrow-cyan mb-4">
                <Zap size={12} fill="currentColor" /> Self-Serve Snippets
              </span>
              <h2
                className="bx-display"
                style={{ fontSize: 'clamp(3rem, 7vw, 5.6rem)', color: '#f8fafc' }}
              >
                Instant fixes you can{' '}
                <span className="bx-grad-shimmer">ship today.</span>
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="bx-eyebrow bx-eyebrow-emerald">
                <CheckCircle2 size={12} /> DIY — $0 Free
              </span>
              <span className="bx-eyebrow">
                <Rocket size={12} /> Done For You — $499+
              </span>
            </div>
          </motion.div>

          <motion.div variants={stagger} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5 mb-8">
            {fixes.map((fix) => (
              <motion.div key={fix.title} variants={fadeUp} className="flex">
                <FixCard fix={fix} />
              </motion.div>
            ))}
          </motion.div>

          {/* Fork CTA Bento */}
          <motion.div variants={fadeUp} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div
              className="bx-card bx-card-topline p-7 sm:p-8 flex flex-col justify-between gap-6"
              style={{ '--bx-line-color': '#34d399' } as React.CSSProperties}
              onMouseMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.setProperty('--bx-mx', `${e.clientX - r.left}px`);
                e.currentTarget.style.setProperty('--bx-my', `${e.clientY - r.top}px`);
              }}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="bx-eyebrow bx-eyebrow-emerald">Path 01 · Free</span>
                  <span
                    className="font-bold tabular-nums"
                    style={{
                      fontFamily: '"Sofia Sans Extra Condensed", ui-sans-serif, sans-serif',
                      fontSize: '2.5rem',
                      lineHeight: 1,
                      color: '#34d399',
                    }}
                  >
                    $0
                  </span>
                </div>
                <h3 className="bx-display-tight text-[2.4rem] mb-2" style={{ color: '#f8fafc' }}>
                  Fix It Yourself
                </h3>
                <p className="text-sm leading-relaxed mb-5" style={{ color: '#a5b4cf' }}>
                  Run the free audit, inspect your ranked fix list with copy-paste code, and apply changes yourself — or unlock the full PDF plan for $9.
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {['100% free audit forever', 'Copy-paste code snippets', 'Fixes ranked by impact', 'No account required'].map((b) => (
                    <li key={b} className="flex items-center gap-2 text-sm" style={{ color: '#cbd5e1' }}>
                      <CheckCircle2 size={14} style={{ color: '#34d399', flexShrink: 0 }} />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={onScrollToHero}
                className="bx-btn-ghost w-full sm:w-auto self-start px-7 min-h-[50px]"
                style={{ borderColor: 'rgba(52,211,153,0.45)', color: '#a7f3d0' }}
              >
                <Zap size={15} /> Get My Free Fix List
              </button>
            </div>

            <div
              className="bx-card bx-card-topline p-7 sm:p-8 flex flex-col justify-between gap-6"
              style={{
                '--bx-line-color': '#5b73ff',
                background:
                  'radial-gradient(ellipse 90% 60% at 90% 10%, rgba(91,115,255,0.18), transparent 65%), linear-gradient(155deg, rgba(14,20,42,0.95), rgba(7,10,22,0.98))',
                borderColor: 'rgba(124,140,255,0.36)',
              } as React.CSSProperties}
              onMouseMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.setProperty('--bx-mx', `${e.clientX - r.left}px`);
                e.currentTarget.style.setProperty('--bx-my', `${e.clientY - r.top}px`);
              }}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="bx-eyebrow">Path 02 · Done For You</span>
                  <span
                    className="font-bold tabular-nums"
                    style={{
                      fontFamily: '"Sofia Sans Extra Condensed", ui-sans-serif, sans-serif',
                      fontSize: '2.5rem',
                      lineHeight: 1,
                      color: '#22d3ee',
                    }}
                  >
                    ${siteClaims.pricing.siteOptimization}+
                  </span>
                </div>
                <h3 className="bx-display-tight text-[2.4rem] mb-2" style={{ color: '#f8fafc' }}>
                  Hand It Off
                </h3>
                <p className="text-sm leading-relaxed mb-5" style={{ color: '#c7d2e8' }}>
                  <strong style={{ color: '#f8fafc' }}>${siteClaims.pricing.siteOptimization} Site Optimization</strong> fixes the top issues on your live site. Or choose the <strong style={{ color: '#f8fafc' }}>${siteClaims.pricing.fullRebuild.toLocaleString()} Full Rebuild</strong> for a ground-up overhaul.
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    `$${siteClaims.pricing.siteOptimization} — top 10 issues fixed`,
                    `$${siteClaims.pricing.fullRebuild.toLocaleString()} — full rebuild`,
                    'One-time pricing',
                    `Delivered in ${siteClaims.speed.deliveryWindowOptimization}`,
                  ].map((b) => (
                    <li key={b} className="flex items-center gap-2 text-sm" style={{ color: '#e2e8f0' }}>
                      <CheckCircle2 size={14} style={{ color: '#22d3ee', flexShrink: 0 }} />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                to="/pricing"
                className="bx-btn-primary w-full sm:w-auto self-start px-7 min-h-[50px]"
              >
                <Rocket size={15} /> View Pricing <ArrowRight size={15} />
              </Link>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
