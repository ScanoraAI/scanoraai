/**
 * DemoSection — interactive before/after AI fix showcase.
 * 4 real-world fix categories with animated score rings, code diff view,
 * expandable fix cards, and a bottom CTA.
 * All examples are representative of what Scanora actually detects and fixes.
 */
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Zap, Search, Smartphone, Shield,
  ArrowRight, CheckCircle2, Code2, TrendingUp,
  ChevronRight, Eye, Minus, Plus,
} from 'lucide-react';
import { scrollToId } from '@/lib/scroll-utils';

// ── Types ────────────────────────────────────────────────────────────────────
interface Fix {
  issue: string;
  impact: 'critical' | 'high' | 'medium';
  fix: string;
  before?: string;
  after?: string;
}

interface DemoTab {
  id: string;
  Icon: React.ElementType;
  label: string;
  color: string;
  glow: string;
  bg: string;
  border: string;
  siteName: string;
  siteType: string;
  scoreBefore: number;
  scoreAfter: number;
  scoreLabel: string;
  headline: string;
  issueCount: number;
  fixes: Fix[];
}

// ── Demo data ────────────────────────────────────────────────────────────────
const TABS: DemoTab[] = [
  {
    id: 'seo',
    Icon: Search,
    label: 'SEO',
    color: '#6366F1',
    glow: 'rgba(99,102,241,0.4)',
    bg: 'rgba(99,102,241,0.07)',
    border: 'rgba(99,102,241,0.22)',
    siteName: 'example-shop.com',
    siteType: 'E-commerce',
    scoreBefore: 34,
    scoreAfter: 91,
    scoreLabel: 'SEO Score',
    headline: '8 critical SEO issues found — all fixable in under an hour',
    issueCount: 8,
    fixes: [
      {
        issue: 'Missing meta descriptions on 14 pages',
        impact: 'critical',
        fix: 'Add unique 155-char descriptions to every page',
        before: '<!-- No meta description -->',
        after: '<meta name="description" content="Shop handmade leather bags — free UK delivery on orders over £40. Browse 200+ styles." />',
      },
      {
        issue: 'No structured data (schema.org)',
        impact: 'critical',
        fix: 'Add Product + BreadcrumbList JSON-LD to product pages',
        before: '<!-- No JSON-LD present -->',
        after: '{"@type":"Product","name":"Leather Tote","offers":{"@type":"Offer","price":"89.00","priceCurrency":"GBP"}}',
      },
      {
        issue: 'H1 tag missing on homepage',
        impact: 'high',
        fix: 'Add a single descriptive H1 above the fold',
        before: '<h2>Welcome to our store</h2>',
        after: '<h1>Handmade Leather Bags — Free UK Delivery</h1>',
      },
      {
        issue: 'Duplicate title tags across 6 pages',
        impact: 'high',
        fix: 'Make every <title> unique and under 60 characters',
        before: '<title>My Store</title>  <!-- same on 6 pages -->',
        after: '<title>Leather Tote Bag | Handmade — My Store</title>',
      },
    ],
  },
  {
    id: 'performance',
    Icon: Zap,
    label: 'Performance',
    color: '#00e5ff',
    glow: 'rgba(0,229,255,0.4)',
    bg: 'rgba(0,229,255,0.06)',
    border: 'rgba(0,229,255,0.2)',
    siteName: 'local-restaurant.co',
    siteType: 'Restaurant',
    scoreBefore: 22,
    scoreAfter: 87,
    scoreLabel: 'Performance Score',
    headline: 'Page loads in 8.4s — AI found 6 speed fixes',
    issueCount: 6,
    fixes: [
      {
        issue: 'Images not compressed or converted to WebP',
        impact: 'critical',
        fix: 'Convert all JPEGs to WebP, add width/height attributes',
        before: '<img src="hero.jpg">  <!-- 2.4 MB, no dimensions -->',
        after: '<img src="hero.webp" width="1200" height="630" alt="Restaurant interior" loading="lazy" />',
      },
      {
        issue: 'Render-blocking JavaScript (3 scripts)',
        impact: 'critical',
        fix: 'Add defer or async to non-critical scripts',
        before: '<script src="analytics.js"></script>',
        after: '<script src="analytics.js" defer></script>',
      },
      {
        issue: 'LCP element (hero image) not preloaded',
        impact: 'high',
        fix: 'Add <link rel="preload"> for the largest above-fold image',
        before: '<!-- No preload hint -->',
        after: '<link rel="preload" as="image" href="hero.webp" fetchpriority="high" />',
      },
      {
        issue: 'No browser caching headers set',
        impact: 'high',
        fix: 'Add Cache-Control headers for static assets',
        before: 'Cache-Control: no-cache',
        after: 'Cache-Control: public, max-age=31536000, immutable',
      },
    ],
  },
  {
    id: 'mobile',
    Icon: Smartphone,
    label: 'Mobile',
    color: '#a763f1',
    glow: 'rgba(167,99,241,0.4)',
    bg: 'rgba(167,99,241,0.07)',
    border: 'rgba(167,99,241,0.22)',
    siteName: 'freelance-portfolio.io',
    siteType: 'Portfolio',
    scoreBefore: 41,
    scoreAfter: 94,
    scoreLabel: 'Mobile Score',
    headline: 'Tap targets too small, text unreadable — 5 mobile fixes',
    issueCount: 5,
    fixes: [
      {
        issue: 'Tap targets smaller than 48×48px',
        impact: 'critical',
        fix: 'Increase button/link padding to meet minimum touch target size',
        before: '.btn { padding: 4px 8px; }  /* 28px tall */\n',
        after: '.btn { min-height: 48px; min-width: 48px; padding: 12px 20px; }',
      },
      {
        issue: 'Viewport meta tag missing',
        impact: 'critical',
        fix: 'Add the standard viewport meta tag to <head>',
        before: '<!-- No viewport meta -->',
        after: '<meta name="viewport" content="width=device-width, initial-scale=1" />',
      },
      {
        issue: 'Text too small to read without zooming',
        impact: 'high',
        fix: 'Set base font-size to at least 16px on mobile',
        before: 'body { font-size: 12px; }',
        after: 'body { font-size: 16px; }\n@media (max-width: 640px) { p { font-size: 1rem; } }',
      },
      {
        issue: 'Horizontal scroll on mobile (overflow)',
        impact: 'medium',
        fix: 'Add overflow-x: hidden to body and audit fixed-width elements',
        before: '.hero { width: 1200px; }  /* breaks mobile layout */\n',
        after: '.hero { width: 100%; max-width: 1200px; overflow-x: hidden; }',
      },
    ],
  },
  {
    id: 'accessibility',
    Icon: Shield,
    label: 'Accessibility',
    color: '#22c55e',
    glow: 'rgba(34,197,94,0.4)',
    bg: 'rgba(34,197,94,0.06)',
    border: 'rgba(34,197,94,0.2)',
    siteName: 'saas-dashboard.app',
    siteType: 'SaaS',
    scoreBefore: 48,
    scoreAfter: 96,
    scoreLabel: 'Accessibility Score',
    headline: '11 WCAG violations — all auto-detected with fix code',
    issueCount: 11,
    fixes: [
      {
        issue: 'Images missing alt text (9 images)',
        impact: 'critical',
        fix: 'Add descriptive alt attributes to all meaningful images',
        before: '<img src="chart.png">',
        after: '<img src="chart.png" alt="Monthly revenue chart showing 40% growth in Q3" />',
      },
      {
        issue: 'Form inputs have no associated labels',
        impact: 'critical',
        fix: 'Link every input to a <label> using htmlFor / id pairing',
        before: '<input type="email" placeholder="Email" />',
        after: '<label htmlFor="email">Email address</label>\n<input id="email" type="email" />',
      },
      {
        issue: 'Colour contrast ratio below 4.5:1',
        impact: 'high',
        fix: 'Increase text colour contrast to meet WCAG AA standard',
        before: 'color: #9ca3af;  /* 2.8:1 on white — fails WCAG AA */\n',
        after: 'color: #4b5563;  /* 7.0:1 on white — passes WCAG AA */\n',
      },
      {
        issue: 'No skip-to-content link',
        impact: 'medium',
        fix: 'Add a visually-hidden skip link as the first focusable element',
        before: '<!-- No skip link -->',
        after: '<a href="#main" class="sr-only focus:not-sr-only">Skip to main content</a>',
      },
    ],
  },
];

// ── Score ring ───────────────────────────────────────────────────────────────
function ScoreRing({
  score, color, glow, label, size = 84, animate: shouldAnimate = true,
}: {
  score: number; color: string; glow: string; label: string; size?: number; animate?: boolean;
}) {
  const r = (size - 10) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={8} />
          {shouldAnimate ? (
            <motion.circle
              cx={size / 2} cy={size / 2} r={r}
              fill="none" stroke={color} strokeWidth={8}
              strokeLinecap="round"
              strokeDasharray={circ}
              // SSR-correct: ship the final offset so crawlers and no-JS
              // visitors see the real score on first paint. Framer-motion's
              // `initial` overrides to empty client-side for the entrance
              // animation once the ring scrolls into view.
              strokeDashoffset={circ - dash}
              initial={{ strokeDashoffset: circ }}
              whileInView={{ strokeDashoffset: circ - dash }}
              viewport={{ once: true }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              style={{ filter: `drop-shadow(0 0 6px ${glow})` }}
            />
          ) : (
            <circle
              cx={size / 2} cy={size / 2} r={r}
              fill="none" stroke={color} strokeWidth={8}
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ - dash}
              style={{ filter: `drop-shadow(0 0 6px ${glow})` }}
            />
          )}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-black text-white" style={{ fontSize: size * 0.22 }}>{score}</span>
        </div>
      </div>
      <span className="text-[10px] font-semibold uppercase tracking-wider text-center" style={{ color: 'rgba(148,163,184,0.55)' }}>
        {label}
      </span>
    </div>
  );
}

// ── Impact badge ─────────────────────────────────────────────────────────────
const IMPACT: Record<string, { bg: string; border: string; color: string; label: string }> = {
  critical: { bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.3)', color: '#f87171', label: 'Critical' },
  high:     { bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.3)', color: '#fbbf24', label: 'High' },
  medium:   { bg: 'rgba(99,102,241,0.1)', border: 'rgba(99,102,241,0.3)', color: '#818cf8', label: 'Medium' },
};

// ── Code diff view ────────────────────────────────────────────────────────────
function CodeDiff({ before, after, color }: { before: string; after: string; color: string }) {
  return (
    <div className="rounded-xl overflow-hidden text-[11px] font-mono leading-relaxed"
      style={{ background: 'rgba(0,0,0,0.55)', border: '1px solid rgba(255,255,255,0.07)' }}>
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b"
        style={{ borderColor: 'rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)' }}>
        <Code2 size={11} style={{ color }} />
        <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'rgba(148,163,184,0.45)' }}>
          Before → After
        </span>
      </div>
      {/* Before lines */}
      {before.split('\n').filter(Boolean).map((line, i) => (
        <div key={`b${i}`} className="flex items-start gap-2 px-3 py-0.5"
          style={{ background: 'rgba(239,68,68,0.06)' }}>
          <Minus size={10} className="mt-0.5 flex-shrink-0" style={{ color: '#f87171' }} />
          <code style={{ color: '#fca5a5', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{line}</code>
        </div>
      ))}
      {/* After lines */}
      {after.split('\n').filter(Boolean).map((line, i) => (
        <div key={`a${i}`} className="flex items-start gap-2 px-3 py-0.5"
          style={{ background: 'rgba(34,197,94,0.06)' }}>
          <Plus size={10} className="mt-0.5 flex-shrink-0" style={{ color: '#4ade80' }} />
          <code style={{ color: '#86efac', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{line}</code>
        </div>
      ))}
    </div>
  );
}

// ── Main component ───────────────────────────────────────────────────────────
export default function DemoSection() {
  const [activeTab, setActiveTab] = useState(0);
  const [expandedFix, setExpandedFix] = useState<number | null>(0);
  const tab = (TABS[activeTab] ?? TABS[0]) as DemoTab;

  // Auto-rotate tabs every 8s when not interacted with
  const interactedRef = useRef(false);
  useEffect(() => {
    if (interactedRef.current) return;
    const id = setInterval(() => {
      if (!interactedRef.current) {
        setActiveTab(prev => (prev + 1) % TABS.length);
        setExpandedFix(0);
      }
    }, 8000);
    return () => clearInterval(id);
  }, []);

  function handleTabClick(i: number) {
    interactedRef.current = true;
    setActiveTab(i);
    setExpandedFix(0);
  }

  return (
    <section
      id="demo"
      aria-labelledby="demo-heading"
      className="relative py-14 overflow-hidden"
      style={{ background: 'rgba(2,3,12,0.99)', contentVisibility: 'auto', containIntrinsicSize: 'auto 1000px' }}
    >
      {/* Background grid */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true"
        style={{
          backgroundImage: 'linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }} />

      {/* Ambient glow — follows active tab color */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[500px] rounded-full pointer-events-none" aria-hidden="true"
        style={{
          background: `radial-gradient(ellipse, ${tab.glow.replace('0.4', '0.05')} 0%, transparent 70%)`,
          filter: 'blur(80px)',
          transition: 'background 0.6s ease',
        }} />

      <div className="container mx-auto max-w-6xl px-4 relative z-10">

        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8"
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-5"
            style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)', color: '#818cf8' }}>
            <Eye size={11} />
            Live Demo — Real Fix Examples
          </span>
          <h2 id="demo-heading" className="font-black tracking-tight mb-4"
            style={{ fontSize: 'clamp(1.9rem, 4vw, 2.8rem)', letterSpacing: '-0.05em', color: '#f1f5f9' }}>
            See exactly what{' '}
            <span style={{
              background: 'linear-gradient(135deg, #00e5ff 0%, #6366F1 50%, #a763f1 100%)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
            }}>
              Scanora finds and fixes.
            </span>
          </h2>
          <p className="text-base leading-relaxed mx-auto" style={{ color: 'rgba(148,163,184,0.65)', maxWidth: '52ch' }}>
            Real issue types Scanora detects — with the exact before/after code you'd get in your report.
            Pick a category to explore.
          </p>
        </motion.div>

        {/* Tab bar */}
        <div className="flex items-center justify-center gap-2 flex-wrap mb-8" role="tablist" aria-label="Demo categories">
          {TABS.map((t, i) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={activeTab === i}
              aria-controls={activeTab === i ? `demo-panel-${t.id}` : undefined}
              onClick={() => handleTabClick(i)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-200"
              style={{
                background: activeTab === i ? t.bg : 'rgba(255,255,255,0.03)',
                border: `1px solid ${activeTab === i ? t.border : 'rgba(255,255,255,0.07)'}`,
                color: activeTab === i ? t.color : 'rgba(148,163,184,0.55)',
                boxShadow: activeTab === i ? `0 0 20px ${t.glow.replace('0.4', '0.12')}` : 'none',
              }}
            >
              <t.Icon size={14} />
              {t.label}
              {activeTab === i && (
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded-full"
                  style={{ background: `${t.color}20`, color: t.color }}>
                  {t.issueCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Main demo card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={tab.id}
            id={`demo-panel-${tab.id}`}
            role="tabpanel"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="rounded-2xl overflow-hidden"
            style={{ border: `1px solid ${tab.border}`, background: tab.bg }}
          >
            {/* Top accent line */}
            <div className="h-[2px]"
              style={{ background: `linear-gradient(90deg, transparent, ${tab.color}, transparent)` }} />

            <div className="p-6 md:p-8">

              {/* Site info + score comparison */}
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6 mb-8">

                {/* Left: site info + headline */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-3 flex-wrap">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full"
                      style={{ background: `${tab.color}18`, border: `1px solid ${tab.color}30`, color: tab.color }}>
                      {tab.siteType}
                    </span>
                    <span className="text-xs font-mono" style={{ color: 'rgba(148,163,184,0.45)' }}>{tab.siteName}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                      style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', color: '#f87171' }}>
                      {tab.issueCount} issues found
                    </span>
                  </div>
                  <h3 className="text-lg md:text-xl font-black leading-tight mb-2"
                    style={{ color: '#f1f5f9', letterSpacing: '-0.03em' }}>
                    {tab.headline}
                  </h3>
                  <p className="text-sm" style={{ color: 'rgba(148,163,184,0.6)' }}>
                    Detected in a single scan (30s–5 min depending on site size). Each fix includes copy-paste before/after code.
                  </p>
                </div>

                {/* Right: before/after score rings */}
                <div className="flex items-center gap-4 flex-shrink-0 flex-wrap">
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest mb-1"
                      style={{ color: 'rgba(239,68,68,0.7)' }}>Before</span>
                    <ScoreRing score={tab.scoreBefore} color="#ef4444" glow="rgba(239,68,68,0.4)" label={tab.scoreLabel} />
                  </div>

                  <div className="flex flex-col items-center gap-1">
                    <motion.div
                      animate={{ x: [0, 4, 0] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      <ArrowRight size={18} style={{ color: tab.color }} />
                    </motion.div>
                    <span className="text-[9px] font-bold uppercase tracking-widest"
                      style={{ color: 'rgba(148,163,184,0.35)' }}>AI Fix</span>
                  </div>

                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-widest mb-1"
                      style={{ color: 'rgba(34,197,94,0.8)' }}>After</span>
                    <ScoreRing score={tab.scoreAfter} color={tab.color} glow={tab.glow} label={tab.scoreLabel} />
                  </div>

                  {/* Delta badge */}
                  <div className="flex flex-col items-center gap-1">
                    <div className="px-3 py-2 rounded-xl text-center"
                      style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.25)' }}>
                      <div className="text-xl font-black" style={{ color: '#4ade80' }}>
                        +{tab.scoreAfter - tab.scoreBefore}
                      </div>
                      <div className="text-[9px] font-bold uppercase tracking-wider"
                        style={{ color: 'rgba(74,222,128,0.55)' }}>pts</div>
                    </div>
                    <TrendingUp size={11} style={{ color: '#4ade80' }} />
                  </div>
                </div>
              </div>

              {/* Fix list */}
              <div className="flex flex-col gap-2.5">
                <h4 className="text-xs font-bold uppercase tracking-widest mb-1"
                  style={{ color: 'rgba(148,163,184,0.4)' }}>
                  Issues found &amp; fixes provided
                </h4>

                {tab.fixes.map((fix, i) => {
                  const imp = (IMPACT[fix.impact] ?? IMPACT.medium) as { bg: string; border: string; color: string; label: string };
                  const isOpen = expandedFix === i;

                  return (
                    <motion.div
                      key={`${tab.id}-${i}`}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.22, delay: i * 0.05 }}
                      className="rounded-xl overflow-hidden"
                      style={{
                        border: `1px solid ${isOpen ? tab.border : 'rgba(255,255,255,0.06)'}`,
                        background: isOpen ? `${tab.color}0a` : 'rgba(255,255,255,0.02)',
                        transition: 'border-color 0.2s, background 0.2s',
                      }}
                    >
                      {/* Row header */}
                      <button
                        className="w-full flex items-center gap-3 px-4 py-3.5 text-left"
                        onClick={() => setExpandedFix(isOpen ? null : i)}
                        aria-expanded={isOpen}
                      >
                        <CheckCircle2 size={14} className="flex-shrink-0"
                          style={{ color: isOpen ? tab.color : 'rgba(148,163,184,0.25)' }} />
                        <span className="flex-1 text-sm font-semibold"
                          style={{ color: isOpen ? '#f1f5f9' : 'rgba(226,232,240,0.65)' }}>
                          {fix.issue}
                        </span>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full flex-shrink-0"
                          style={{ background: imp.bg, border: `1px solid ${imp.border}`, color: imp.color }}>
                          {imp.label}
                        </span>
                        <ChevronRight size={13} className="flex-shrink-0 transition-transform duration-200"
                          style={{
                            color: 'rgba(148,163,184,0.35)',
                            transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)',
                          }} />
                      </button>

                      {/* Expanded content */}
                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22 }}
                            className="overflow-hidden"
                          >
                            <div className="px-4 pb-4 flex flex-col gap-3">
                              {/* Fix description */}
                              <div className="flex items-start gap-2">
                                <ArrowRight size={11} className="mt-0.5 flex-shrink-0"
                                  style={{ color: tab.color }} />
                                <p className="text-xs leading-relaxed"
                                  style={{ color: 'rgba(148,163,184,0.7)' }}>
                                  <span className="font-bold" style={{ color: '#e2e8f0' }}>Fix: </span>
                                  {fix.fix}
                                </p>
                              </div>

                              {/* Code diff */}
                              {fix.before && fix.after && (
                                <CodeDiff before={fix.before} after={fix.after} color={tab.color} />
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45, delay: 0.2 }}
          className="text-center mt-10"
        >
          <p className="text-sm mb-4" style={{ color: 'rgba(148,163,184,0.55)' }}>
            Ready to see your site's real issues?
          </p>
          <a
            href="/#hero-input"
            onClick={e => {
              e.preventDefault();
              scrollToId('hero-input');
            }}
            className="btn-shimmer-sweep inline-flex items-center gap-2.5 px-8 py-4 rounded-xl text-base font-black text-white relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, #00b4d8 0%, #6366F1 50%, #a763f1 100%)',
              boxShadow: '0 0 32px rgba(0,180,216,0.5), 0 0 16px rgba(99,102,241,0.4), inset 0 2px 0 rgba(255,255,255,0.2)',
            }}
          >
            <span className="absolute inset-0 pointer-events-none"
              style={{ background: 'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.12) 50%, transparent 70%)', backgroundSize: '200% 100%', animation: 'btn-shimmer 3.5s linear infinite' }} />
            <Zap size={16} fill="white" className="relative z-10" />
            <span className="relative z-10">Analyze My Site Free →</span>
          </a>
          <p className="mt-3 text-xs" style={{ color: 'rgba(100,116,139,0.5)' }}>
            No signup · No credit card · Results in 30s–5 min
          </p>
        </motion.div>
      </div>
    </section>
  );
}
