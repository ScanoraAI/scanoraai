/**
 * InstantFixesSection — "Instant AI Fixes You Can Apply Today"
 * Extracted from index.tsx to reduce parse budget.
 * Accepts onScrollToHero prop for the "Get My Free Fix List" CTA.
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
        hidden: { opacity: 0, y: isMobile ? 12 : 28 },
        visible: { opacity: 1, y: 0, transition: { duration: isMobile ? 0.3 : 0.55, ease: 'easeOut' as const } },
      };
  const stagger: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: prefersReducedMotion ? 0 : isMobile ? 0.05 : 0.1 } },
  };

  const fixes: FixCardData[] = [
    {
      category: 'SEO',
      title: 'Add Meta Description',
      time: '2 min',
      gain: '+8 pts',
      difficulty: 'Easy',
      accent: '#00e5ff',
      code: '<meta name="description" content="Your compelling 155-char description that includes your main keyword and a clear value proposition." />',
      instruction: 'Add this inside your <head> tag. Keep it under 160 characters. Include your primary keyword naturally.',
      impact: 'Boosts CTR by 5–15% in search results',
    },
    {
      category: 'Performance',
      title: 'Add Viewport Meta Tag',
      time: '1 min',
      gain: '+12 pts',
      difficulty: 'Easy',
      accent: '#10b981',
      code: '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
      instruction: 'Add this inside your <head> tag. This single line makes your site mobile-friendly and prevents Google demotion.',
      impact: 'Fixes mobile rendering for 60%+ of traffic',
    },
    {
      category: 'SEO',
      title: 'Add JSON-LD Schema',
      time: '10 min',
      gain: '+15 pts',
      difficulty: 'Medium',
      accent: '#a763f1',
      code: `<script type="application/ld+json">
{"@context":"https://schema.org","@type":"Organization","name":"Your Business","url":"https://yoursite.com","description":"What you do"}
</script>`,
      instruction: 'Add before </body>. Replace values with your real info. This enables rich results in Google Search.',
      impact: 'Unlocks rich snippets — star ratings, FAQs, breadcrumbs',
    },
    {
      category: 'Performance',
      title: 'Lazy Load Images',
      time: '5 min',
      gain: '+10 pts',
      difficulty: 'Easy',
      accent: '#f59e0b',
      code: '<!-- Add loading="lazy" to all images below the fold -->\n<img src="photo.jpg" alt="Description" loading="lazy" />\n\n<!-- Hero/LCP image: use eager -->\n<img src="hero.jpg" alt="Hero" loading="eager" fetchpriority="high" />',
      instruction: 'Add loading="lazy" to all images except your hero. This defers off-screen images and dramatically improves LCP.',
      impact: 'Reduces initial page load by 40–60%',
    },
    {
      category: 'SEO',
      title: 'Fix Missing Alt Text',
      time: '15 min',
      gain: '+6 pts',
      difficulty: 'Easy',
      accent: '#6366F1',
      code: '<!-- Bad: missing alt text -->\n<img src="product.jpg" />\n\n<!-- Good: descriptive alt text -->\n<img src="product.jpg" alt="Blue Nike Air Max running shoes" />\n\n<!-- Decorative: empty alt -->\n<img src="divider.png" alt="" role="presentation" />',
      instruction: 'Every content image needs descriptive alt text. Decorative images use alt="". This fixes accessibility and helps Google understand your images.',
      impact: 'Improves accessibility score + image search ranking',
    },
    {
      category: 'Performance',
      title: 'Defer Render-Blocking JS',
      time: '5 min',
      gain: '+14 pts',
      difficulty: 'Medium',
      accent: '#ef4444',
      code: '<!-- Bad: blocks rendering -->\n<script src="analytics.js"></script>\n\n<!-- Good: defer non-critical scripts -->\n<script src="analytics.js" defer></script>\n\n<!-- Or async for independent scripts -->\n<script src="widget.js" async></script>',
      instruction: 'Add defer to all non-critical scripts. This lets the browser render your page before executing JavaScript — huge LCP improvement.',
      impact: 'Reduces TBT by 200–800ms on average',
    },
    {
      category: 'SEO',
      title: 'Add Canonical URL',
      time: '3 min',
      gain: '+5 pts',
      difficulty: 'Easy',
      accent: '#c084fc',
      code: "<!-- Add to every page's <head> -->\n<link rel=\"canonical\" href=\"https://yoursite.com/this-page/\" />\n\n<!-- For your homepage -->\n<link rel=\"canonical\" href=\"https://yoursite.com/\" />",
      instruction: 'Add the canonical tag pointing to the preferred URL of each page. Prevents duplicate content penalties and consolidates ranking signals.',
      impact: 'Prevents duplicate content penalties',
    },
    {
      category: 'UX',
      title: 'Fix Color Contrast',
      time: '20 min',
      gain: '+8 pts',
      difficulty: 'Medium',
      accent: '#fbbf24',
      code: '/* Bad: low contrast (fails WCAG AA) */\n.text { color: #999; background: #fff; }\n/* Ratio: 2.85:1 — FAILS */\n\n/* Good: passes WCAG AA (4.5:1 minimum) */\n.text { color: #595959; background: #fff; }\n/* Ratio: 7.0:1 — PASSES */',
      instruction: 'Use a contrast checker (WebAIM or browser DevTools) to find failing text. Aim for 4.5:1 for body text, 3:1 for large text.',
      impact: 'Fixes WCAG AA compliance + improves readability',
    },
  ];

  return (
    <section className="py-14 relative overflow-hidden" style={{ background: 'linear-gradient(180deg, #060818 0%, #080a1a 100%)' }}>
      <div className="absolute inset-x-0 top-0 neon-divider pointer-events-none" />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[600px] h-[400px] rounded-full"
          style={{ background: 'radial-gradient(ellipse, rgba(0,229,255,0.09) 0%, transparent 70%)', filter: 'blur(80px)' }} />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[350px] rounded-full"
          style={{ background: 'radial-gradient(ellipse, rgba(192,132,252,0.08) 0%, transparent 70%)', filter: 'blur(80px)' }} />
      </div>
      <div className="absolute inset-0 cyber-grid-bg opacity-15 pointer-events-none" />

      <div className="container mx-auto max-w-7xl relative z-10">
        <motion.div variants={stagger} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-80px' }}>
          <motion.div variants={fadeUp} className="text-center mb-10">
            <span className="section-label-glow mb-4"
              style={{ color: '#00e5ff', background: 'rgba(0,229,255,0.08)', border: '1px solid rgba(0,229,255,0.3)', boxShadow: '0 0 20px rgba(0,229,255,0.12)' }}>
              <Zap size={9} fill="currentColor" /> Self-Serve Fixes
            </span>
            <h2 className="font-black tracking-tight leading-tight mb-4"
              style={{ fontSize: 'clamp(2rem, 4.5vw, 3.2rem)', letterSpacing: '-0.048em' }}>
              <span style={{ color: '#f1f5f9' }}>Instant AI Fixes </span>
              <span style={{
                background: 'linear-gradient(135deg, #00e5ff 0%, #6366F1 40%, #c084fc 70%, #ff00ff 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                filter: 'drop-shadow(0 0 28px rgba(0,229,255,0.5))',
              }}>You Can Apply Today</span>
            </h2>
            <p className="text-base leading-relaxed mx-auto mb-6" style={{ color: 'rgba(148,163,184,0.65)', maxWidth: '54ch' }}>
              Many critical issues can be fixed in minutes using our AI guidance — no rebuild needed.
            </p>
            <div className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl"
              style={{ background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.08)', backdropFilter: 'blur(20px)', boxShadow: '0 0 40px rgba(0,0,0,0.4)' }}>
              <span className="flex items-center gap-1.5 text-xs font-black px-4 py-2 rounded-xl"
                style={{ background: 'rgba(16,185,129,0.14)', color: '#10b981', border: '1px solid rgba(16,185,129,0.35)', boxShadow: '0 0 16px rgba(16,185,129,0.2)' }}>
                <CheckCircle2 size={12} /> Fix It Yourself — Free
              </span>
              <span className="text-xs font-bold" style={{ color: 'rgba(148,163,184,0.3)' }}>or</span>
              <span className="flex items-center gap-1.5 text-xs font-black px-4 py-2 rounded-xl"
                style={{ background: 'rgba(99,102,241,0.14)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.35)', boxShadow: '0 0 16px rgba(99,102,241,0.2)' }}>
                <Rocket size={12} /> Full AI Rebuild — Guaranteed
              </span>
            </div>
          </motion.div>

          <motion.div variants={stagger} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 mb-6">
            {fixes.map((fix, i) =>
              <motion.div key={fix.title} variants={fadeUp} custom={i}>
                <FixCard fix={fix} />
              </motion.div>
            )}
          </motion.div>

          {/* Fork CTA */}
          <motion.div variants={fadeUp} className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl mx-auto">
            <div className="rounded-2xl p-7 border relative overflow-hidden"
              style={{ background: 'linear-gradient(145deg, rgba(16,185,129,0.06) 0%, rgba(4,5,16,0.98) 100%)', borderColor: 'rgba(16,185,129,0.25)', boxShadow: '0 0 60px rgba(16,185,129,0.06)' }}>
              <div className="absolute top-0 left-0 right-0 h-px"
                style={{ background: 'linear-gradient(90deg, transparent, rgba(16,185,129,0.7), transparent)' }} />
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4"
                style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.3)', boxShadow: '0 0 20px rgba(16,185,129,0.2)' }}>
                <CheckCircle2 size={18} style={{ color: '#10b981' }} />
              </div>
              <h3 className="text-lg font-black mb-2 leading-tight" style={{ color: '#f1f5f9', letterSpacing: '-0.02em' }}>Fix It Yourself</h3>
              <p className="text-sm leading-relaxed mb-5" style={{ color: 'rgba(148,163,184,0.7)' }}>
                Run the free audit, get your ranked fix list with copy-paste code, and apply fixes yourself. Most critical issues take under 30 minutes total.
              </p>
              <ul className="flex flex-col gap-2 mb-6">
                {['100% free — forever', 'Copy-paste code for every fix', 'Ranked by revenue impact', 'No developer needed'].map((b) =>
                  <li key={b} className="flex items-center gap-2 text-xs font-medium" style={{ color: 'rgba(148,163,184,0.8)' }}>
                    <CheckCircle2 size={10} style={{ color: '#10b981', filter: 'drop-shadow(0 0 4px rgba(16,185,129,0.6))' }} />
                    {b}
                  </li>
                )}
              </ul>
              <button
                onClick={onScrollToHero}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white"
                style={{ background: 'linear-gradient(135deg, #059669, #10b981)', boxShadow: '0 0 24px rgba(16,185,129,0.35)' }}>
                <Zap size={13} fill="white" /> Get My Free Fix List
              </button>
            </div>
            <div className="rounded-2xl p-7 border relative overflow-hidden"
              style={{ background: 'linear-gradient(145deg, rgba(99,102,241,0.08) 0%, rgba(4,5,16,0.98) 100%)', borderColor: 'rgba(99,102,241,0.3)', boxShadow: '0 0 60px rgba(99,102,241,0.08)' }}>
              <div className="absolute top-0 left-0 right-0 h-px"
                style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.8), rgba(167,99,241,0.8), transparent)', boxShadow: '0 0 12px rgba(99,102,241,0.3)' }} />
              <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(circle, rgba(167,99,241,0.15) 0%, transparent 70%)' }} />
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4"
                style={{ background: 'rgba(99,102,241,0.14)', border: '1px solid rgba(99,102,241,0.35)', boxShadow: '0 0 24px rgba(99,102,241,0.25)' }}>
                <Rocket size={18} style={{ color: '#818cf8' }} />
              </div>
              <h3 className="text-lg font-black mb-2 leading-tight" style={{ color: '#f1f5f9', letterSpacing: '-0.02em' }}>Done For You — Two Tiers</h3>
              <p className="text-sm leading-relaxed mb-5" style={{ color: 'rgba(148,163,184,0.7)' }}>
                <strong style={{ color: '#e2e8f0' }}>${siteClaims.pricing.siteOptimization} Site Optimization</strong> — we fix the top issues on your existing site (no rebuild). Or <strong style={{ color: '#e2e8f0' }}>${siteClaims.pricing.fullRebuild.toLocaleString()} Full Rebuild</strong> — we rebuild it from scratch, every issue resolved.
              </p>
              <ul className="flex flex-col gap-2 mb-6">
                {[`$${siteClaims.pricing.siteOptimization} — top issues fixed on your existing site`, `$${siteClaims.pricing.fullRebuild.toLocaleString()} — complete rebuild from scratch`, 'One-time pricing — no subscription', `Delivered in ${siteClaims.speed.deliveryWindowOptimization} to ${siteClaims.speed.deliveryWindowRebuild.replace('typically ', '').replace(' depending on site complexity', '')}`].map((b) =>
                  <li key={b} className="flex items-center gap-2 text-xs font-medium" style={{ color: 'rgba(148,163,184,0.8)' }}>
                    <CheckCircle2 size={10} style={{ color: '#818cf8', filter: 'drop-shadow(0 0 4px rgba(99,102,241,0.6))' }} />
                    {b}
                  </li>
                )}
              </ul>
              <Link to="/pricing"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white cursor-pointer"
                style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', boxShadow: '0 0 24px rgba(99,102,241,0.4)' }}>
                <Rocket size={13} /> View Pricing <ArrowRight size={13} />
              </Link>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
