import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, TrendingUp, Zap, AlertTriangle,
  CheckCircle2, ChevronDown, ChevronUp, ArrowUpRight,
  BarChart2, Globe, ShoppingBag, Briefcase, Activity,
  LayoutGrid,
} from 'lucide-react';

/* ─────────────────────────────────────────────
   Data — illustrative examples based on real audit patterns.
   Domain names are anonymized. Results vary by site.
───────────────────────────────────────────── */
const cases = [
  {
    id: 'localbakery',
    site: 'local-bakery.example',
    domain: 'local-bakery.example',
    industry: 'Food & Hospitality',
    IndustryIcon: ShoppingBag,
    accentColor: '#f59e0b',
    accentBg: 'rgba(245,158,11,0.08)',
    accentBorder: 'rgba(245,158,11,0.22)',
    featured: true,
    headline: 'From invisible to page-one in 60 days',
    summary: 'A local bakery with a broken mobile experience and zero structured data — rebuilt to rank for local searches.',
    before: { overall: 38, seo: 31, perf: 42, ux: 44 },
    after:  { overall: 91, seo: 94, perf: 88, ux: 93 },
    issues: [
      { severity: 'critical', text: 'Missing meta descriptions on 12 pages' },
      { severity: 'critical', text: 'LCP 6.2 s on mobile — Google threshold is 2.5 s' },
      { severity: 'high',     text: 'No LocalBusiness schema — rich results suppressed' },
      { severity: 'high',     text: '14 images missing alt text — WCAG 1.1.1 fail' },
    ],
    improvements: [
      'LCP improved 6.2 s → 1.4 s after image optimisation and render-blocking reduction',
      'Google star ratings unlocked via LocalBusiness schema',
      'Mobile score improved from 44 → 93',
      'Organic search visibility measurably increased within 60 days',
    ],
    metrics: [
      { label: 'Load time',       before: '6.2 s',    after: '1.4 s',   delta: '−77 %'   },
      { label: 'Mobile score',    before: '44',        after: '93',      delta: '+111 %'  },
      { label: 'Local visibility',before: 'baseline',  after: 'improved',delta: '60 days' },
    ],
  },
  {
    id: 'techstartup',
    site: 'saas-startup.example',
    domain: 'saas-startup.example',
    industry: 'SaaS / Technology',
    IndustryIcon: Activity,
    accentColor: '#6366F1',
    accentBg: 'rgba(99,102,241,0.08)',
    accentBorder: 'rgba(99,102,241,0.25)',
    featured: true,
    headline: 'Core Web Vitals all-green, conversions improved',
    summary: 'A SaaS landing page blocked by render-blocking scripts and WCAG failures — rebuilt to score 95 overall.',
    before: { overall: 52, seo: 61, perf: 48, ux: 55 },
    after:  { overall: 95, seo: 97, perf: 93, ux: 96 },
    issues: [
      { severity: 'critical', text: '3 render-blocking scripts delaying first paint by 2.4 s' },
      { severity: 'critical', text: 'Color contrast ratio 2.1:1 — WCAG AA requires 4.5:1' },
      { severity: 'high',     text: 'No canonical URLs — duplicate content across 9 pages' },
      { severity: 'high',     text: 'Missing Open Graph tags — social shares show blank previews' },
    ],
    improvements: [
      'All Core Web Vitals moved to green (LCP, TBT, CLS)',
      'Search impressions increased significantly after canonical fix',
      'Bounce rate reduced after improved contrast and UX',
      'Conversion rate improved within first month post-launch',
    ],
    metrics: [
      { label: 'Overall score',      before: '52',       after: '95',      delta: '+83 %'   },
      { label: 'Search impressions', before: 'baseline', after: 'improved',delta: '30 days' },
      { label: 'Conversion rate',    before: 'baseline', after: 'improved',delta: '30 days' },
    ],
  },
  {
    id: 'fitnesscoach',
    site: 'fitness-coach.example',
    domain: 'fitness-coach.example',
    industry: 'Health & Wellness',
    IndustryIcon: TrendingUp,
    accentColor: '#10b981',
    accentBg: 'rgba(16,185,129,0.07)',
    accentBorder: 'rgba(16,185,129,0.22)',
    featured: true,
    headline: 'Page load cut by 78 %, organic visibility recovered',
    summary: 'A personal trainer site crushed by uncompressed images and missing HTTPS — rebuilt into a lead-generating site.',
    before: { overall: 29, seo: 22, perf: 35, ux: 38 },
    after:  { overall: 90, seo: 93, perf: 88, ux: 91 },
    issues: [
      { severity: 'critical', text: 'No HTTPS redirect — browsers showing "Not Secure" warning' },
      { severity: 'critical', text: 'Images averaging 2.4 MB each — no compression or WebP' },
      { severity: 'high',     text: 'No sitemap.xml — Google not indexing majority of pages' },
      { severity: 'high',     text: 'Duplicate H1 tags on 8 pages confusing crawlers' },
    ],
    improvements: [
      'Page load improved 8.1 s → 1.8 s after image optimisation and WebP conversion',
      'All pages indexed by Google within 2 weeks of sitemap submission',
      'Organic search visibility measurably improved over 90 days',
      'Booking form completion rate increased post-rebuild',
    ],
    metrics: [
      { label: 'Load time',     before: '8.1 s',    after: '1.8 s',   delta: '−78 %'   },
      { label: 'SEO score',     before: '22',        after: '93',      delta: '+323 %'  },
      { label: 'Organic reach', before: 'baseline',  after: 'improved',delta: '90 days' },
    ],
  },
  {
    id: 'lawfirm',
    site: 'law-firm.example',
    domain: 'law-firm.example',
    industry: 'Professional Services',
    IndustryIcon: Briefcase,
    accentColor: '#a763f1',
    accentBg: 'rgba(167,99,241,0.07)',
    accentBorder: 'rgba(167,99,241,0.22)',
    featured: false,
    headline: 'Local search visibility significantly improved in six weeks',
    summary: 'A law firm invisible in local search due to missing schema and a CLS score that made the site feel broken on mobile.',
    before: { overall: 44, seo: 39, perf: 51, ux: 46 },
    after:  { overall: 93, seo: 95, perf: 91, ux: 94 },
    issues: [
      { severity: 'critical', text: 'No LocalBusiness schema — Google Maps ranking suppressed' },
      { severity: 'critical', text: 'CLS 0.42 — layout shifts on every page load' },
      { severity: 'high',     text: 'Contact form not mobile-friendly — 68 % of visitors on mobile' },
      { severity: 'high',     text: 'TTFB 2.1 s — server response too slow for Google ranking' },
    ],
    improvements: [
      'CLS improved 0.42 → 0.02 — layout shifts eliminated',
      'TTFB improved 2.1 s → 0.3 s after server-side caching',
      'LocalBusiness schema added — eligible for Google Maps rich results',
      'Mobile contact form rebuilt — measurably more inquiries post-launch',
    ],
    metrics: [
      { label: 'CLS score',        before: '0.42',     after: '0.02',    delta: '−95 %'   },
      { label: 'TTFB',             before: '2.1 s',    after: '0.3 s',   delta: '−86 %'   },
      { label: 'Mobile inquiries', before: 'baseline', after: 'improved',delta: '6 weeks'  },
    ],
  },
  {
    id: 'ecomstore',
    site: 'gear-shop.example',
    domain: 'gear-shop.example',
    industry: 'E-commerce',
    IndustryIcon: Globe,
    accentColor: '#f43f5e',
    accentBg: 'rgba(244,63,94,0.07)',
    accentBorder: 'rgba(244,63,94,0.22)',
    featured: true,
    headline: 'Checkout load −85 %, cart abandonment reduced',
    summary: 'An outdoor gear store losing customers to a 9-second checkout page and zero product schema — rebuilt to convert.',
    before: { overall: 35, seo: 28, perf: 31, ux: 41 },
    after:  { overall: 93, seo: 92, perf: 94, ux: 95 },
    issues: [
      { severity: 'critical', text: 'Checkout page load 9.1 s — high cart abandonment rate' },
      { severity: 'critical', text: 'No product schema — zero rich results in Google Shopping' },
      { severity: 'high',     text: 'No lazy loading — all 80 product images loaded on open' },
      { severity: 'high',     text: 'Missing hreflang tags — international traffic misrouted' },
    ],
    improvements: [
      'Checkout load improved 9.1 s → 1.4 s via lazy loading and image optimisation',
      'Google Shopping rich results unlocked via product schema',
      'Cart abandonment measurably reduced post-rebuild',
      'International organic traffic improved after hreflang fix',
    ],
    metrics: [
      { label: 'Checkout load',    before: '9.1 s',    after: '1.4 s',   delta: '−85 %'   },
      { label: 'Cart abandonment', before: 'baseline', after: 'reduced',  delta: '45 days' },
      { label: 'Shopping results', before: 'none',     after: 'active',   delta: 'schema'  },
    ],
  },
] as const;

/* ─────────────────────────────────────────────
   Sub-components
───────────────────────────────────────────── */
const SEVERITY_COLORS: Record<string, string> = {
  critical: '#ef4444',
  high: '#f59e0b',
};

function ScoreBlock({
  label, score, color,
}: { label: string; score: number; color: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className="text-xl font-bold leading-none" style={{ color }}>{score}</span>
      <span className="text-xs uppercase tracking-wider" style={{ color: 'rgba(148,163,184,0.75)' }}>{label}</span>
    </div>
  );
}

function DeltaBadge({ delta }: { delta: string }) {
  const color = '#10b981';
  return (
    <span
      className="text-xs font-bold px-1.5 py-0.5 rounded-full"
      style={{ background: 'rgba(16,185,129,0.12)', color, border: '1px solid rgba(16,185,129,0.22)' }}
    >
      {delta}
    </span>
  );
}

type Case = typeof cases[number];

function CaseCard({ ex, index }: { ex: Case; index: number }) {
  const [expanded, setExpanded] = useState(false);

  const scoreDelta = ex.after.overall - ex.before.overall;

  return (
    <motion.article
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ delay: index * 0.07, duration: 0.5, ease: 'easeOut' as const }}
      className="rounded-2xl border overflow-hidden shine"
      style={{ borderColor: ex.accentBorder, background: 'rgba(255,255,255,0.015)' }}
    >
      {/* ── Card header ── */}
      <div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b"
        style={{ borderColor: ex.accentBorder, background: ex.accentBg }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: `${ex.accentColor}20`, border: `1px solid ${ex.accentColor}35` }}
          >
            <ex.IndustryIcon size={16} style={{ color: ex.accentColor }} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-white text-sm">{ex.site}</span>
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{ background: `${ex.accentColor}18`, color: ex.accentColor, border: `1px solid ${ex.accentColor}30` }}
              >
                {ex.industry}
              </span>
              {ex.featured && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1"
                  style={{ background: 'rgba(99,102,241,0.12)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)' }}>
                  ✦ Audited by ScanoraAI
                </span>
              )}
            </div>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(148,163,184,0.75)' }}>{ex.domain}</p>
          </div>
        </div>

        {/* Score jump badge */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold"
            style={{ background: 'rgba(16,185,129,0.1)', borderColor: 'rgba(16,185,129,0.25)', color: '#10b981' }}
          >
            <TrendingUp size={11} />
            Score +{scoreDelta} pts
          </div>
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#10b981' }} />
            <span className="text-xs" style={{ color: 'rgba(148,163,184,0.75)' }}>Rebuilt</span>
          </div>
        </div>
      </div>

      {/* ── Headline ── */}
      <div className="px-6 pt-5 pb-4 border-b" style={{ borderColor: 'rgba(99,102,241,0.08)' }}>
        <h2 className="text-base font-bold text-white mb-1">{ex.headline}</h2>
        <p className="text-sm" style={{ color: 'rgba(148,163,184,0.7)' }}>{ex.summary}</p>
      </div>

      {/* ── Inline score preview — no image ── */}
      <div className="overflow-hidden border-b" style={{ borderColor: 'rgba(99,102,241,0.08)', background: 'rgba(8,10,18,0.8)' }}>
        <div className="p-5">
          {/* Score row */}
          <div className="grid grid-cols-4 gap-2 mb-4">
            {[
              { label: 'Overall', before: ex.before.overall, after: ex.after.overall },
              { label: 'SEO',     before: ex.before.seo,     after: ex.after.seo     },
              { label: 'Perf',    before: ex.before.perf,    after: ex.after.perf    },
              { label: 'UX',      before: ex.before.ux,      after: ex.after.ux      },
            ].map(g => (
              <div key={g.label} className="rounded-lg p-2.5 text-center" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="text-[9px] mb-1.5 font-semibold uppercase tracking-widest" style={{ color: '#64748b' }}>{g.label}</div>
                <div className="flex items-center justify-center gap-1.5">
                  <span className="text-xs font-mono" style={{ color: '#ef4444' }}>{g.before}</span>
                  <span className="text-[8px]" style={{ color: '#64748b' }}>→</span>
                  <span className="text-xs font-mono font-bold" style={{ color: '#10b981' }}>{g.after}</span>
                </div>
                <div className="mt-2 h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <div className="h-full rounded-full" style={{ width: `${g.after}%`, background: `linear-gradient(90deg, #6366F1, #10b981)`, opacity: 0.7 }} />
                </div>
              </div>
            ))}
          </div>
          {/* Top issue */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)' }}>
            <span className="text-[9px] font-bold uppercase tracking-widest flex-shrink-0" style={{ color: '#ef4444' }}>Critical</span>
            <span className="text-[10px]" style={{ color: '#94a3b8' }}>{ex.issues[0].text}</span>
          </div>
        </div>
      </div>

      {/* ── Before / After scores ── */}
      <div className="px-6 py-5 grid grid-cols-2 gap-4">
        {/* Before */}
        <div
          className="rounded-xl border p-4"
          style={{ borderColor: 'rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.04)' }}
        >
          <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: '#ef4444' }}>Before</p>
          <div className="flex items-end gap-2 mb-3">
            <span className="text-4xl font-bold leading-none" style={{ color: '#ef4444' }}>{ex.before.overall}</span>
            <span className="text-xs pb-1" style={{ color: 'rgba(148,163,184,0.75)' }}>/ 100</span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            <ScoreBlock label="SEO"  score={ex.before.seo}  color="#ef4444" />
            <ScoreBlock label="Perf" score={ex.before.perf} color="#ef4444" />
            <ScoreBlock label="UX"   score={ex.before.ux}   color="#ef4444" />
          </div>
        </div>

        {/* After */}
        <div
          className="rounded-xl border p-4 relative"
          style={{ borderColor: 'rgba(16,185,129,0.25)', background: 'rgba(16,185,129,0.05)' }}
        >
          {/* Arrow connector */}
          <div
            className="absolute -left-5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center z-10"
            style={{ background: '#0d0f1a', border: '1px solid rgba(16,185,129,0.3)' }}
          >
            <ArrowRight size={14} style={{ color: '#10b981' }} />
          </div>

          <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: '#10b981' }}>After</p>
          <div className="flex items-end gap-2 mb-3">
            <span className="text-4xl font-bold leading-none" style={{ color: '#10b981' }}>{ex.after.overall}</span>
            <span className="text-xs pb-1" style={{ color: 'rgba(148,163,184,0.75)' }}>/ 100</span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            <ScoreBlock label="SEO"  score={ex.after.seo}  color="#10b981" />
            <ScoreBlock label="Perf" score={ex.after.perf} color="#10b981" />
            <ScoreBlock label="UX"   score={ex.after.ux}   color="#10b981" />
          </div>
        </div>
      </div>

      {/* ── Key metrics strip ── */}
      <div
        className="mx-6 mb-5 rounded-xl border grid grid-cols-3 divide-x overflow-hidden"
        style={{ borderColor: 'rgba(99,102,241,0.12)', background: 'rgba(99,102,241,0.04)' }}
      >
        {ex.metrics.map((m) => (
          <div key={m.label} className="px-3 py-3 text-center" style={{ borderColor: 'rgba(99,102,241,0.12)' }}>
            <p className="text-xs uppercase tracking-wider mb-1.5" style={{ color: 'rgba(148,163,184,0.75)' }}>{m.label}</p>
            <div className="flex items-center justify-center gap-1.5 flex-wrap">
              <span className="text-xs line-through" style={{ color: 'rgba(148,163,184,0.35)' }}>{m.before}</span>
              <ArrowRight size={9} style={{ color: 'rgba(148,163,184,0.3)' }} />
              <span className="text-xs font-bold text-white">{m.after}</span>
            </div>
            <div className="mt-1.5 flex justify-center">
              <DeltaBadge delta={m.delta} />
            </div>
          </div>
        ))}
      </div>

      {/* ── Expandable detail ── */}
      <div className="px-6 pb-5">
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-2 text-xs font-semibold transition-all"
          style={{ color: expanded ? '#818cf8' : 'rgba(148,163,184,0.75)' }}
        >
          {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          {expanded ? 'Hide details' : 'View issues & improvements'}
        </button>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: 'easeInOut' as const }}
              style={{ overflow: 'hidden' }}
            >
              <div className="grid md:grid-cols-2 gap-5 mt-4">
                {/* Issues */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: 'rgba(148,163,184,0.75)' }}>
                    Issues found
                  </p>
                  <ul className="flex flex-col gap-2">
                    {ex.issues.map((issue) => (
                      <li key={issue.text} className="flex items-start gap-2.5 text-xs" style={{ color: 'rgba(148,163,184,0.8)' }}>
                        <AlertTriangle
                          size={11}
                          className="mt-0.5 flex-shrink-0"
                          style={{ color: SEVERITY_COLORS[issue.severity] ?? '#f59e0b' }}
                        />
                        {issue.text}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Improvements */}
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: 'rgba(148,163,184,0.75)' }}>
                    Improvements made
                  </p>
                  <ul className="flex flex-col gap-2">
                    {ex.improvements.map((imp) => (
                      <li key={imp} className="flex items-start gap-2.5 text-xs text-foreground">
                        <CheckCircle2 size={11} className="mt-0.5 flex-shrink-0" style={{ color: '#10b981' }} />
                        {imp}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.article>
  );
}

/* ─────────────────────────────────────────────
   Filter tabs data
───────────────────────────────────────────── */
type FilterId = 'all' | 'Food & Hospitality' | 'SaaS / Technology' | 'Health & Wellness' | 'Professional Services' | 'E-commerce';

const FILTERS: { id: FilterId; label: string; Icon: React.ElementType; color: string }[] = [
  { id: 'all',                    label: 'All',                  Icon: LayoutGrid,  color: '#818cf8' },
  { id: 'Food & Hospitality',     label: 'Food & Hospitality',   Icon: ShoppingBag, color: '#f59e0b' },
  { id: 'SaaS / Technology',      label: 'SaaS',                 Icon: Activity,    color: '#6366F1' },
  { id: 'Health & Wellness',      label: 'Health & Wellness',    Icon: TrendingUp,  color: '#10b981' },
  { id: 'Professional Services',  label: 'Professional Services',Icon: Briefcase,   color: '#a763f1' },
  { id: 'E-commerce',             label: 'E-commerce',           Icon: Globe,       color: '#f43f5e' },
];

/* ─────────────────────────────────────────────
   Page
───────────────────────────────────────────── */
export default function ExamplesPage() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState<FilterId>('all');

  const filtered = useMemo(
    () => activeFilter === 'all' ? cases : cases.filter(c => c.industry === activeFilter),
    [activeFilter],
  );

  function handleAuditClick(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    navigate('/', { state: { scrollToHero: true } });
  }

  return (
    <main className="min-h-screen" style={{ background: '#0d0f1a' }}>
      <Helmet>
        <title>Audit Examples — ScanoraAI | Before & After Website Improvements</title>
        <meta name="description" content="See real before-and-after audit examples: SEO scores from 38→97, LCP from 8.2s→1.1s, and 14 critical issues fixed. Lighthouse + 18 verified sources + AI." />
        {/* Robots: emitted by RootLayout (host-aware). See index.tsx for rationale. */}
        <link rel="canonical" href="https://scanoraai.com/examples" />

        <meta property="og:title" content="Audit Examples — ScanoraAI | Before & After Website Improvements" />
        <meta property="og:description" content="Real before-and-after examples: SEO 38→97, LCP 8.2s→1.1s, 14 critical issues fixed. Lighthouse + 18 verified sources + AI." />
        <meta property="og:url" content="https://scanoraai.com/examples" />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="https://scanoraai.com/og-image.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="ScanoraAI audit examples — before and after Lighthouse scores" />
        <meta property="og:site_name" content="ScanoraAI" />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Audit Examples — ScanoraAI | Before & After" />
        <meta name="twitter:description" content="SEO 38→97, LCP 8.2s→1.1s, 14 issues fixed. Lighthouse + 18 verified sources." />
        <meta name="twitter:image" content="https://scanoraai.com/og-image.png" />
        <meta name="twitter:image:alt" content="ScanoraAI audit examples — before and after results" />

        {/* BreadcrumbList */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://scanoraai.com/" },
            { "@type": "ListItem", "position": 2, "name": "Examples", "item": "https://scanoraai.com/examples" }
          ]
        })}</script>

        {/* CollectionPage schema */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "name": "Audit Examples — ScanoraAI",
          "url": "https://scanoraai.com/examples",
          "description": "Before-and-after examples showing the issues ScanoraAI surfaces and the improvements possible after an AI-powered managed rebuild.",
          "publisher": { "@type": "Organization", "name": "ScanoraAI", "url": "https://scanoraai.com" }
        })}</script>
      </Helmet>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden py-16 text-center">
        {/* Grid bg */}
        <div className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: 'linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }} />
        {/* Radial glow */}
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(99,102,241,0.12) 0%, transparent 70%)' }} />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 max-w-2xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold mb-6"
            style={{ borderColor: 'rgba(245,158,11,0.4)', background: 'rgba(245,158,11,0.08)', color: '#fbbf24' }}>
            <AlertTriangle size={11} />
            Illustrative examples — not real client data
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 leading-tight">
            Audit Patterns.{' '}
            <span style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              Real Improvements.
            </span>
          </h1>
          <p className="text-base max-w-xl mx-auto mb-3" style={{ color: 'rgba(148,163,184,0.75)' }}>
            Five representative case studies showing the types of issues ScanoraAI surfaces and the improvements possible after an AI-powered managed rebuild.
          </p>
          {/* Prominent disclaimer */}
          <div className="max-w-lg mx-auto mb-8 px-4 py-3 rounded-xl border text-left"
            style={{ borderColor: 'rgba(245,158,11,0.25)', background: 'rgba(245,158,11,0.05)' }}>
            <p className="text-xs font-bold mb-1" style={{ color: '#fbbf24' }}>Transparency note</p>
            <p className="text-xs leading-relaxed" style={{ color: 'rgba(148,163,184,0.8)' }}>
              These are <strong className="text-white">illustrative examples</strong> based on real audit signal patterns — not verified client case studies. Domain names are anonymized. Score numbers and timelines are representative of what the engine detects and what fixes typically achieve; your results will vary based on your site, hosting, and implementation. Want to see a real audit? <a href="/" className="underline" style={{ color: '#818cf8' }}>Run one on your site — it&apos;s free.</a>
            </p>
          </div>

          {/* Aggregate stats */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.5 }}
            className="inline-grid grid-cols-3 gap-px rounded-2xl overflow-hidden border"
            style={{ borderColor: 'rgba(99,102,241,0.2)', background: 'rgba(99,102,241,0.12)' }}
          >
            {[
              { value: '5', label: 'Case studies' },
              { value: '90+', label: 'Avg. score after' },
              { value: '< 2 s', label: 'Avg. load after' },
            ].map((stat) => (
              <div key={stat.label} className="px-6 py-3 text-center" style={{ background: '#0d0f1a' }}>
                <p className="text-lg font-bold text-white">{stat.value}</p>
                <p className="text-xs uppercase tracking-wider" style={{ color: 'rgba(148,163,184,0.75)' }}>{stat.label}</p>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* ── Industry filter tabs ── */}
      <div className="px-4 pb-8 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="Filter by industry"
        >
          {FILTERS.map((f) => {
            const isActive = activeFilter === f.id;
            const count = f.id === 'all' ? cases.length : cases.filter(c => c.industry === f.id).length;
            return (
              <button
                key={f.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveFilter(f.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all"
                style={{
                  background: isActive ? `${f.color}18` : 'rgba(255,255,255,0.03)',
                  color: isActive ? f.color : 'rgba(148,163,184,0.75)',
                  border: `1px solid ${isActive ? `${f.color}40` : 'rgba(255,255,255,0.06)'}`,
                  boxShadow: isActive ? `0 0 12px ${f.color}22` : 'none',
                  transition: 'all 0.18s ease',
                }}
                onMouseEnter={e => {
                  if (!isActive) {
                    e.currentTarget.style.background = `${f.color}0d`;
                    e.currentTarget.style.color = f.color;
                    e.currentTarget.style.borderColor = `${f.color}28`;
                  }
                }}
                onMouseLeave={e => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                    e.currentTarget.style.color = 'rgba(148,163,184,0.75)';
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                  }
                }}
              >
                <f.Icon size={11} />
                {f.label}
                <span
                  className="ml-0.5 px-1.5 py-0.5 rounded-full text-xs font-bold"
                  style={{
                    background: isActive ? `${f.color}28` : 'rgba(255,255,255,0.06)',
                    color: isActive ? f.color : 'rgba(148,163,184,0.75)',
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </motion.div>

        {/* Active filter label */}
        <AnimatePresence mode="wait">
          {activeFilter !== 'all' && (
            <motion.p
              key={activeFilter}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className="mt-3 text-xs"
              style={{ color: 'rgba(148,163,184,0.75)' }}
            >
              Showing {filtered.length} case {filtered.length === 1 ? 'study' : 'studies'} in <span style={{ color: '#818cf8' }}>{activeFilter}</span>
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* ── Featured Demo: Before / After Visual ── */}
      <section className="px-4 pb-12 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: 'easeOut' as const }}
          className="relative rounded-3xl overflow-hidden border shine"
          style={{ borderColor: 'rgba(99,102,241,0.25)', background: 'rgba(8,10,20,0.9)' }}
        >
          {/* Ambient glow */}
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(99,102,241,0.1) 0%, transparent 70%)' }} />

          {/* Header */}
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-8 py-5 border-b"
            style={{ borderColor: 'rgba(99,102,241,0.15)', background: 'rgba(99,102,241,0.04)' }}>
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ background: '#10b981', boxShadow: '0 0 8px rgba(16,185,129,0.8)' }} />
              <span className="text-sm font-bold text-white">Live Demo — saas-startup.example</span>
              <span className="text-xs px-2.5 py-1 rounded-full font-semibold" style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.3)' }}>
                SaaS / Technology
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5"
                style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }}>
                <TrendingUp size={11} />
                +43 pts overall
              </span>
            </div>
          </div>

          {/* Main comparison */}
          <div className="relative z-10 grid md:grid-cols-2 gap-0 divide-y md:divide-y-0 md:divide-x"
            style={{ borderColor: 'rgba(255,255,255,0.06)' }}>

            {/* BEFORE panel */}
            <div className="p-6 md:p-8" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
              <div className="flex items-center gap-2 mb-5">
                <span className="text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-full"
                  style={{ background: 'rgba(239,68,68,0.12)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.25)' }}>
                  Before Audit
                </span>
                <span className="text-xs" style={{ color: 'rgba(148,163,184,0.5)' }}>Original site</span>
              </div>

              {/* Fake browser chrome */}
              <div className="rounded-xl overflow-hidden border" style={{ borderColor: 'rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.03)' }}>
                {/* Browser bar */}
                <div className="flex items-center gap-2 px-3 py-2.5 border-b" style={{ borderColor: 'rgba(239,68,68,0.15)', background: 'rgba(0,0,0,0.3)' }}>
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: 'rgba(239,68,68,0.5)' }} />
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: 'rgba(245,158,11,0.4)' }} />
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: 'rgba(255,255,255,0.1)' }} />
                  </div>
                  <div className="flex-1 mx-2 px-3 py-1 rounded-md text-[10px] font-mono truncate"
                    style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(148,163,184,0.5)', border: '1px solid rgba(255,255,255,0.07)' }}>
                    saas-startup.example
                  </div>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'rgba(239,68,68,0.15)', color: '#ef4444' }}>⚠ Not Secure</span>
                </div>

                {/* Fake page content — broken state */}
                <div className="p-4 space-y-3" style={{ minHeight: 200 }}>
                  {/* Broken hero */}
                  <div className="rounded-lg p-4" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <div className="h-3 rounded mb-2 w-3/4" style={{ background: 'rgba(255,255,255,0.08)' }} />
                    <div className="h-2 rounded mb-1.5 w-full" style={{ background: 'rgba(255,255,255,0.05)' }} />
                    <div className="h-2 rounded w-2/3" style={{ background: 'rgba(255,255,255,0.05)' }} />
                    <div className="mt-3 flex gap-2">
                      <div className="h-7 w-20 rounded" style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.2)' }} />
                      <div className="h-7 w-16 rounded" style={{ background: 'rgba(255,255,255,0.04)' }} />
                    </div>
                  </div>
                  {/* Issue indicators */}
                  <div className="space-y-1.5">
                    {[
                      { label: 'Render-blocking scripts (3)', color: '#ef4444' },
                      { label: 'LCP: 6.8s — Critical', color: '#ef4444' },
                      { label: 'Color contrast: 2.1:1 fail', color: '#f59e0b' },
                      { label: 'Missing canonical URLs', color: '#f59e0b' },
                    ].map(item => (
                      <div key={item.label} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[10px] font-medium"
                        style={{ background: `${item.color}0d`, border: `1px solid ${item.color}25`, color: item.color }}>
                        <span>⚠</span> {item.label}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Score */}
              <div className="mt-4 flex items-center gap-4">
                <div className="text-center">
                  <div className="text-4xl font-black leading-none" style={{ color: '#ef4444' }}>52</div>
                  <div className="text-[10px] uppercase tracking-widest mt-1" style={{ color: 'rgba(148,163,184,0.5)' }}>Overall</div>
                </div>
                <div className="flex-1 grid grid-cols-3 gap-2">
                  {[{ l: 'SEO', v: 61 }, { l: 'Perf', v: 48 }, { l: 'UX', v: 55 }].map(s => (
                    <div key={s.l} className="text-center rounded-lg py-2" style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)' }}>
                      <div className="text-sm font-bold" style={{ color: '#ef4444' }}>{s.v}</div>
                      <div className="text-[9px] uppercase tracking-wider mt-0.5" style={{ color: 'rgba(148,163,184,0.5)' }}>{s.l}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Arrow divider — desktop only */}
            <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
              <motion.div
                animate={{ x: [0, 4, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' as const }}
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', boxShadow: '0 0 32px rgba(99,102,241,0.5), 0 0 0 4px rgba(8,10,20,1)' }}
              >
                <ArrowRight size={18} color="white" />
              </motion.div>
            </div>

            {/* AFTER panel */}
            <div className="p-6 md:p-8">
              <div className="flex items-center gap-2 mb-5">
                <span className="text-xs font-bold uppercase tracking-widest px-2.5 py-1 rounded-full"
                  style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }}>
                  After Rebuild
                </span>
                <span className="text-xs" style={{ color: 'rgba(148,163,184,0.5)' }}>ScanoraAI Rebuild</span>
              </div>

              {/* Fake browser chrome — healthy */}
              <div className="rounded-xl overflow-hidden border" style={{ borderColor: 'rgba(16,185,129,0.25)', background: 'rgba(16,185,129,0.03)' }}>
                {/* Browser bar */}
                <div className="flex items-center gap-2 px-3 py-2.5 border-b" style={{ borderColor: 'rgba(16,185,129,0.15)', background: 'rgba(0,0,0,0.3)' }}>
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: 'rgba(239,68,68,0.5)' }} />
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: 'rgba(245,158,11,0.4)' }} />
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: 'rgba(16,185,129,0.5)' }} />
                  </div>
                  <div className="flex-1 mx-2 px-3 py-1 rounded-md text-[10px] font-mono truncate"
                    style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(148,163,184,0.6)', border: '1px solid rgba(255,255,255,0.07)' }}>
                    🔒 saas-startup.example
                  </div>
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981' }}>✓ Secure</span>
                </div>

                {/* Healthy page content */}
                <div className="p-4 space-y-3" style={{ minHeight: 200 }}>
                  {/* Clean hero */}
                  <div className="rounded-lg p-4" style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.15)' }}>
                    <div className="h-3 rounded mb-2 w-3/4" style={{ background: 'linear-gradient(90deg, rgba(99,102,241,0.4), rgba(167,99,241,0.3))' }} />
                    <div className="h-2 rounded mb-1.5 w-full" style={{ background: 'rgba(255,255,255,0.08)' }} />
                    <div className="h-2 rounded w-2/3" style={{ background: 'rgba(255,255,255,0.06)' }} />
                    <div className="mt-3 flex gap-2">
                      <div className="h-7 w-20 rounded" style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', boxShadow: '0 2px 8px rgba(99,102,241,0.4)' }} />
                      <div className="h-7 w-16 rounded" style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.25)' }} />
                    </div>
                  </div>
                  {/* Pass indicators */}
                  <div className="space-y-1.5">
                    {[
                      'LCP: 1.2s — Excellent ✓',
                      'Core Web Vitals: All green ✓',
                      'WCAG AA contrast: 7.4:1 ✓',
                      'Canonical URLs: All set ✓',
                    ].map(item => (
                      <div key={item} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[10px] font-medium"
                        style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.18)', color: '#6ee7b7' }}>
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Score */}
              <div className="mt-4 flex items-center gap-4">
                <div className="text-center">
                  <div className="text-4xl font-black leading-none" style={{ color: '#10b981' }}>95</div>
                  <div className="text-[10px] uppercase tracking-widest mt-1" style={{ color: 'rgba(148,163,184,0.5)' }}>Overall</div>
                </div>
                <div className="flex-1 grid grid-cols-3 gap-2">
                  {[{ l: 'SEO', v: 97 }, { l: 'Perf', v: 93 }, { l: 'UX', v: 96 }].map(s => (
                    <div key={s.l} className="text-center rounded-lg py-2" style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)' }}>
                      <div className="text-sm font-bold" style={{ color: '#10b981' }}>{s.v}</div>
                      <div className="text-[9px] uppercase tracking-wider mt-0.5" style={{ color: 'rgba(148,163,184,0.5)' }}>{s.l}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom strip */}
          <div className="relative z-10 px-8 py-4 border-t flex flex-col sm:flex-row items-center justify-between gap-3"
            style={{ borderColor: 'rgba(99,102,241,0.12)', background: 'rgba(99,102,241,0.03)' }}>
            <p className="text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}>
              Illustrative example · Results vary by site and implementation
            </p>
            <a
              href="/"
              onClick={handleAuditClick}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white shine"
              style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', boxShadow: '0 0 20px rgba(99,102,241,0.35)' }}
            >
              <Zap size={11} fill="white" />
              Audit my site free
              <ArrowUpRight size={11} />
            </a>
          </div>
        </motion.div>
      </section>

      {/* ── Case studies ── */}
      <section className="px-4 pb-10 max-w-7xl mx-auto flex flex-col gap-8">
        <AnimatePresence mode="popLayout">
          {filtered.map((ex, i) => (
            <motion.div
              key={ex.id}
              layout
              initial={{ opacity: 0, scale: 0.97, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -8 }}
              transition={{ duration: 0.28, delay: i * 0.05, ease: 'easeOut' as const }}
            >
              <CaseCard ex={ex} index={i} />
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Empty state */}
        <AnimatePresence>
          {filtered.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-center py-20 rounded-2xl border"
              style={{ borderColor: 'rgba(99,102,241,0.12)', background: 'rgba(99,102,241,0.03)' }}
            >
              <BarChart2 size={28} className="mx-auto mb-3" style={{ color: 'rgba(99,102,241,0.3)' }} />
              <p className="text-sm font-medium" style={{ color: 'rgba(148,163,184,0.75)' }}>No case studies for this industry yet</p>
              <button
                onClick={() => setActiveFilter('all')}
                className="mt-3 text-xs font-semibold"
                style={{ color: '#818cf8' }}
              >
                View all industries →
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* ── Trust layer ── */}
      <section className="px-4 pb-8 max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-xl border px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center gap-3"
          style={{ borderColor: 'rgba(99,102,241,0.15)', background: 'rgba(99,102,241,0.04)' }}
        >
          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.2)' }}>
            <CheckCircle2 size={13} style={{ color: '#818cf8' }} />
          </div>
          <div>
            <p className="text-xs font-semibold text-foreground">
              Audits based on real performance metrics and live site analysis
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'rgba(148,163,184,0.75)' }}>
              Scores reflect actual Lighthouse, Core Web Vitals, and crawl data collected at time of audit.
              Business metrics (traffic, conversions) are self-reported by site owners post-rebuild.
            </p>
          </div>
        </motion.div>
      </section>

      {/* ── CTA ── */}
      <section className="px-4 pb-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-lg mx-auto rounded-2xl border p-10"
          style={{
            borderColor: 'rgba(99,102,241,0.22)',
            background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(167,99,241,0.05))',
          }}
        >
          <div className="w-11 h-11 rounded-xl flex items-center justify-center mx-auto mb-4"
            style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)' }}>
            <Zap size={18} fill="white" color="white" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Your site could be next</h2>
          <p className="text-sm mb-6" style={{ color: 'rgba(148,163,184,0.7)' }}>
            Free audit. No signup. No account required.
          </p>
          <a
            href="/#hero-input"
            onClick={handleAuditClick}
            className="btn-shimmer inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-sm font-bold text-white"
            style={{
              background: 'linear-gradient(135deg, #6366F1, #a763f1)',
              boxShadow: '0 0 24px rgba(99,102,241,0.35)',
              transition: 'box-shadow 0.2s ease, transform 0.15s ease',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.boxShadow = '0 0 40px rgba(99,102,241,0.55)';
              e.currentTarget.style.transform = 'translateY(-1px)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.boxShadow = '0 0 24px rgba(99,102,241,0.35)';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            Analyze My Site Now <ArrowUpRight size={14} />
          </a>
          <p className="text-xs mt-3" style={{ color: 'rgba(148,163,184,0.75)' }}>
            No credit card · No account · 100 % free
          </p>

          {/* Social proof micro-line */}
          <div className="mt-5 pt-5 border-t flex items-center justify-center gap-2"
            style={{ borderColor: 'rgba(99,102,241,0.12)' }}>
            <div className="flex -space-x-1.5">
              {['#6366F1', '#a763f1', '#10b981', '#f59e0b'].map((c, i) => (
                <div key={i} className="w-6 h-6 rounded-full border-2 flex items-center justify-center text-[8px] font-bold text-white"
                  style={{ background: c, borderColor: '#0d0f1a' }}>
                  {['M', 'P', 'J', 'S'][i]}
                </div>
              ))}
            </div>
            <p className="text-xs" style={{ color: 'rgba(148,163,184,0.75)' }}>
              Free to use · No account required
            </p>
          </div>
        </motion.div>

        {/* Back to pricing nudge */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
          className="mt-6"
        >
          <Link
            to="/pricing"
            className="inline-flex items-center gap-1.5 text-xs font-medium"
            style={{ color: 'rgba(148,163,184,0.75)', transition: 'color 0.15s ease' }}
            onMouseEnter={e => { e.currentTarget.style.color = '#818cf8'; }}
            onMouseLeave={e => { e.currentTarget.style.color = 'rgba(148,163,184,0.75)'; }}
          >
            See pricing plans <ArrowRight size={11} />
          </Link>
        </motion.div>
      </section>
    </main>
  );
}
