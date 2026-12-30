/**
 * QuickWinsShowcase — "Instant AI Fixes You Can Apply Today"
 *
 * Premium cyber-futuristic section that:
 *  1. Shows 8 realistic quick-win fix cards with copy-paste code snippets
 *  2. Each card: category badge, time estimate, score gain, expandable snippet
 *  3. Clear visual fork: "Fix It Yourself Instantly" vs "Full Managed AI Rebuild"
 *  4. Managed rebuild column: timeline, what's included, guarantee
 *  5. Dual CTA anchored to hero input / pricing page
 *
 * Design: deep black glass cards, per-category neon accents, shimmer sweep on hover,
 * animated top accent lines, copy-to-clipboard on code blocks.
 */

import { useState, useCallback } from 'react';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import {
  Zap, Copy, Check, ChevronDown, ChevronRight,
  Globe, Gauge, Smartphone, Shield, MousePointer,
  Code2, Image, FileText, Clock,
  TrendingUp, Wrench, Rocket, Star, CheckCircle2,
  Lock, Sparkles, Users,
} from 'lucide-react';

// ─── Animation variants ───────────────────────────────────────────────────────
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' as const } },
};
const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07 } },
};

// ─── Types ────────────────────────────────────────────────────────────────────
interface QuickFix {
  id: string;
  category: string;
  categoryColor: string;
  icon: React.ReactNode;
  title: string;
  why: string;
  time: string;
  gain: string;
  gainPts: number;
  difficulty: 'Easy' | 'Medium';
  snippet: string;
  snippetLang: string;
  snippetLabel: string;
  steps: string[];
}

// ─── 8 Quick-win fixes ────────────────────────────────────────────────────────
const QUICK_FIXES: QuickFix[] = [
  {
    id: 'meta-desc',
    category: 'SEO',
    categoryColor: '#34d399',
    icon: <Globe size={15} />,
    title: 'Add a meta description',
    why: 'Google writes its own snippet when yours is missing — usually badly. A 160-char description with your keyword lifts click-through by 20–30%.',
    time: '2 min',
    gain: '+12 SEO pts',
    gainPts: 12,
    difficulty: 'Easy',
    snippetLang: 'html',
    snippetLabel: 'Paste inside <head>',
    snippet: `<meta name="description"
  content="Replace this with your 150-char
  description. Include your main keyword." />`,
    steps: [
      'Open your page HTML and find the <head> section',
      'Paste the snippet above, replacing the placeholder text',
      'Keep it under 160 characters — include your primary keyword',
    ],
  },
  {
    id: 'defer-scripts',
    category: 'Performance',
    categoryColor: '#f59e0b',
    icon: <Gauge size={15} />,
    title: 'Defer render-blocking scripts',
    why: 'Scripts without defer/async block the browser from painting your page. Every 100ms delay costs ~1% in conversions.',
    time: '5 min',
    gain: '+18 Perf pts',
    gainPts: 18,
    difficulty: 'Easy',
    snippetLang: 'html',
    snippetLabel: 'Replace your <script> tags',
    snippet: `<!-- ✅ Your scripts — use defer (preserves order) -->
<script src="/app.js" defer></script>

<!-- ✅ Third-party widgets — use async -->
<script src="/analytics.js" async></script>`,
    steps: [
      'Find all <script> tags in your <head> section',
      'Add defer to your own scripts (preserves execution order)',
      'Add async to third-party scripts like analytics or chat widgets',
    ],
  },
  {
    id: 'viewport-meta',
    category: 'Mobile',
    categoryColor: '#c084fc',
    icon: <Smartphone size={15} />,
    title: 'Fix mobile viewport meta tag',
    why: 'Without the correct viewport tag, mobile browsers zoom out to show a desktop-sized page. This tanks your mobile score and UX.',
    time: '1 min',
    gain: '+15 Mobile pts',
    gainPts: 15,
    difficulty: 'Easy',
    snippetLang: 'html',
    snippetLabel: 'Paste inside <head>',
    snippet: `<meta name="viewport"
  content="width=device-width, initial-scale=1" />`,
    steps: [
      'Open your HTML and find the <head> section',
      'Check if a viewport meta tag already exists — if so, replace it',
      'Paste the snippet above — this is the correct, minimal viewport tag',
    ],
  },
  {
    id: 'image-alt',
    category: 'Accessibility',
    categoryColor: '#60a5fa',
    icon: <Image size={15} />,
    title: 'Add alt text to images',
    why: 'Missing alt text fails accessibility audits, hurts SEO (Google can\'t read images), and breaks screen readers for visually impaired users.',
    time: '10 min',
    gain: '+10 A11y pts',
    gainPts: 10,
    difficulty: 'Easy',
    snippetLang: 'html',
    snippetLabel: 'Fix your <img> tags',
    snippet: `<!-- ❌ Before: missing alt -->
<img src="/hero.jpg" />

<!-- ✅ After: descriptive alt text -->
<img src="/hero.jpg"
  alt="Team working on laptops in modern office"
  width="1200" height="630" />

<!-- ✅ Decorative images: use empty alt -->
<img src="/divider.svg" alt="" role="presentation" />`,
    steps: [
      'Search your HTML for <img tags without alt=""',
      'Add descriptive alt text that explains what the image shows',
      'For purely decorative images, use alt="" (empty, not missing)',
    ],
  },
  {
    id: 'schema-org',
    category: 'SEO',
    categoryColor: '#34d399',
    icon: <FileText size={15} />,
    title: 'Add JSON-LD schema markup',
    why: 'Structured data tells Google exactly what your page is about. Enables rich snippets (star ratings, FAQs, breadcrumbs) that dramatically increase click-through.',
    time: '8 min',
    gain: '+14 SEO pts',
    gainPts: 14,
    difficulty: 'Medium',
    snippetLang: 'html',
    snippetLabel: 'Paste before </body>',
    snippet: `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Your Business Name",
  "url": "https://yourdomain.com",
  "logo": "https://yourdomain.com/logo.png",
  "description": "What your business does",
  "contactPoint": {
    "@type": "ContactPoint",
    "telephone": "+1-555-000-0000",
    "contactType": "customer service"
  }
}
</script>`,
    steps: [
      'Copy the snippet and paste it just before your closing </body> tag',
      'Replace all placeholder values with your real business info',
      'Validate at schema.org/validator — fix any errors shown',
    ],
  },
  {
    id: 'cta-contrast',
    category: 'Conversion',
    categoryColor: '#f1ee63',
    icon: <MousePointer size={15} />,
    title: 'Fix CTA button color contrast',
    why: 'Low-contrast buttons are invisible to users with visual impairments and fail WCAG 2.1 AA. A high-contrast CTA can lift conversions by 15–30%.',
    time: '5 min',
    gain: '+8 Conv pts',
    gainPts: 8,
    difficulty: 'Easy',
    snippetLang: 'css',
    snippetLabel: 'Update your button CSS',
    snippet: `/* ❌ Before: low contrast (fails WCAG AA) */
.btn-primary {
  background: #6366F1;
  color: #a5b4fc; /* ratio: 2.8:1 — FAIL */
}

/* ✅ After: high contrast (passes WCAG AA) */
.btn-primary {
  background: #6366F1;
  color: #ffffff; /* ratio: 4.6:1 — PASS ✓ */
  font-weight: 700;
  padding: 12px 28px;
  border-radius: 8px;
}`,
    steps: [
      'Check your current button contrast at webaim.org/resources/contrastchecker',
      'Aim for 4.5:1 ratio for normal text, 3:1 for large text (18px+)',
      'White (#fff) on your brand color usually passes — test it first',
    ],
  },
  {
    id: 'image-lazy',
    category: 'Performance',
    categoryColor: '#f59e0b',
    icon: <Gauge size={15} />,
    title: 'Lazy-load below-fold images',
    why: 'Loading all images on page load wastes bandwidth and slows your LCP score. Native lazy loading is one line of HTML — no JavaScript needed.',
    time: '3 min',
    gain: '+16 Perf pts',
    gainPts: 16,
    difficulty: 'Easy',
    snippetLang: 'html',
    snippetLabel: 'Add loading="lazy" to images',
    snippet: `<!-- ✅ Hero / above-fold image: eager (default) -->
<img src="/hero.jpg"
  alt="Hero image"
  loading="eager"
  fetchpriority="high"
  width="1200" height="630" />

<!-- ✅ Below-fold images: lazy load -->
<img src="/feature.jpg"
  alt="Feature screenshot"
  loading="lazy"
  width="800" height="450" />`,
    steps: [
      'Keep your hero/above-fold image as loading="eager" (default)',
      'Add loading="lazy" to every image that appears below the fold',
      'Always include width and height attributes to prevent layout shift',
    ],
  },
  {
    id: 'https-redirect',
    category: 'Security',
    categoryColor: '#f87171',
    icon: <Lock size={15} />,
    title: 'Force HTTPS redirect',
    why: 'HTTP pages show a "Not Secure" warning in Chrome, destroying user trust. Google also ranks HTTPS pages higher. This is a one-line server config fix.',
    time: '5 min',
    gain: '+10 Sec pts',
    gainPts: 10,
    difficulty: 'Easy',
    snippetLang: 'apache',
    snippetLabel: 'Add to .htaccess (Apache) or nginx.conf',
    snippet: `# Apache (.htaccess)
RewriteEngine On
RewriteCond %{HTTPS} off
RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

# Nginx (nginx.conf)
server {
  listen 80;
  server_name yourdomain.com www.yourdomain.com;
  return 301 https://$host$request_uri;
}`,
    steps: [
      'For Apache: paste the snippet into your .htaccess file in the root directory',
      'For Nginx: add the server block to your nginx.conf and reload nginx',
      'Test by visiting http://yourdomain.com — it should redirect to https://',
    ],
  },
];

// ─── Managed rebuild features ─────────────────────────────────────────────────
const MANAGED_FEATURES = [
  { icon: <Rocket size={14} />, text: 'Full site rebuild in 3–5 business days', highlight: false },
  { icon: <Gauge size={14} />, text: 'Target 90+ Lighthouse score across all 4 categories', highlight: true },
  { icon: <Code2 size={14} />, text: 'Modern React/Next.js stack — fast by default', highlight: false },
  { icon: <Smartphone size={14} />, text: 'Mobile-first, pixel-perfect responsive design', highlight: false },
  { icon: <Globe size={14} />, text: 'Full SEO setup: schema, sitemap, meta, OG tags', highlight: false },
  { icon: <Shield size={14} />, text: '+30 pt lift, capped at 90, on eligible rebuilds or one free second pass (terms apply)', highlight: true },
  { icon: <Sparkles size={14} />, text: 'AI-generated copy improvements included', highlight: false },
  { icon: <Users size={14} />, text: 'Dedicated engineer + AI pair — not a template', highlight: false },
];

// ─── CopyButton ───────────────────────────────────────────────────────────────
function CopyButton({ code, accent }: { code: string; accent: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  }, [code]);

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold transition-all duration-200"
      style={{
        background: copied ? `${accent}22` : 'rgba(255,255,255,0.06)',
        color: copied ? accent : '#64748b',
        border: `1px solid ${copied ? `${accent}45` : 'rgba(255,255,255,0.08)'}`,
      }}
      aria-label="Copy code"
    >
      {copied ? <Check size={10} /> : <Copy size={10} />}
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
}

// ─── FixCard ──────────────────────────────────────────────────────────────────
function FixCard({ fix, index }: { fix: QuickFix; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(false);
  const c = fix.categoryColor;

  return (
    <motion.div
      variants={fadeUp}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative rounded-2xl overflow-hidden shine"
      style={{
        background: `linear-gradient(145deg, rgba(3,4,12,0.99) 0%, rgba(5,6,18,0.97) 100%)`,
        border: `1.5px solid ${hovered || expanded ? `${c}60` : `${c}20`}`,
        boxShadow: hovered || expanded
          ? `0 0 120px ${c}28, 0 0 60px ${c}14, 0 24px 80px rgba(0,0,0,0.7)`
          : `0 0 40px ${c}0a, 0 12px 48px rgba(0,0,0,0.5)`,
        backdropFilter: 'blur(40px)',
        WebkitBackdropFilter: 'blur(40px)',
        transition: 'box-shadow 0.3s ease, border-color 0.3s ease',
      }}
    >
      {/* Top accent line */}
      <div className="absolute top-0 left-0 right-0 h-px pointer-events-none"
        style={{
          background: `linear-gradient(90deg, transparent, ${c}${hovered || expanded ? 'ee' : '70'}, transparent)`,
          boxShadow: hovered || expanded ? `0 0 12px ${c}80` : 'none',
          transition: 'all 0.3s ease',
        }} />

      {/* Card header — always visible */}
      <button
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-start gap-4 p-5 text-left"
        aria-expanded={expanded}
      >
        {/* Index number */}
        <span
          className="flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black font-mono mt-0.5"
          style={{
            background: `${c}18`,
            color: c,
            border: `1.5px solid ${c}40`,
            boxShadow: `0 0 20px ${c}28`,
          }}
        >
          {String(index + 1).padStart(2, '0')}
        </span>

        <div className="flex-1 min-w-0">
          {/* Category + badges row */}
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span
              className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full"
              style={{ background: `${c}14`, color: c, border: `1px solid ${c}30` }}
            >
              {fix.icon}
              {fix.category}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
              style={{ background: 'rgba(255,255,255,0.04)', color: '#64748b', border: '1px solid rgba(255,255,255,0.07)' }}>
              <Clock size={9} />
              {fix.time}
            </span>
            <span
              className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full"
              style={{ background: `${c}14`, color: c, border: `1px solid ${c}30` }}
            >
              <TrendingUp size={9} />
              {fix.gain}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
              style={{
                background: fix.difficulty === 'Easy' ? 'rgba(52,211,153,0.1)' : 'rgba(245,158,11,0.1)',
                color: fix.difficulty === 'Easy' ? '#34d399' : '#f59e0b',
                border: `1px solid ${fix.difficulty === 'Easy' ? 'rgba(52,211,153,0.25)' : 'rgba(245,158,11,0.25)'}`,
              }}>
              {fix.difficulty}
            </span>
          </div>

          {/* Title */}
          <h3 className="text-sm font-black leading-snug mb-1.5"
            style={{ color: '#f1f5f9', letterSpacing: '-0.02em' }}>
            {fix.title}
          </h3>

          {/* Why — always visible */}
          <p className="text-xs leading-relaxed" style={{ color: 'rgba(148,163,184,0.75)' }}>
            {fix.why}
          </p>
        </div>

        {/* Expand chevron */}
        <motion.div
          animate={{ rotate: expanded ? 180 : 0 }}
          transition={{ duration: 0.25, ease: 'easeInOut' as const }}
          className="flex-shrink-0 w-7 h-7 rounded-xl flex items-center justify-center mt-0.5"
          style={{
            background: expanded ? `${c}18` : 'rgba(255,255,255,0.04)',
            border: `1.5px solid ${expanded ? `${c}40` : 'rgba(255,255,255,0.08)'}`,
            color: expanded ? c : '#64748b',
            boxShadow: expanded ? `0 0 20px ${c}35` : 'none',
            transition: 'all 0.25s ease',
          }}
        >
          <ChevronDown size={13} />
        </motion.div>
      </button>

      {/* Expandable: code snippet + steps */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="expanded"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: 'easeInOut' as const }}
            style={{ overflow: 'hidden' }}
          >
            <div className="px-5 pb-5">
              {/* Accent divider */}
              <div className="h-px mb-4"
                style={{ background: `linear-gradient(90deg, ${c}50, transparent)`, boxShadow: `0 0 8px ${c}30` }} />

              {/* Steps */}
              <div className="mb-4">
                <p className="text-[10px] font-black uppercase tracking-widest mb-2.5"
                  style={{ color: 'rgba(148,163,184,0.45)' }}>
                  How to apply
                </p>
                <ol className="flex flex-col gap-2">
                  {fix.steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs"
                      style={{ color: 'rgba(203,213,225,0.82)' }}>
                      <span className="flex-shrink-0 w-5 h-5 rounded-lg flex items-center justify-center text-[10px] font-black mt-0.5"
                        style={{ background: `${c}18`, color: c, border: `1px solid ${c}30` }}>
                        {i + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              {/* Code snippet */}
              <div className="rounded-xl overflow-hidden"
                style={{ border: `1px solid ${c}25`, background: 'rgba(0,0,0,0.6)' }}>
                {/* Code header */}
                <div className="flex items-center justify-between px-4 py-2.5"
                  style={{ background: `${c}0c`, borderBottom: `1px solid ${c}18` }}>
                  <div className="flex items-center gap-2">
                    <Code2 size={11} style={{ color: c }} />
                    <span className="text-[10px] font-semibold font-mono" style={{ color: c }}>
                      {fix.snippetLabel}
                    </span>
                  </div>
                  <CopyButton code={fix.snippet} accent={c} />
                </div>
                {/* Code body */}
                <pre className="px-4 py-3.5 text-[11px] leading-relaxed overflow-x-auto font-mono"
                  style={{ color: '#94a3b8', whiteSpace: 'pre', tabSize: 2 }}>
                  <code>{fix.snippet}</code>
                </pre>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── Score gain bar ───────────────────────────────────────────────────────────
function ScoreGainBar({ pts, color }: { pts: number; color: string }) {
  const pct = Math.min(100, (pts / 20) * 100);
  return (
    <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
      <motion.div
        initial={{ width: 0 }}
        whileInView={{ width: `${pct}%` }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: 'easeOut' as const, delay: 0.2 }}
        className="h-full rounded-full"
        style={{ background: `linear-gradient(90deg, ${color}, ${color}cc)`, boxShadow: `0 0 8px ${color}80` }}
      />
    </div>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────
interface QuickWinsShowcaseProps {
  onAuditClick: () => void;
  onRebuildClick: () => void;
}

export default function QuickWinsShowcase({ onAuditClick, onRebuildClick }: QuickWinsShowcaseProps) {
  const [activeCategory, setActiveCategory] = useState<string>('All');

  const CATEGORIES = ['All', 'SEO', 'Performance', 'Mobile', 'Accessibility', 'Security', 'Conversion'];
  const CATEGORY_COLORS: Record<string, string> = {
    All: '#6366F1',
    SEO: '#34d399',
    Performance: '#f59e0b',
    Mobile: '#c084fc',
    Accessibility: '#60a5fa',
    Security: '#f87171',
    Conversion: '#f1ee63',
  };

  const filtered = activeCategory === 'All'
    ? QUICK_FIXES
    : QUICK_FIXES.filter(f => f.category === activeCategory);

  return (
    <section
      id="instant-fixes"
      className="section-offscreen py-28 relative overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #060818 0%, #04060f 50%, #060818 100%)' }}
    >
      {/* ── Background atmosphere ── */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Cyber dot grid */}
        <div className="absolute inset-0 dot-grid opacity-20" />
        {/* Ambient orbs */}
        <div className="absolute top-0 left-1/4 w-[600px] h-[400px] rounded-full"
          style={{ background: 'radial-gradient(ellipse, rgba(52,211,153,0.07) 0%, transparent 70%)', filter: 'blur(80px)' }} />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[350px] rounded-full"
          style={{ background: 'radial-gradient(ellipse, rgba(99,102,241,0.09) 0%, transparent 70%)', filter: 'blur(80px)' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] rounded-full"
          style={{ background: 'radial-gradient(ellipse, rgba(241,238,99,0.03) 0%, transparent 70%)', filter: 'blur(100px)' }} />
      </div>

      {/* Top neon divider */}
      <div className="absolute inset-x-0 top-0 h-px pointer-events-none"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.6), rgba(99,102,241,0.8), rgba(255,0,240,0.5), transparent)', boxShadow: '0 0 20px rgba(99,102,241,0.3)' }} />

      <div className="container mx-auto max-w-7xl px-4 relative z-10">
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
        >

          {/* ── Section header ── */}
          <motion.div variants={fadeUp} className="text-center mb-14">
            <span
              className="section-label-glow mb-5 inline-flex items-center gap-1.5"
              style={{ color: '#34d399', background: 'rgba(52,211,153,0.07)', border: '1px solid rgba(52,211,153,0.22)' }}
            >
              <Zap size={10} fill="currentColor" />
              Instant AI Fixes
            </span>

            <h2
              className="font-black tracking-tight leading-tight mb-5"
              style={{ fontSize: 'clamp(2.2rem, 5vw, 3.6rem)', letterSpacing: '-0.05em' }}
            >
              <span style={{ color: '#f1f5f9' }}>Instant AI Fixes{' '}</span>
              <span style={{
                background: 'linear-gradient(135deg, #34d399 0%, #00e5ff 50%, #6366F1 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
              }}>
                You Can Apply Today
              </span>
            </h2>

            <p className="text-base leading-relaxed mx-auto mb-8"
              style={{ color: 'rgba(148,163,184,0.75)', maxWidth: '56ch' }}>
              Many critical issues can be fixed in minutes using our AI guidance — no rebuild needed.
              Expand any card to get the exact code snippet and step-by-step instructions.
            </p>

            {/* Total score gain teaser */}
            <motion.div
              variants={fadeUp}
              className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl mx-auto"
              style={{
                background: 'linear-gradient(135deg, rgba(52,211,153,0.1) 0%, rgba(99,102,241,0.08) 100%)',
                border: '1.5px solid rgba(52,211,153,0.28)',
                boxShadow: '0 0 60px rgba(52,211,153,0.1)',
              }}
            >
              <TrendingUp size={16} style={{ color: '#34d399', filter: 'drop-shadow(0 0 8px rgba(52,211,153,0.8))' }} />
              <span className="text-sm font-black" style={{ color: '#f1f5f9', letterSpacing: '-0.02em' }}>
                Apply all 8 fixes →{' '}
                <span style={{ color: '#34d399' }}>up to +103 combined score points</span>
              </span>
              <CheckCircle2 size={14} style={{ color: '#34d399' }} />
            </motion.div>
          </motion.div>

          {/* ── Category filter tabs ── */}
          <motion.div variants={fadeUp} className="flex flex-wrap justify-center gap-2 mb-10">
            {CATEGORIES.map(cat => {
              const isActive = activeCategory === cat;
              const color = CATEGORY_COLORS[cat];
              return (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className="px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200"
                  style={{
                    background: isActive ? `${color}18` : 'rgba(255,255,255,0.04)',
                    color: isActive ? color : '#64748b',
                    border: `1.5px solid ${isActive ? `${color}50` : 'rgba(255,255,255,0.08)'}`,
                    boxShadow: isActive ? `0 0 28px ${color}30` : 'none',
                  }}
                >
                  {cat}
                  {cat !== 'All' && (
                    <span className="ml-1.5 text-[9px] opacity-60">
                      ({QUICK_FIXES.filter(f => f.category === cat).length})
                    </span>
                  )}
                </button>
              );
            })}
          </motion.div>

          {/* ── Fix cards grid ── */}
          <motion.div
            variants={stagger}
            className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-20"
          >
            <AnimatePresence mode="popLayout">
              {filtered.map((fix, i) => (
                <FixCard key={fix.id} fix={fix} index={i} />
              ))}
            </AnimatePresence>
          </motion.div>

          {/* ══════════════════════════════════════════════════════════════════
              FORK IN THE ROAD — DIY vs Managed Rebuild
          ══════════════════════════════════════════════════════════════════ */}
          <motion.div variants={fadeUp}>

            {/* Fork header */}
            <div className="text-center mb-10">
              <div className="inline-flex items-center gap-3 mb-5">
                <div className="h-px w-16 sm:w-24"
                  style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.5))' }} />
                <span className="text-xs font-black uppercase tracking-widest px-4 py-2 rounded-full"
                  style={{ color: '#94a3b8', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  Choose Your Path
                </span>
                <div className="h-px w-16 sm:w-24"
                  style={{ background: 'linear-gradient(90deg, rgba(99,102,241,0.5), transparent)' }} />
              </div>
              <h3 className="font-black tracking-tight"
                style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.4rem)', letterSpacing: '-0.04em', color: '#f1f5f9' }}>
                Fix it yourself{' '}
                <span style={{ color: '#94a3b8', fontWeight: 400 }}>or</span>{' '}
                <span style={{
                  background: 'linear-gradient(135deg, #6366F1, #a763f1)',
                  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                }}>
                  let AI do it all
                </span>
              </h3>
            </div>

            {/* Two-column fork */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

              {/* ── Left: DIY column ── */}
              <motion.div
                whileHover={{ y: -8, transition: { duration: 0.25 } }}
                className="relative rounded-3xl p-8 flex flex-col overflow-hidden shine"
                style={{
                  background: 'linear-gradient(145deg, rgba(52,211,153,0.1) 0%, rgba(3,4,12,0.99) 100%)',
                  border: '1.5px solid rgba(52,211,153,0.35)',
                  boxShadow: '0 0 100px rgba(52,211,153,0.12), 0 24px 80px rgba(0,0,0,0.65)',
                  backdropFilter: 'blur(40px)',
                  WebkitBackdropFilter: 'blur(40px)',
                }}
              >
                {/* Top accent */}
                <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-3xl"
                  style={{ background: 'linear-gradient(90deg, rgba(52,211,153,0.9), rgba(0,229,255,1), rgba(52,211,153,0.9))', boxShadow: '0 0 20px rgba(52,211,153,0.5)' }} />
                {/* Corner glow */}
                <div className="absolute top-0 right-0 w-64 h-64 rounded-full pointer-events-none"
                  style={{ background: 'radial-gradient(circle, rgba(52,211,153,0.15) 0%, transparent 70%)', transform: 'translate(30%, -30%)' }} />

                {/* Badge */}
                <div className="inline-flex items-center gap-2 mb-5 w-fit">
                  <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
                    style={{ background: 'rgba(52,211,153,0.15)', border: '1.5px solid rgba(52,211,153,0.4)', boxShadow: '0 0 28px rgba(52,211,153,0.3)' }}>
                    <Wrench size={18} style={{ color: '#34d399', filter: 'drop-shadow(0 0 8px rgba(52,211,153,0.9))' }} />
                  </div>
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest" style={{ color: '#34d399' }}>Fix It Yourself</p>
                    <p className="text-[11px]" style={{ color: 'rgba(148,163,184,0.5)' }}>Instant · Free · No account</p>
                  </div>
                </div>

                <h4 className="text-xl font-black mb-3 leading-tight" style={{ color: '#f1f5f9', letterSpacing: '-0.03em' }}>
                  Apply fixes in minutes<br />
                  <span style={{ color: '#34d399' }}>with AI-generated code</span>
                </h4>

                <p className="text-sm leading-relaxed mb-6" style={{ color: 'rgba(148,163,184,0.75)' }}>
                  Run a free audit, get a ranked list of issues, and apply each fix yourself using the exact code snippets above. No developer needed for most issues.
                </p>

                {/* Quick wins list */}
                <div className="flex flex-col gap-2.5 mb-7 flex-1">
                  {[
                    { text: 'Free Lighthouse audit in 30s–5 min', color: '#34d399' },
                    { text: 'AI-ranked fix list — highest impact first', color: '#34d399' },
                    { text: 'Copy-paste code snippets for every issue', color: '#34d399' },
                    { text: 'Step-by-step instructions, no jargon', color: '#34d399' },
                    { text: 'Works on any website or CMS', color: '#34d399' },
                    { text: 'No account, no credit card, ever', color: '#34d399' },
                  ].map(item => (
                    <div key={item.text} className="flex items-center gap-2.5 text-xs"
                      style={{ color: 'rgba(203,213,225,0.85)' }}>
                      <CheckCircle2 size={13} className="flex-shrink-0"
                        style={{ color: item.color, filter: `drop-shadow(0 0 6px ${item.color}80)` }} />
                      {item.text}
                    </div>
                  ))}
                </div>

                {/* Score gain preview */}
                <div className="rounded-2xl p-4 mb-6"
                  style={{ background: 'rgba(52,211,153,0.06)', border: '1px solid rgba(52,211,153,0.18)' }}>
                  <p className="text-[10px] font-black uppercase tracking-widest mb-3" style={{ color: 'rgba(52,211,153,0.6)' }}>
                    Typical score gains per fix
                  </p>
                  <div className="flex flex-col gap-2">
                    {QUICK_FIXES.slice(0, 4).map(fix => (
                      <div key={fix.id} className="flex items-center gap-3">
                        <span className="text-[10px] font-medium flex-1 truncate" style={{ color: 'rgba(148,163,184,0.7)' }}>
                          {fix.title}
                        </span>
                        <span className="text-[10px] font-black flex-shrink-0" style={{ color: fix.categoryColor }}>
                          {fix.gain}
                        </span>
                        <div className="w-16 flex-shrink-0">
                          <ScoreGainBar pts={fix.gainPts} color={fix.categoryColor} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* CTA */}
                <motion.a
                  href="#hero-input"
                  onClick={(e) => { e.preventDefault(); onAuditClick(); }}
                  whileHover={{ scale: 1.04, boxShadow: '0 0 80px rgba(52,211,153,0.6), 0 0 40px rgba(0,229,255,0.3)' }}
                  whileTap={{ scale: 0.97 }}
                  className="btn-shimmer-sweep inline-flex items-center justify-center gap-2.5 w-full py-4 rounded-2xl text-sm font-black text-white relative overflow-hidden"
                  style={{
                    background: 'linear-gradient(135deg, #059669 0%, #10b981 50%, #34d399 100%)',
                    boxShadow: '0 0 50px rgba(16,185,129,0.45), inset 0 1px 0 rgba(255,255,255,0.22)',
                    letterSpacing: '-0.02em',
                  }}
                >
                  <Zap size={15} fill="white" className="relative z-10" />
                  <span className="relative z-10">Get My Free AI Audit →</span>
                </motion.a>

                <p className="text-center text-[10px] mt-3" style={{ color: 'rgba(148,163,184,0.35)' }}>
                  100% free · No card · Real Lighthouse data · 30s–5 min
                </p>
              </motion.div>

              {/* ── Right: Managed Rebuild column ── */}
              <motion.div
                whileHover={{ y: -8, transition: { duration: 0.25 } }}
                className="relative rounded-3xl p-8 flex flex-col overflow-hidden shine"
                style={{
                  background: 'linear-gradient(145deg, rgba(99,102,241,0.16) 0%, rgba(3,4,12,0.99) 100%)',
                  border: '1.5px solid rgba(99,102,241,0.45)',
                  boxShadow: '0 0 140px rgba(99,102,241,0.22), 0 0 70px rgba(167,99,241,0.1), 0 24px 80px rgba(0,0,0,0.7)',
                  backdropFilter: 'blur(40px)',
                  WebkitBackdropFilter: 'blur(40px)',
                }}
              >
                {/* Top accent */}
                <div className="absolute top-0 left-0 right-0 h-0.5 rounded-t-3xl"
                  style={{ background: 'linear-gradient(90deg, rgba(99,102,241,0.9), rgba(0,229,255,1), rgba(167,99,241,0.9))', boxShadow: '0 0 24px rgba(99,102,241,0.6), 0 0 12px rgba(0,229,255,0.3)' }} />
                {/* Corner glow */}
                <div className="absolute top-0 right-0 w-72 h-72 rounded-full pointer-events-none"
                  style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.2) 0%, transparent 70%)', transform: 'translate(30%, -30%)' }} />
                <div className="absolute bottom-0 left-0 w-56 h-56 rounded-full pointer-events-none"
                  style={{ background: 'radial-gradient(circle, rgba(167,99,241,0.12) 0%, transparent 70%)', transform: 'translate(-30%, 30%)' }} />

                {/* Most Popular badge */}
                <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                  <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[11px] font-black text-white whitespace-nowrap"
                    style={{
                      background: 'linear-gradient(135deg, #6366F1, #a763f1)',
                      boxShadow: '0 0 28px rgba(99,102,241,0.7), 0 4px 16px rgba(0,0,0,0.5)',
                    }}>
                    <Star size={9} fill="white" />
                    Most Popular — Best Results
                  </span>
                </div>

                {/* Badge */}
                <div className="inline-flex items-center gap-2 mb-5 w-fit mt-3">
                  <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
                    style={{ background: 'rgba(99,102,241,0.18)', border: '1.5px solid rgba(99,102,241,0.45)', boxShadow: '0 0 32px rgba(99,102,241,0.35)' }}>
                    <Rocket size={18} style={{ color: '#818cf8', filter: 'drop-shadow(0 0 8px rgba(99,102,241,0.9))' }} />
                  </div>
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest" style={{ color: '#818cf8' }}>Full Managed Rebuild</p>
                    <p className="text-[11px]" style={{ color: 'rgba(148,163,184,0.5)' }}>Done-for-you · 3–5 days · Guaranteed</p>
                  </div>
                </div>

                <h4 className="text-xl font-black mb-3 leading-tight" style={{ color: '#f1f5f9', letterSpacing: '-0.03em' }}>
                  We rebuild your entire site<br />
                  <span style={{
                    background: 'linear-gradient(135deg, #818cf8, #c084fc)',
                    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                  }}>
                    targeting 90+ Lighthouse score
                  </span>
                </h4>

                <p className="text-sm leading-relaxed mb-6" style={{ color: 'rgba(148,163,184,0.75)' }}>
                  Skip the DIY grind. Our AI + engineer team rebuilds your entire site from scratch — modern stack, blazing fast, fully optimized. You approve the design, we handle everything else.
                </p>

                {/* Features list */}
                <div className="flex flex-col gap-2.5 mb-7 flex-1">
                  {MANAGED_FEATURES.map(f => (
                    <div key={f.text} className="flex items-center gap-2.5 text-xs"
                      style={{ color: f.highlight ? '#a5b4fc' : 'rgba(203,213,225,0.82)' }}>
                      <span className="flex-shrink-0" style={{ color: f.highlight ? '#818cf8' : '#6366F1', filter: f.highlight ? 'drop-shadow(0 0 6px rgba(99,102,241,0.8))' : 'none' }}>
                        {f.icon}
                      </span>
                      {f.text}
                    </div>
                  ))}
                </div>

                {/* Timeline strip */}
                <div className="rounded-2xl p-4 mb-6"
                  style={{ background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.2)' }}>
                  <p className="text-[10px] font-black uppercase tracking-widest mb-3" style={{ color: 'rgba(99,102,241,0.6)' }}>
                    What happens after you order
                  </p>
                  <div className="flex flex-col gap-2">
                    {[
                      { day: 'Day 1', text: 'Deep audit + design brief call', color: '#818cf8' },
                      { day: 'Day 2–3', text: 'AI rebuild + engineer review', color: '#a5b4fc' },
                      { day: 'Day 4', text: 'You review & approve design', color: '#c084fc' },
                      { day: 'Day 5', text: 'Live — 90+ score guaranteed', color: '#34d399' },
                    ].map(step => (
                      <div key={step.day} className="flex items-center gap-3">
                        <span className="text-[10px] font-black w-14 flex-shrink-0" style={{ color: step.color }}>
                          {step.day}
                        </span>
                        <ChevronRight size={9} style={{ color: 'rgba(148,163,184,0.3)', flexShrink: 0 }} />
                        <span className="text-[10px]" style={{ color: 'rgba(148,163,184,0.7)' }}>
                          {step.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Guarantee chip */}
                <div className="flex items-center gap-2 mb-5 px-3 py-2.5 rounded-xl"
                  style={{ background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.22)' }}>
                  <Shield size={13} style={{ color: '#10b981', filter: 'drop-shadow(0 0 6px rgba(16,185,129,0.8))', flexShrink: 0 }} />
                  <p className="text-[11px] leading-snug" style={{ color: '#6ee7b7' }}>
                    <strong>30-day guarantee (managed rebuild):</strong> +30 pts capped at a 90 score, or one free second pass. Terms apply.
                  </p>
                </div>

                {/* CTA */}
                <motion.button
                  onClick={onRebuildClick}
                  whileHover={{ scale: 1.04, boxShadow: '0 0 100px rgba(99,102,241,0.7), 0 0 50px rgba(0,229,255,0.3), 0 0 25px rgba(255,0,240,0.2)' }}
                  whileTap={{ scale: 0.97 }}
                  className="btn-glow-pulse btn-shimmer-sweep inline-flex items-center justify-center gap-2.5 w-full py-4 rounded-2xl text-sm font-black text-white relative overflow-hidden"
                  style={{
                    background: 'linear-gradient(135deg, #00b4d8 0%, #6366F1 55%, #a763f1 100%)',
                    boxShadow: '0 0 60px rgba(99,102,241,0.55), inset 0 1px 0 rgba(255,255,255,0.22)',
                    letterSpacing: '-0.02em',
                  }}
                >
                  <Rocket size={15} className="relative z-10" />
                  <span className="relative z-10">See Managed Rebuild Pricing →</span>
                </motion.button>

                <p className="text-center text-[10px] mt-3" style={{ color: 'rgba(148,163,184,0.35)' }}>
                  Results guaranteed · No lock-in · Cancel anytime
                </p>
              </motion.div>

            </div>
          </motion.div>

        </motion.div>
      </div>

      {/* Bottom neon divider */}
      <div className="absolute inset-x-0 bottom-0 h-px pointer-events-none"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.5), rgba(52,211,153,0.4), transparent)' }} />
    </section>
  );
}
