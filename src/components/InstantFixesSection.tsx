/**
 * InstantFixesSection — "Instant AI Fixes You Can Apply Today"
 *
 * Premium cyber-futuristic design:
 *  - Bold two-part heading: "Fix it yourself" vs "Let AI do it"
 *  - 12 real quick-win fixes with copy-paste code snippets
 *  - Expandable cards with severity glow, step-by-step, code blocks
 *  - Category filter tabs with active neon glow
 *  - Animated score-gain progress bar
 *  - "What Scanora finds" audit category intro strip
 *  - Dramatic DIY vs Done-For-You split CTA with social proof + guarantee
 */

import { useState, useCallback } from 'react';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import {
  Zap, Copy, Check, ChevronDown,
  AlertTriangle, XCircle, CheckCircle2, ArrowRight,
  Code2, Wrench, TrendingUp, Clock, Rocket,
  Shield, Globe, Gauge, MousePointer, Sparkles, Users,
} from 'lucide-react';

// ─── Animation variants ───────────────────────────────────────────────────────

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
};
const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07 } },
};

// ─── Types ────────────────────────────────────────────────────────────────────

type Severity = 'critical' | 'high' | 'medium';
type Category = 'All' | 'SEO' | 'Performance' | 'Accessibility' | 'Mobile' | 'Security' | 'Conversion';
type Difficulty = 'Easy' | 'Medium' | 'Hard';

interface Fix {
  id: string;
  severity: Severity;
  title: string;
  impact: string;
  scoreGain: number;
  timeToFix: string;
  difficulty: Difficulty;
  category: Exclude<Category, 'All'>;
  why: string;
  snippet: { lang: string; label: string; code: string } | null;
  steps: string[];
}

// ─── "What Scanora finds" intro strip data ─────────────────────────────────────

const AUDIT_CATEGORIES = [
  { label: 'SEO Issues',        count: '23+', color: '#34d399', icon: <Globe size={13} /> },
  { label: 'Performance Gaps',  count: '18+', color: '#f59e0b', icon: <Gauge size={13} /> },
  { label: 'Accessibility Fails', count: '14+', color: '#60a5fa', icon: <Shield size={13} /> },
  { label: 'Mobile Problems',   count: '11+', color: '#c084fc', icon: <Wrench size={13} /> },
  { label: 'Security Risks',    count: '8+',  color: '#f87171', icon: <CheckCircle2 size={13} /> },
  { label: 'Conversion Killers', count: '9+', color: '#f1ee63', icon: <MousePointer size={13} /> },
];

// ─── Fix data — 12 quick wins ─────────────────────────────────────────────────

const FIXES: Fix[] = [
  {
    id: 'meta-desc',
    severity: 'critical',
    title: 'Missing meta description',
    impact: '+12 SEO pts',
    scoreGain: 12,
    timeToFix: '2 min',
    difficulty: 'Easy',
    category: 'SEO',
    why: 'Google uses meta descriptions as the snippet in search results. Missing one means Google writes its own — usually badly — hurting click-through rates by up to 30%.',
    snippet: {
      lang: 'html',
      label: 'Add inside <head>',
      code: `<meta name="description"
  content="Your 150-char description here.
  Include your main keyword naturally." />`,
    },
    steps: [
      "Open your page's HTML <head> section",
      'Paste the snippet, replacing the placeholder with your real description',
      'Keep it under 160 characters and include your primary keyword',
      'Every page needs a unique description — duplicates hurt rankings',
    ],
  },
  {
    id: 'title-tag',
    severity: 'critical',
    title: 'Title tag missing or too long',
    impact: '+10 SEO pts',
    scoreGain: 10,
    timeToFix: '2 min',
    difficulty: 'Easy',
    category: 'SEO',
    why: 'The <title> tag is the single most important on-page SEO element. Google truncates titles over 60 characters in search results, cutting off your keyword.',
    snippet: {
      lang: 'html',
      label: 'Optimised <title> pattern',
      code: `<!-- ❌ Too long / missing keyword -->
<title>Welcome to our website - Home Page</title>

<!-- ✅ Keyword-first, under 60 chars -->
<title>Plumber in Austin TX | Fast 24/7 Service</title>

<!-- Pattern: Primary Keyword | Brand Name -->`,
    },
    steps: [
      'Find the <title> tag inside your HTML <head>',
      'Put your primary keyword first, then your brand name',
      'Keep it under 60 characters to avoid truncation in search results',
      'Make every page title unique — duplicate titles hurt rankings',
    ],
  },
  {
    id: 'render-blocking',
    severity: 'critical',
    title: 'Render-blocking JavaScript',
    impact: '+18 Perf pts',
    scoreGain: 18,
    timeToFix: '5 min',
    difficulty: 'Easy',
    category: 'Performance',
    why: 'Scripts without defer/async block the browser from painting your page. Every 100ms delay costs ~1% in conversions. This is usually the single biggest quick win.',
    snippet: {
      lang: 'html',
      label: 'Add defer or async to <script> tags',
      code: `<!-- ❌ Before — blocks first paint -->
<script src="/app.js"></script>

<!-- ✅ Your own scripts — use defer (preserves order) -->
<script src="/app.js" defer></script>

<!-- ✅ Third-party widgets (analytics, chat) — use async -->
<script src="/analytics.js" async></script>`,
    },
    steps: [
      'Find all <script> tags in your HTML <head>',
      'Add defer to your own scripts (preserves execution order)',
      'Add async to independent third-party scripts',
      'Never add defer/async to inline scripts — move them to external files first',
    ],
  },
  {
    id: 'image-compression',
    severity: 'high',
    title: 'Uncompressed images slowing load',
    impact: '+9 Perf pts',
    scoreGain: 9,
    timeToFix: '10 min',
    difficulty: 'Easy',
    category: 'Performance',
    why: 'Images are the #1 cause of slow pages. Switching to WebP cuts file size by 30–50% with no visible quality loss. Adding lazy loading defers off-screen images entirely.',
    snippet: {
      lang: 'html',
      label: 'WebP + lazy loading pattern',
      code: `<!-- ✅ WebP with JPEG fallback + lazy load -->
<picture>
  <source srcset="/hero.webp" type="image/webp" />
  <img src="/hero.jpg" alt="Hero image"
       width="1200" height="630"
       loading="lazy" decoding="async" />
</picture>

<!-- ✅ LCP image: eager + high priority (above fold only) -->
<img src="/hero.webp" alt="Hero"
     fetchpriority="high" loading="eager"
     width="1200" height="630" />`,
    },
    steps: [
      'Convert images to WebP using Squoosh.app (free, browser-based)',
      'Target < 200 KB for hero images, < 80 KB for thumbnails',
      'Add width and height attributes to every img to prevent layout shift',
      'Use loading="lazy" on all below-the-fold images',
      'Use fetchpriority="high" on your largest above-the-fold image only',
    ],
  },
  {
    id: 'viewport-meta',
    severity: 'high',
    title: 'Missing mobile viewport meta tag',
    impact: '+8 Mobile pts',
    scoreGain: 8,
    timeToFix: '1 min',
    difficulty: 'Easy',
    category: 'Mobile',
    why: 'Without this tag, mobile browsers render your page at desktop width and scale it down — making text tiny and buttons impossible to tap. Google penalises non-mobile-friendly pages.',
    snippet: {
      lang: 'html',
      label: 'One-line fix — add to <head>',
      code: `<!-- ✅ Required for responsive layout on mobile -->
<meta name="viewport"
  content="width=device-width, initial-scale=1" />

<!-- Verify: Chrome DevTools → Toggle device toolbar
     (Ctrl+Shift+M / Cmd+Shift+M) -->`,
    },
    steps: [
      'Open your HTML file and find the <head> section',
      'Paste the viewport meta tag — just one line',
      'Test in Chrome DevTools with device toolbar toggled on',
      'Check that text is readable and buttons are tappable without zooming',
    ],
  },
  {
    id: 'alt-text',
    severity: 'high',
    title: 'Images missing alt text',
    impact: '+7 A11y pts',
    scoreGain: 7,
    timeToFix: '5 min',
    difficulty: 'Easy',
    category: 'Accessibility',
    why: 'Alt text is read by screen readers for visually impaired users and indexed by Google for image search. Missing alt text fails WCAG 2.1 and hurts both SEO and accessibility scores.',
    snippet: {
      lang: 'html',
      label: 'Alt text patterns',
      code: `<!-- ❌ Missing alt — fails accessibility audit -->
<img src="/team-photo.jpg" />

<!-- ✅ Descriptive alt for meaningful images -->
<img src="/team-photo.jpg"
     alt="Scanora team at our Austin office, 2025" />

<!-- ✅ Empty alt for purely decorative images -->
<img src="/divider-line.png" alt="" role="presentation" />`,
    },
    steps: [
      'Search your HTML for <img tags without alt attributes',
      'Add descriptive alt text to every meaningful image',
      'Use alt="" for purely decorative images (icons, dividers)',
      'Keep alt text under 125 characters and describe what the image shows',
    ],
  },
  {
    id: 'color-contrast',
    severity: 'high',
    title: 'Low color contrast failing WCAG',
    impact: '+8 A11y pts',
    scoreGain: 8,
    timeToFix: '8 min',
    difficulty: 'Easy',
    category: 'Accessibility',
    why: 'Text with insufficient contrast is unreadable for 300M+ people with visual impairments. WCAG 2.1 requires 4.5:1 ratio for normal text — failing this tanks your accessibility score and excludes users.',
    snippet: {
      lang: 'css',
      label: 'WCAG-compliant contrast fixes',
      code: `/* ❌ Fails WCAG — ratio ~2.5:1 */
.body-text {
  color: #9ca3af;       /* light gray */
  background: #ffffff;  /* white */
}

/* ✅ Passes WCAG AA — ratio 4.6:1 */
.body-text {
  color: #4b5563;       /* darker gray */
  background: #ffffff;
}

/* ✅ Check ratios free at: webaim.org/resources/contrastchecker */
/* ✅ Chrome DevTools → Inspect → Accessibility → Contrast ratio */`,
    },
    steps: [
      'Open Chrome DevTools and inspect any text element',
      'Click the color swatch → check the contrast ratio shown',
      'Aim for 4.5:1 minimum for body text, 3:1 for large headings',
      'Use WebAIM Contrast Checker (free) to test color pairs before applying',
      'Darken light gray text on white backgrounds — most common failure',
    ],
  },
  {
    id: 'cta-copy',
    severity: 'medium',
    title: 'Weak CTA copy killing conversions',
    impact: '+15% CVR',
    scoreGain: 6,
    timeToFix: '5 min',
    difficulty: 'Easy',
    category: 'Conversion',
    why: 'Generic CTAs like "Submit" or "Click Here" convert 40–60% worse than action-specific, benefit-led copy. This is the highest-ROI change you can make in under 5 minutes — no code required.',
    snippet: {
      lang: 'html',
      label: 'High-converting CTA patterns',
      code: `<!-- ❌ Weak — generic, no benefit, no urgency -->
<button>Submit</button>
<button>Click Here</button>
<button>Learn More</button>

<!-- ✅ Strong — action verb + specific benefit -->
<button>Get My Free Audit →</button>
<button>Start Free Trial — No Card Needed</button>
<button>See My Score in 20 Seconds</button>

<!-- ✅ Formula: [Action Verb] + [Specific Benefit] + [Friction Reducer] -->`,
    },
    steps: [
      'Find every button and CTA link on your page',
      'Replace generic words (Submit, Click, Learn) with action verbs (Get, Start, See)',
      'Add the specific benefit the user receives (not what they do)',
      'Add a friction reducer where relevant: "No card needed", "Free", "Instant"',
      'Test two versions with a simple A/B tool like Google Optimize (free)',
    ],
  },
  {
    id: 'schema-markup',
    severity: 'high',
    title: 'No structured data (Schema.org)',
    impact: '+11 SEO pts',
    scoreGain: 11,
    timeToFix: '10 min',
    difficulty: 'Medium',
    category: 'SEO',
    why: 'Schema markup tells Google exactly what your page is about — business, product, FAQ, review. Pages with schema get rich snippets (stars, prices, FAQs) in search results, boosting CTR by 20–30% with zero ranking change.',
    snippet: {
      lang: 'html',
      label: 'LocalBusiness schema — add before </body>',
      code: `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "name": "Your Business Name",
  "url": "https://yourdomain.com",
  "telephone": "+1-555-000-0000",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "123 Main St",
    "addressLocality": "Austin",
    "addressRegion": "TX",
    "postalCode": "78701"
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.9",
    "reviewCount": "127"
  }
}
</script>`,
    },
    steps: [
      'Choose the right schema type: LocalBusiness, Product, Article, FAQ, or Review',
      'Fill in the JSON-LD template with your real data',
      'Paste it inside a <script type="application/ld+json"> tag before </body>',
      'Validate at schema.org/validator — fix any errors shown',
      'Submit your URL in Google Search Console → URL Inspection to trigger re-crawl',
    ],
  },
  {
    id: 'font-display',
    severity: 'high',
    title: 'Fonts blocking render (FOIT)',
    impact: '+8 Perf pts',
    scoreGain: 8,
    timeToFix: '3 min',
    difficulty: 'Easy',
    category: 'Performance',
    why: 'Without font-display: swap, browsers hide all text until custom fonts load — causing a Flash of Invisible Text (FOIT). Users see a blank page for 1–3 seconds. Swap shows system fonts instantly, then swaps in your custom font.',
    snippet: {
      lang: 'css',
      label: 'Add font-display: swap to @font-face',
      code: `/* ❌ Before — text invisible until font loads */
@font-face {
  font-family: 'MyFont';
  src: url('/fonts/myfont.woff2') format('woff2');
}

/* ✅ After — text visible immediately */
@font-face {
  font-family: 'MyFont';
  src: url('/fonts/myfont.woff2') format('woff2');
  font-display: swap;  /* ← add this one line */
}

/* ✅ Google Fonts: append &display=swap to the URL */
/* https://fonts.googleapis.com/css2?family=Inter&display=swap */`,
    },
    steps: [
      'Find all @font-face declarations in your CSS',
      'Add font-display: swap to each one',
      'For Google Fonts, append &display=swap to the font URL',
      'For self-hosted fonts, also add <link rel="preload"> for the woff2 file in <head>',
      'Test with Lighthouse — CLS and FCP scores should improve',
    ],
  },
  {
    id: 'open-graph',
    severity: 'medium',
    title: 'Missing Open Graph / social preview tags',
    impact: '+6 SEO pts',
    scoreGain: 6,
    timeToFix: '5 min',
    difficulty: 'Easy',
    category: 'SEO',
    why: 'When someone shares your page on LinkedIn, Twitter, or Facebook without OG tags, the preview shows a blank card with no image or description. Adding OG tags takes 5 minutes and dramatically increases click-through from social shares.',
    snippet: {
      lang: 'html',
      label: 'Complete OG + Twitter card tags',
      code: `<!-- Add inside <head> -->

<!-- Open Graph (Facebook, LinkedIn, WhatsApp) -->
<meta property="og:title"       content="Your Page Title" />
<meta property="og:description" content="150-char description" />
<meta property="og:image"       content="https://yourdomain.com/og-image.jpg" />
<meta property="og:url"         content="https://yourdomain.com/this-page" />
<meta property="og:type"        content="website" />

<!-- Twitter / X Card -->
<meta name="twitter:card"        content="summary_large_image" />
<meta name="twitter:title"       content="Your Page Title" />
<meta name="twitter:description" content="150-char description" />
<meta name="twitter:image"       content="https://yourdomain.com/og-image.jpg" />

<!-- OG image: 1200×630px, < 1 MB, JPG or PNG -->`,
    },
    steps: [
      'Create a 1200×630px OG image (use Canva free tier)',
      'Upload it to your server and note the full URL',
      'Paste the OG + Twitter meta tags into your <head>',
      'Test at developers.facebook.com/tools/debug and cards-dev.twitter.com/validator',
      'Every page should have unique og:title, og:description, and og:image',
    ],
  },
  {
    id: 'https-redirect',
    severity: 'critical',
    title: 'HTTP → HTTPS redirect missing',
    impact: '+9 SEO pts',
    scoreGain: 9,
    timeToFix: '5 min',
    difficulty: 'Easy',
    category: 'Security',
    why: 'Google marks HTTP pages as "Not Secure" and ranks HTTPS sites higher. If your site loads on both http:// and https://, you have duplicate content and split link equity. A 301 redirect fixes both in minutes.',
    snippet: {
      lang: 'apache',
      label: '.htaccess redirect (Apache) or Nginx config',
      code: `# ✅ Apache — add to .htaccess in site root
RewriteEngine On
RewriteCond %{HTTPS} off
RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

# ✅ Nginx — add inside server {} block
server {
  listen 80;
  server_name yourdomain.com www.yourdomain.com;
  return 301 https://$host$request_uri;
}

# ✅ Verify: curl -I http://yourdomain.com
# Should return: HTTP/1.1 301 Moved Permanently
# Location: https://yourdomain.com/`,
    },
    steps: [
      'Check if your host already provides HTTPS (most do — check your dashboard)',
      'Enable SSL/TLS in your hosting control panel if not already active',
      'Add the redirect rule to .htaccess (Apache) or nginx.conf (Nginx)',
      'Test: visit http://yourdomain.com — it should redirect to https://',
      'Submit your HTTPS URL in Google Search Console as the canonical version',
    ],
  },
];

// ─── Category config ──────────────────────────────────────────────────────────

const CATEGORIES: { id: Category; label: string; icon: React.ReactNode; color: string; bg: string }[] = [
  { id: 'All',           label: 'All Fixes',     icon: <Zap size={11} />,           color: '#a5b4fc', bg: 'rgba(165,180,252,0.1)' },
  { id: 'SEO',           label: 'SEO',            icon: <Globe size={11} />,          color: '#34d399', bg: 'rgba(52,211,153,0.1)'  },
  { id: 'Performance',   label: 'Performance',    icon: <Gauge size={11} />,          color: '#f59e0b', bg: 'rgba(245,158,11,0.1)'  },
  { id: 'Accessibility', label: 'Accessibility',  icon: <Shield size={11} />,         color: '#60a5fa', bg: 'rgba(96,165,250,0.1)'  },
  { id: 'Mobile',        label: 'Mobile',         icon: <Wrench size={11} />,         color: '#c084fc', bg: 'rgba(192,132,252,0.1)' },
  { id: 'Security',      label: 'Security',       icon: <CheckCircle2 size={11} />,   color: '#f87171', bg: 'rgba(248,113,113,0.1)' },
  { id: 'Conversion',    label: 'Conversion',     icon: <MousePointer size={11} />,   color: '#f1ee63', bg: 'rgba(241,238,99,0.1)'  },
];

const SEVERITY_CONFIG: Record<Severity, { label: string; color: string; bg: string; border: string; icon: React.ReactNode }> = {
  critical: { label: 'Critical', color: '#f87171', bg: 'rgba(248,113,113,0.1)',  border: 'rgba(248,113,113,0.25)', icon: <XCircle size={11} /> },
  high:     { label: 'High',     color: '#fb923c', bg: 'rgba(251,146,60,0.1)',   border: 'rgba(251,146,60,0.25)',  icon: <AlertTriangle size={11} /> },
  medium:   { label: 'Medium',   color: '#facc15', bg: 'rgba(250,204,21,0.1)',   border: 'rgba(250,204,21,0.25)',  icon: <AlertTriangle size={11} /> },
};

const DIFFICULTY_COLOR: Record<Difficulty, string> = {
  Easy:   '#34d399',
  Medium: '#f59e0b',
  Hard:   '#f87171',
};

const TOTAL_POSSIBLE = FIXES.reduce((s, f) => s + f.scoreGain, 0);

// ─── CopyButton ───────────────────────────────────────────────────────────────

function CopyButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = useCallback(() => {
    const done = () => { setCopied(true); setTimeout(() => setCopied(false), 2200); };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).then(done).catch(() => {
        // Fallback for browsers without clipboard API
        try {
          const el = document.createElement('textarea');
          el.value = code;
          el.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
          document.body.appendChild(el);
          el.select();
          document.execCommand('copy');
          document.body.removeChild(el);
          done();
        } catch { /* silent */ }
      });
    } else {
      try {
        const el = document.createElement('textarea');
        el.value = code;
        el.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        done();
      } catch { /* silent */ }
    }
  }, [code]);
  return (
    <button
      onClick={copy}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all duration-200"
      style={{
        background: copied ? 'rgba(52,211,153,0.15)' : 'rgba(255,255,255,0.06)',
        border: `1px solid ${copied ? 'rgba(52,211,153,0.4)' : 'rgba(255,255,255,0.1)'}`,
        color: copied ? '#34d399' : 'rgba(148,163,184,0.8)',
        boxShadow: copied ? '0 0 12px rgba(52,211,153,0.2)' : 'none',
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        {copied ? (
          <motion.span key="check" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.7, opacity: 0 }}
            transition={{ duration: 0.15 }} className="flex items-center gap-1.5">
            <Check size={11} /> Copied!
          </motion.span>
        ) : (
          <motion.span key="copy" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.7, opacity: 0 }}
            transition={{ duration: 0.15 }} className="flex items-center gap-1.5">
            <Copy size={11} /> Copy
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

// ─── FixCard ──────────────────────────────────────────────────────────────────

function FixCard({ fix, checked, onToggle }: { fix: Fix; checked: boolean; onToggle: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const sev = SEVERITY_CONFIG[fix.severity];
  const catCfg = CATEGORIES.find(c => c.id === fix.category);
  const catColor = catCfg?.color ?? '#a5b4fc';
  const catBg    = catCfg?.bg    ?? 'rgba(165,180,252,0.1)';

  return (
    <motion.div
      layout
      variants={fadeUp}
      className="rounded-2xl overflow-hidden relative"
      style={{
        background: checked
          ? 'rgba(52,211,153,0.04)'
          : 'rgba(7,9,22,0.88)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        border: `1px solid ${checked ? 'rgba(52,211,153,0.28)' : expanded ? `${sev.color}35` : 'rgba(255,255,255,0.08)'}`,
        boxShadow: checked
          ? '0 0 40px rgba(52,211,153,0.1), 0 8px 32px rgba(0,0,0,0.35)'
          : expanded
            ? `0 0 50px ${sev.color}14, 0 12px 48px rgba(0,0,0,0.45)`
            : '0 4px 24px rgba(0,0,0,0.3)',
        transition: 'background 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease',
      }}
    >
      {/* Severity accent line at top */}
      <div className="absolute top-0 left-0 right-0 h-px pointer-events-none"
        style={{ background: `linear-gradient(90deg, transparent, ${sev.color}70, transparent)`, opacity: expanded ? 1 : 0.5, transition: 'opacity 0.3s ease' }} />

      {/* ── Card header ── */}
      <div
        className="flex items-start gap-4 p-5 cursor-pointer select-none"
        onClick={() => setExpanded(e => !e)}
      >
        {/* Neon checkbox */}
        <button
          onClick={e => { e.stopPropagation(); onToggle(fix.id); }}
          className="mt-0.5 w-5 h-5 rounded-md flex-shrink-0 flex items-center justify-center transition-all duration-200"
          style={{
            background: checked ? '#34d399' : 'rgba(255,255,255,0.05)',
            border: `1.5px solid ${checked ? '#34d399' : 'rgba(255,255,255,0.15)'}`,
            boxShadow: checked ? '0 0 16px rgba(52,211,153,0.5)' : 'none',
          }}
          aria-label={checked ? 'Mark as not done' : 'Mark as done'}
        >
          {checked && <Check size={11} color="#000" strokeWidth={3} />}
        </button>

        {/* Main content */}
        <div className="flex-1 min-w-0">
          {/* Badges row */}
          <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold"
              style={{ background: sev.bg, color: sev.color, border: `1px solid ${sev.border}`, boxShadow: `0 0 8px ${sev.color}25` }}>
              {sev.icon}{sev.label}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold"
              style={{ background: catBg, color: catColor, border: `1px solid ${catColor}30` }}>
              {fix.category}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold"
              style={{ background: 'rgba(99,102,241,0.12)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.25)', boxShadow: '0 0 8px rgba(99,102,241,0.15)' }}>
              <TrendingUp size={9} />{fix.impact}
            </span>
          </div>

          <h3
            className="text-sm font-bold leading-snug mb-2"
            style={{
              color: checked ? 'rgba(148,163,184,0.4)' : '#f1f5f9',
              textDecoration: checked ? 'line-through' : 'none',
              transition: 'color 0.3s ease',
              letterSpacing: '-0.01em',
            }}
          >
            {fix.title}
          </h3>

          <div className="flex items-center gap-3 flex-wrap">
            <span className="flex items-center gap-1 text-[11px]" style={{ color: 'rgba(148,163,184,0.5)' }}>
              <Clock size={10} />{fix.timeToFix}
            </span>
            <span className="text-[11px] font-semibold" style={{ color: DIFFICULTY_COLOR[fix.difficulty] }}>
              {fix.difficulty}
            </span>
            {fix.snippet && (
              <span className="flex items-center gap-1 text-[11px]" style={{ color: 'rgba(148,163,184,0.4)' }}>
                <Code2 size={10} />Code snippet
              </span>
            )}
          </div>
        </div>

        {/* Expand chevron */}
        <motion.div
          animate={{ rotate: expanded ? 180 : 0 }}
          transition={{ duration: 0.22 }}
          className="flex-shrink-0 mt-1 w-7 h-7 rounded-lg flex items-center justify-center"
          style={{
            background: expanded ? `${sev.color}14` : 'rgba(255,255,255,0.04)',
            border: `1px solid ${expanded ? `${sev.color}35` : 'rgba(255,255,255,0.07)'}`,
            color: expanded ? sev.color : 'rgba(148,163,184,0.35)',
            transition: 'background 0.2s ease, border-color 0.2s ease, color 0.2s ease',
          }}
        >
          <ChevronDown size={14} />
        </motion.div>
      </div>

      {/* ── Expanded content ── */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="expanded"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' as const }}
            style={{ overflow: 'hidden' }}
          >
            <div className="px-5 pb-6 space-y-5" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>

              {/* Why it matters */}
              <div className="pt-4 px-4 py-3 rounded-xl"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
                <p className="text-xs leading-relaxed" style={{ color: 'rgba(148,163,184,0.75)' }}>
                  <span className="font-semibold" style={{ color: '#a5b4fc' }}>Why it matters: </span>
                  {fix.why}
                </p>
              </div>

              {/* Code snippet */}
              {fix.snippet && (
                <div className="rounded-xl overflow-hidden"
                  style={{ border: '1px solid rgba(99,102,241,0.22)', boxShadow: '0 0 28px rgba(99,102,241,0.07)' }}>
                  {/* Code header bar */}
                  <div className="flex items-center justify-between px-4 py-2.5"
                    style={{ background: 'rgba(5,6,18,0.97)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <div className="flex items-center gap-3">
                      <div className="flex gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#f87171', boxShadow: '0 0 4px #f87171' }} />
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#facc15', boxShadow: '0 0 4px #facc15' }} />
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#34d399', boxShadow: '0 0 4px #34d399' }} />
                      </div>
                      <span className="text-[11px] font-mono" style={{ color: 'rgba(148,163,184,0.5)' }}>
                        {fix.snippet.label}
                      </span>
                    </div>
                    <CopyButton code={fix.snippet.code} />
                  </div>
                  {/* Code body */}
                  <pre
                    className="p-4 text-[12px] leading-relaxed overflow-x-auto font-mono"
                    style={{
                      background: 'rgba(3,4,14,0.98)',
                      color: '#a5b4fc',
                      margin: 0,
                      textShadow: '0 0 8px rgba(165,180,252,0.2)',
                    }}
                  >
                    <code>{fix.snippet.code}</code>
                  </pre>
                </div>
              )}

              {/* Steps */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] mb-3"
                  style={{ color: 'rgba(148,163,184,0.35)' }}>
                  Step-by-step
                </p>
                <ol className="space-y-2.5">
                  {fix.steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-3 text-xs" style={{ color: 'rgba(148,163,184,0.75)' }}>
                      <span className="flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold mt-0.5"
                        style={{ background: 'rgba(99,102,241,0.15)', color: '#a5b4fc',
                          border: '1px solid rgba(99,102,241,0.25)', boxShadow: '0 0 8px rgba(99,102,241,0.1)' }}>
                        {i + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              {/* Mark done CTA */}
              {!checked && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onToggle(fix.id)}
                  className="flex items-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-xl transition-all duration-200"
                  style={{
                    background: 'rgba(52,211,153,0.08)',
                    border: '1px solid rgba(52,211,153,0.25)',
                    color: '#34d399',
                    boxShadow: '0 0 16px rgba(52,211,153,0.08)',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(52,211,153,0.16)'; e.currentTarget.style.boxShadow = '0 0 24px rgba(52,211,153,0.2)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'rgba(52,211,153,0.08)'; e.currentTarget.style.boxShadow = '0 0 16px rgba(52,211,153,0.08)'; }}
                >
                  <Check size={12} /> Mark as fixed
                </motion.button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── DIY vs DFY split CTA ─────────────────────────────────────────────────────

function SplitCTA({ onAuditClick }: { onAuditClick: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.6, ease: 'easeOut' as const }}
      className="relative rounded-3xl overflow-hidden"
      style={{
        border: '1px solid rgba(99,102,241,0.3)',
        boxShadow: '0 0 160px rgba(99,102,241,0.14), 0 0 80px rgba(52,211,153,0.06), 0 48px 120px rgba(0,0,0,0.7)',
      }}
    >
      {/* Top neon accent line — green-indigo-purple */}
      <div className="absolute top-0 left-0 right-0 h-0.5 pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, rgba(52,211,153,0.9), rgba(99,102,241,1), rgba(167,99,241,0.9))',
          boxShadow: '0 0 32px rgba(99,102,241,0.8), 0 0 16px rgba(52,211,153,0.5)',
        }} />
      {/* Glow bloom under top line */}
      <div className="absolute top-0 left-0 right-0 h-24 pointer-events-none"
        style={{ background: 'linear-gradient(180deg, rgba(99,102,241,0.1) 0%, transparent 100%)' }} />

      {/* ── Header — "Choose Your Path" ── */}
      <div className="px-8 pt-12 pb-8 text-center relative overflow-hidden"
        style={{ background: 'rgba(2,3,12,0.99)', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        {/* Ambient glow */}
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 70% 100% at 50% 110%, rgba(99,102,241,0.1) 0%, transparent 70%)' }} />

        <div className="relative z-10">
          {/* "Choose your path" label */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-6"
            style={{
              background: 'rgba(99,102,241,0.08)',
              border: '1px solid rgba(99,102,241,0.25)',
              boxShadow: '0 0 30px rgba(99,102,241,0.1)',
            }}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#6366F1', boxShadow: '0 0 8px rgba(99,102,241,1)' }} />
            <span className="text-[10px] font-black uppercase tracking-[0.18em]" style={{ color: '#a5b4fc' }}>
              Choose your path
            </span>
          </div>

          <h3 className="font-black tracking-tight mb-4"
            style={{ fontSize: 'clamp(1.6rem, 3.5vw, 2.4rem)', letterSpacing: '-0.045em', color: '#f1f5f9', lineHeight: 1.1 }}>
            Fix it yourself in minutes
            <br />
            <span style={{
              background: 'linear-gradient(135deg, #6366F1 0%, #a763f1 60%, #ff00f0 100%)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
              filter: 'drop-shadow(0 0 30px rgba(99,102,241,0.5))',
            }}>
              or let AI do everything
            </span>
          </h3>

          <p className="text-sm max-w-lg mx-auto leading-relaxed mb-6" style={{ color: 'rgba(148,163,184,0.6)', lineHeight: 1.8 }}>
            Many critical issues can be fixed with a copy-paste snippet in under 5 minutes.{' '}
            <span style={{ color: 'rgba(165,180,252,0.8)', fontWeight: 600 }}>
              For complete overhauls — Core Web Vitals, architecture, SEO — our managed rebuild handles everything.
            </span>
          </p>

          {/* Social proof micro-strip */}
          <div className="flex flex-wrap items-center justify-center gap-5">
            {[
              { val: 'From $499', label: 'managed rebuild · live now', color: '#34d399' },
              { val: '30s–5m', label: 'real Lighthouse audit', color: '#a5b4fc' },
              { val: '48h', label: 'managed turnaround', color: '#f59e0b' },
            ].map(s => (
              <div key={s.label} className="flex items-center gap-1.5">
                <span className="text-sm font-black tabular-nums" style={{ color: s.color, textShadow: `0 0 20px ${s.color}80` }}>{s.val}</span>
                <span className="text-xs" style={{ color: 'rgba(148,163,184,0.35)' }}>{s.label}</span>
              </div>
            ))}
          </div>

          {/* Visual fork divider */}
          <div className="flex items-center gap-4 mt-8 max-w-sm mx-auto">
            <div className="flex-1 h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.5))' }} />
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-full"
                style={{ color: '#34d399', background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.2)' }}>
                DIY
              </span>
              <span className="text-xs font-black" style={{ color: 'rgba(148,163,184,0.2)' }}>vs</span>
              <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-full"
                style={{ color: '#a5b4fc', background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.25)' }}>
                Done-For-You
              </span>
            </div>
            <div className="flex-1 h-px" style={{ background: 'linear-gradient(90deg, rgba(99,102,241,0.5), transparent)' }} />
          </div>
        </div>
      </div>

      {/* ── Two-column split ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 relative">
        {/* Vertical divider — desktop only */}
        <div className="hidden md:block absolute top-0 bottom-0 left-1/2 w-px pointer-events-none"
          style={{ background: 'linear-gradient(180deg, rgba(52,211,153,0.4) 0%, rgba(99,102,241,0.5) 50%, rgba(167,99,241,0.4) 100%)' }} />
        <div className="hidden md:block absolute top-0 bottom-0 left-1/2 w-10 -translate-x-1/2 pointer-events-none"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.05), transparent)' }} />

        {/* ── DIY side ── */}
        <div className="relative p-8 overflow-hidden"
          style={{ background: 'linear-gradient(145deg, rgba(2,8,16,0.99) 0%, rgba(4,10,20,0.98) 100%)' }}>
          {/* Corner glows — green */}
          <div className="absolute top-0 left-0 w-80 h-80 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(52,211,153,0.14) 0%, transparent 70%)', transform: 'translate(-40%, -40%)' }} />
          <div className="absolute bottom-0 right-0 w-56 h-56 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(52,211,153,0.07) 0%, transparent 70%)', transform: 'translate(35%, 35%)' }} />

          <div className="relative z-10">
            {/* Mode badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-5"
              style={{ background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.25)', boxShadow: '0 0 20px rgba(52,211,153,0.08)' }}>
              <Wrench size={11} style={{ color: '#34d399' }} />
              <span className="text-[10px] font-black uppercase tracking-wider" style={{ color: '#34d399' }}>
                DIY — Free forever
              </span>
            </div>

            <h4 className="text-xl font-black mb-2 leading-snug" style={{ color: '#f1f5f9', letterSpacing: '-0.03em' }}>
              Fix critical issues yourself
            </h4>
            <p className="text-xs leading-relaxed mb-5" style={{ color: 'rgba(148,163,184,0.6)', lineHeight: 1.75 }}>
              Use the copy-paste snippets above to knock out quick wins in minutes. Every fix includes step-by-step instructions — no developer needed.
            </p>

            {/* What you get */}
            <div className="space-y-2.5 mb-5">
              {[
                { text: 'Copy-paste code for every issue', highlight: false },
                { text: 'Step-by-step instructions included', highlight: false },
                { text: 'Works on any platform or CMS', highlight: false },
                { text: 'AI explains why each fix matters', highlight: false },
                { text: 'Completely free — no account needed', highlight: true },
              ].map(item => (
                <div key={item.text} className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ background: item.highlight ? 'rgba(52,211,153,0.15)' : 'rgba(52,211,153,0.08)', border: `1px solid ${item.highlight ? 'rgba(52,211,153,0.4)' : 'rgba(52,211,153,0.15)'}` }}>
                    <CheckCircle2 size={9} style={{ color: '#34d399' }} />
                  </div>
                  <span className="text-xs" style={{ color: item.highlight ? '#6ee7b7' : 'rgba(148,163,184,0.7)', fontWeight: item.highlight ? 700 : 400 }}>
                    {item.text}
                  </span>
                </div>
              ))}
            </div>

            {/* Limitation callout */}
            <div className="p-3.5 rounded-xl mb-6 relative overflow-hidden"
              style={{ background: 'rgba(245,158,11,0.04)', border: '1px solid rgba(245,158,11,0.18)' }}>
              <div className="absolute top-0 left-0 right-0 h-px"
                style={{ background: 'linear-gradient(90deg, rgba(245,158,11,0.4), transparent)' }} />
              <p className="text-[11px] leading-relaxed" style={{ color: 'rgba(245,158,11,0.75)' }}>
                <span className="font-bold">Good to know:</span> DIY fixes address individual issues fast. Deep problems — Core Web Vitals, server config, JS bloat, code architecture — need a full rebuild to truly resolve.
              </p>
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={onAuditClick}
              className="flex items-center gap-2 text-sm font-bold px-6 py-3.5 rounded-xl w-full justify-center"
              style={{
                background: 'rgba(52,211,153,0.08)',
                border: '1px solid rgba(52,211,153,0.3)',
                color: '#34d399',
                boxShadow: '0 0 24px rgba(52,211,153,0.1)',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'rgba(52,211,153,0.15)';
                e.currentTarget.style.boxShadow = '0 0 40px rgba(52,211,153,0.28)';
                e.currentTarget.style.borderColor = 'rgba(52,211,153,0.5)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'rgba(52,211,153,0.08)';
                e.currentTarget.style.boxShadow = '0 0 24px rgba(52,211,153,0.1)';
                e.currentTarget.style.borderColor = 'rgba(52,211,153,0.3)';
              }}
            >
              <Zap size={13} fill="#34d399" />
              Get my free audit — start fixing now
              <ArrowRight size={13} />
            </motion.button>

            <p className="text-center text-[10px] mt-2.5" style={{ color: 'rgba(148,163,184,0.3)' }}>
              No signup · no card · results in 30s–5 min
            </p>
          </div>
        </div>

        {/* ── Done-For-You side ── */}
        <div className="relative p-8 overflow-hidden"
          style={{ background: 'linear-gradient(145deg, rgba(8,8,28,0.99) 0%, rgba(6,6,22,0.99) 100%)' }}>
          {/* Ambient glow — indigo-purple */}
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse 90% 80% at 65% 25%, rgba(99,102,241,0.2) 0%, transparent 70%)' }} />
          <div className="absolute top-0 right-0 w-80 h-80 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(167,99,241,0.2) 0%, transparent 70%)', transform: 'translate(40%, -40%)' }} />
          <div className="absolute bottom-0 left-0 w-56 h-56 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.1) 0%, transparent 70%)', transform: 'translate(-35%, 35%)' }} />

          {/* Popular badge */}
          <div className="absolute top-5 right-5">
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black"
              style={{
                background: 'rgba(99,102,241,0.18)',
                border: '1px solid rgba(99,102,241,0.45)',
                color: '#a5b4fc',
                boxShadow: '0 0 20px rgba(99,102,241,0.3)',
              }}>
              <Sparkles size={9} /> Most popular
            </span>
          </div>

          <div className="relative z-10">
            {/* Mode badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-5"
              style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.35)', boxShadow: '0 0 20px rgba(99,102,241,0.1)' }}>
              <Rocket size={11} style={{ color: '#a5b4fc' }} />
              <span className="text-[10px] font-black uppercase tracking-wider" style={{ color: '#a5b4fc' }}>
                Done-For-You — Managed rebuild
              </span>
            </div>

            <h4 className="text-xl font-black mb-2 leading-snug" style={{ color: '#f1f5f9', letterSpacing: '-0.03em' }}>
              Full AI rebuild — we fix everything
            </h4>
            <p className="text-xs leading-relaxed mb-5" style={{ color: 'rgba(148,163,184,0.6)', lineHeight: 1.75 }}>
              Not just the quick wins — every single issue. Core Web Vitals, SEO architecture, accessibility, mobile UX, conversion rate. Guaranteed 30-point score lift or we redo it free (managed rebuild plans only).
            </p>

            {/* What you get */}
            <div className="space-y-2.5 mb-5">
              {[
                { text: 'Every issue fixed — not just surface wins', highlight: false },
                { text: 'Core Web Vitals fully optimised', highlight: false },
                { text: 'SEO + Performance + Accessibility + UX', highlight: false },
                { text: 'Mobile-first rebuild with real device testing', highlight: false },
                { text: '+30 pts score lift — guaranteed or free redo (managed rebuild only)', highlight: true },
              ].map(item => (
                <div key={item.text} className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0"
                    style={{ background: item.highlight ? 'rgba(99,102,241,0.2)' : 'rgba(99,102,241,0.1)', border: `1px solid ${item.highlight ? 'rgba(165,180,252,0.45)' : 'rgba(99,102,241,0.25)'}` }}>
                    <CheckCircle2 size={9} style={{ color: item.highlight ? '#a5b4fc' : '#6366F1' }} />
                  </div>
                  <span className="text-xs" style={{ color: item.highlight ? '#a5b4fc' : 'rgba(148,163,184,0.7)', fontWeight: item.highlight ? 700 : 400 }}>
                    {item.text}
                  </span>
                </div>
              ))}
            </div>

            {/* Pricing teaser */}
            <div className="p-4 rounded-xl mb-6 relative overflow-hidden"
              style={{ background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.22)' }}>
              <div className="absolute top-0 left-0 right-0 h-px"
                style={{ background: 'linear-gradient(90deg, rgba(99,102,241,0.5), rgba(167,99,241,0.4), transparent)' }} />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider mb-0.5" style={{ color: 'rgba(165,180,252,0.45)' }}>Pricing</p>
                  <p className="font-black" style={{ color: '#a5b4fc', letterSpacing: '-0.04em', fontSize: '1.25rem' }}>
                    From $499
                    <span className="text-xs font-semibold ml-2" style={{ color: 'rgba(148,163,184,0.55)' }}>· book today</span>
                  </p>
                </div>
                <div className="text-right space-y-0.5">
                  <p className="text-[10px] font-semibold" style={{ color: 'rgba(165,180,252,0.5)' }}>No dev needed</p>
                  <p className="text-[10px] font-semibold" style={{ color: 'rgba(165,180,252,0.5)' }}>Results in 48h</p>
                  <p className="text-[10px] font-semibold" style={{ color: 'rgba(52,211,153,0.6)' }}>30-day guarantee</p>
                </div>
              </div>
            </div>

            {/* Testimonial micro-quote */}
            <div className="p-3.5 rounded-xl mb-5 relative overflow-hidden"
              style={{ background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.15)' }}>
              <p className="text-[11px] leading-relaxed italic mb-1.5" style={{ color: 'rgba(148,163,184,0.65)' }}>
                "Went from 41 to 94 in 48 hours. I'd been trying to fix it myself for months."
              </p>
              <p className="text-[10px] font-bold" style={{ color: 'rgba(165,180,252,0.5)' }}>
                — Marcus T., e-commerce founder
              </p>
            </div>

            <motion.a
              href="/pricing"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="flex items-center justify-center gap-2 text-sm font-black px-6 py-3.5 rounded-xl w-full relative overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, #6366F1 0%, #a763f1 100%)',
                color: '#fff',
                boxShadow: '0 0 0 1px rgba(255,255,255,0.12) inset, 0 8px 40px rgba(99,102,241,0.6)',
                transition: 'box-shadow 0.22s ease',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 0 0 1px rgba(255,255,255,0.18) inset, 0 12px 60px rgba(99,102,241,0.8), 0 0 80px rgba(167,99,241,0.4)';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 0 0 1px rgba(255,255,255,0.12) inset, 0 8px 40px rgba(99,102,241,0.6)';
              }}
            >
              {/* Shimmer sweep */}
              <span className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.2) 50%, transparent 65%)',
                  backgroundSize: '200% 100%',
                  animation: 'btn-shimmer 2.4s ease-in-out infinite',
                }} />
              <Rocket size={13} className="relative z-10" />
              <span className="relative z-10">See full rebuild plans →</span>
            </motion.a>

            <p className="text-center text-[10px] mt-2.5" style={{ color: 'rgba(148,163,184,0.3)' }}>
              30-day guarantee · cancel anytime · no dev needed
            </p>
          </div>
        </div>
      </div>

      {/* ── Bottom trust strip ── */}
      <div className="px-8 py-6 relative overflow-hidden"
        style={{ background: 'rgba(1,2,10,0.99)', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        {/* Neon top line */}
        <div className="absolute top-0 left-0 right-0 h-px pointer-events-none"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.3), rgba(99,102,241,0.4), rgba(167,99,241,0.3), transparent)' }} />
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 60% 100% at 50% 0%, rgba(99,102,241,0.06) 0%, transparent 70%)' }} />
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          {[
            { icon: <Shield size={11} />,      text: '+30 pt score lift guaranteed',  color: '#a5b4fc' },
            { icon: <Zap size={11} />,          text: 'Avg. 18-second audit',          color: '#34d399' },
            { icon: <CheckCircle2 size={11} />, text: 'Managed rebuild from $499',     color: '#f59e0b' },
            { icon: <Users size={11} />,        text: 'No developer required',         color: '#60a5fa' },
            { icon: <Clock size={11} />,        text: 'Results in 48h',                color: '#c084fc' },
          ].map(item => (
            <div key={item.text} className="flex items-center gap-1.5 text-[11px] font-medium"
              style={{ color: 'rgba(148,163,184,0.45)' }}>
              <span style={{ color: item.color, filter: `drop-shadow(0 0 6px ${item.color}80)` }}>{item.icon}</span>
              {item.text}
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Quick Wins at a Glance — 6 scannable tiles ──────────────────────────────

const GLANCE_WINS = [
  {
    icon: <Globe size={15} />,
    color: '#34d399',
    category: 'SEO',
    title: 'Add meta description',
    gain: '+12 pts',
    time: '2 min',
    snippet: `<meta name="description" content="Your 155-char description here.">`,
  },
  {
    icon: <Gauge size={15} />,
    color: '#f59e0b',
    category: 'Performance',
    title: 'Enable image lazy loading',
    gain: '+9 pts',
    time: '1 min',
    snippet: `<img src="photo.jpg" loading="lazy" alt="...">`,
  },
  {
    icon: <Shield size={15} />,
    color: '#60a5fa',
    category: 'Accessibility',
    title: 'Add alt text to images',
    gain: '+8 pts',
    time: '5 min',
    snippet: `<img src="hero.jpg" alt="Team working in modern office">`,
  },
  {
    icon: <Zap size={15} />,
    color: '#a5b4fc',
    category: 'Performance',
    title: 'Preconnect to Google Fonts',
    gain: '+7 pts',
    time: '1 min',
    snippet: `<link rel="preconnect" href="https://fonts.googleapis.com">`,
  },
  {
    icon: <CheckCircle2 size={15} />,
    color: '#f87171',
    category: 'Security',
    title: 'Add HTTPS redirect',
    gain: '+6 pts',
    time: '3 min',
    snippet: `Redirect 301 / https://www.yoursite.com/`,
  },
  {
    icon: <MousePointer size={15} />,
    color: '#f1ee63',
    category: 'Conversion',
    title: 'Fix CTA button contrast',
    gain: '+5 pts',
    time: '2 min',
    snippet: `button { background: #6366F1; color: #fff; font-weight: 700; }`,
  },
];

function GlanceWinCard({ win, index }: { win: typeof GLANCE_WINS[0]; index: number }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(win.snippet).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ y: -6, boxShadow: `0 0 80px ${win.color}22, 0 0 40px ${win.color}10, 0 20px 60px rgba(0,0,0,0.6)` }}
      className="relative rounded-2xl p-5 flex flex-col gap-3 group cursor-default overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, rgba(4,5,14,0.97) 0%, rgba(6,7,20,0.94) 100%)',
        border: `1px solid ${win.color}28`,
        boxShadow: `0 0 30px ${win.color}08, 0 8px 32px rgba(0,0,0,0.5)`,
        transition: 'box-shadow 0.25s ease',
      }}
    >
      {/* Top accent line */}
      <div className="absolute top-0 left-0 right-0 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${win.color}aa, transparent)` }} />
      {/* Corner glow on hover */}
      <div className="absolute top-0 right-0 w-40 h-40 rounded-full pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{ background: `radial-gradient(circle, ${win.color}18 0%, transparent 70%)`, transform: 'translate(30%, -30%)' }} />

      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: `${win.color}14`, border: `1px solid ${win.color}35`, color: win.color, boxShadow: `0 0 20px ${win.color}20` }}>
            {win.icon}
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: `${win.color}bb` }}>
              {win.category}
            </span>
            <h4 className="text-xs font-bold leading-snug" style={{ color: '#e2e8f0', letterSpacing: '-0.01em' }}>
              {win.title}
            </h4>
          </div>
        </div>
        {/* Score gain badge */}
        <span className="flex-shrink-0 text-[11px] font-black px-2.5 py-1 rounded-full tabular-nums"
          style={{ background: `${win.color}14`, border: `1px solid ${win.color}35`, color: win.color, boxShadow: `0 0 16px ${win.color}18` }}>
          {win.gain}
        </span>
      </div>

      {/* Code snippet — dark terminal */}
      <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${win.color}20` }}>
        <div className="flex items-center justify-between px-3 py-2"
          style={{ background: 'rgba(3,4,14,0.99)', borderBottom: `1px solid ${win.color}14` }}>
          <div className="flex gap-1.5">
            <div className="w-2 h-2 rounded-full" style={{ background: '#f87171', opacity: 0.7 }} />
            <div className="w-2 h-2 rounded-full" style={{ background: '#facc15', opacity: 0.7 }} />
            <div className="w-2 h-2 rounded-full" style={{ background: '#34d399', opacity: 0.7 }} />
          </div>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md transition-all duration-150"
            style={{
              background: copied ? `${win.color}18` : 'rgba(255,255,255,0.04)',
              border: `1px solid ${copied ? `${win.color}40` : 'rgba(255,255,255,0.08)'}`,
              color: copied ? win.color : 'rgba(148,163,184,0.5)',
            }}
          >
            {copied ? <Check size={9} /> : <Copy size={9} />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
        <pre className="px-3 py-2.5 text-[10px] leading-relaxed overflow-x-auto font-mono m-0"
          style={{ background: 'rgba(2,3,12,0.99)', color: `${win.color}cc`, textShadow: `0 0 8px ${win.color}30` }}>
          <code>{win.snippet}</code>
        </pre>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 text-[10px]" style={{ color: 'rgba(148,163,184,0.4)' }}>
          <Clock size={9} />{win.time} to fix
        </span>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
          style={{ background: 'rgba(52,211,153,0.06)', border: '1px solid rgba(52,211,153,0.15)', color: '#34d399' }}>
          Free · No signup
        </span>
      </div>

      {/* Hover index number — decorative */}
      <div className="absolute bottom-3 right-4 text-[40px] font-black pointer-events-none select-none opacity-0 group-hover:opacity-100 transition-opacity duration-500"
        style={{ color: `${win.color}08`, lineHeight: 1, letterSpacing: '-0.05em' }}>
        {String(index + 1).padStart(2, '0')}
      </div>
    </motion.div>
  );
}

function QuickWinsGlance() {
  return (
    <motion.div
      variants={stagger}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-40px' }}
      className="mb-14"
    >
      {/* Section label */}
      <motion.div variants={fadeUp} className="flex items-center gap-3 mb-6">
        <div className="h-px flex-1" style={{ background: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.3))' }} />
        <span className="text-[10px] font-black uppercase tracking-[0.18em] px-3 py-1.5 rounded-full"
          style={{
            color: '#34d399',
            background: 'rgba(52,211,153,0.07)',
            border: '1px solid rgba(52,211,153,0.2)',
          }}>
          6 Quick Wins at a Glance
        </span>
        <div className="h-px flex-1" style={{ background: 'linear-gradient(90deg, rgba(52,211,153,0.3), transparent)' }} />
      </motion.div>

      {/* 6 tiles — 2 cols on mobile, 3 on desktop */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {GLANCE_WINS.map((win, i) => (
          <GlanceWinCard key={win.title} win={win} index={i} />
        ))}
      </div>

      {/* "See all 12" nudge */}
      <motion.div variants={fadeUp} className="text-center">
        <p className="text-xs" style={{ color: 'rgba(148,163,184,0.35)' }}>
          ↓ Expand any card below for the full step-by-step guide + complete code snippet
        </p>
      </motion.div>
    </motion.div>
  );
}



export default function InstantFixesSection({ onAuditClick }: { onAuditClick: () => void }) {
  const [activeCategory, setActiveCategory] = useState<Category>('All');
  const [checked, setChecked] = useState<Set<string>>(new Set());

  const toggleFix = useCallback((id: string) => {
    setChecked(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const filtered = activeCategory === 'All'
    ? FIXES
    : FIXES.filter(f => f.category === activeCategory);

  const checkedGain = FIXES
    .filter(f => checked.has(f.id))
    .reduce((s, f) => s + f.scoreGain, 0);

  const progressPct = Math.round((checkedGain / TOTAL_POSSIBLE) * 100);

  return (
    <section
      id="instant-fixes"
      className="py-28 relative overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #010208 0%, #030412 50%, #010208 100%)' }}
    >
      {/* Top neon divider — cyan-green-indigo */}
      <div className="absolute inset-x-0 top-0 h-px pointer-events-none"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.6), rgba(99,102,241,0.8), rgba(0,229,255,0.5), transparent)' }} />
      <div className="absolute inset-x-0 top-0 h-20 pointer-events-none"
        style={{ background: 'linear-gradient(180deg, rgba(52,211,153,0.07) 0%, transparent 100%)' }} />

      {/* Ambient radial glows — deeper + magenta accent */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Top center — green-indigo bloom */}
        <div style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)',
          width: 1400, height: 800,
          background: 'radial-gradient(ellipse, rgba(52,211,153,0.13) 0%, rgba(99,102,241,0.1) 40%, transparent 70%)',
          filter: 'blur(80px)', borderRadius: '50%' }} />
        {/* Bottom right — purple */}
        <div style={{ position: 'absolute', bottom: '5%', right: '3%',
          width: 700, height: 600,
          background: 'radial-gradient(ellipse, rgba(167,99,241,0.1) 0%, transparent 70%)',
          filter: 'blur(70px)', borderRadius: '50%' }} />
        {/* Left — cyan */}
        <div style={{ position: 'absolute', top: '35%', left: '2%',
          width: 500, height: 500,
          background: 'radial-gradient(ellipse, rgba(0,229,255,0.07) 0%, transparent 70%)',
          filter: 'blur(60px)', borderRadius: '50%' }} />
        {/* Magenta accent — bottom left */}
        <div style={{ position: 'absolute', bottom: '20%', left: '10%',
          width: 400, height: 400,
          background: 'radial-gradient(ellipse, rgba(255,0,240,0.05) 0%, transparent 70%)',
          filter: 'blur(60px)', borderRadius: '50%' }} />
      </div>

      {/* Cyber grid overlay */}
      <div className="absolute inset-0 cyber-grid-bg opacity-20 pointer-events-none" />

      <div className="container mx-auto max-w-4xl px-4 relative z-10">

        {/* ── Section header ── */}
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          className="text-center mb-14"
        >
          {/* Label pill */}
          <motion.div variants={fadeUp}>
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black mb-7"
              style={{
                background: 'rgba(52,211,153,0.1)',
                border: '1px solid rgba(52,211,153,0.35)',
                color: '#34d399',
                boxShadow: '0 0 40px rgba(52,211,153,0.18), 0 0 80px rgba(52,211,153,0.06)',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}>
              <Zap size={11} fill="currentColor" />
              Fix in minutes — no developer needed · 100% free
            </span>
          </motion.div>

          {/* Main headline — bigger, more dramatic */}
          <motion.h2
            variants={fadeUp}
            className="font-black tracking-tight leading-tight mb-6"
            style={{ fontSize: 'clamp(2.2rem, 5.5vw, 4rem)', letterSpacing: '-0.05em', color: '#f1f5f9' }}
          >
            Instant AI Fixes{' '}
            <br className="hidden sm:block" />
            <span style={{
              background: 'linear-gradient(135deg, #34d399 0%, #60a5fa 45%, #a5b4fc 100%)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
              filter: 'drop-shadow(0 0 40px rgba(52,211,153,0.4))',
            }}>
              You Can Apply Today
            </span>
          </motion.h2>

          {/* Sub-headline — clear promise */}
          <motion.p
            variants={fadeUp}
            className="text-lg max-w-2xl mx-auto leading-relaxed mb-4"
            style={{ color: 'rgba(203,213,225,0.8)', lineHeight: 1.75 }}
          >
            Paste your URL. Get a real Lighthouse audit. Then{' '}
            <span style={{ color: '#e2e8f0', fontWeight: 800 }}>copy-paste the exact code fix</span>
            {' '}for each issue — or hand it all to our team for a guaranteed +30 pt lift.
          </motion.p>

          {/* Value prop sub-line */}
          <motion.p
            variants={fadeUp}
            className="text-sm max-w-xl mx-auto mb-10"
            style={{ color: 'rgba(148,163,184,0.45)' }}
          >
            12 proven quick wins · copy-paste code for every fix · avg. +78 pts total score gain
          </motion.p>

          {/* ── Path chooser — two-lane visual ── */}
          <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-stretch gap-3 max-w-2xl mx-auto mb-10">
            {/* DIY lane */}
            <div className="flex-1 flex items-center gap-3 px-5 py-4 rounded-2xl text-left"
              style={{
                background: 'linear-gradient(135deg, rgba(52,211,153,0.08) 0%, rgba(52,211,153,0.04) 100%)',
                border: '1px solid rgba(52,211,153,0.3)',
                boxShadow: '0 0 40px rgba(52,211,153,0.08)',
              }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(52,211,153,0.15)', border: '1px solid rgba(52,211,153,0.3)' }}>
                <Wrench size={16} style={{ color: '#34d399' }} />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-wider mb-0.5" style={{ color: '#34d399' }}>
                  DIY — Free forever
                </p>
                <p className="text-xs leading-snug" style={{ color: 'rgba(148,163,184,0.6)' }}>
                  Copy-paste snippets. Fix in minutes. No account.
                </p>
              </div>
            </div>
            {/* VS divider */}
            <div className="flex items-center justify-center">
              <span className="text-xs font-black px-3 py-1 rounded-full"
                style={{ color: 'rgba(148,163,184,0.3)', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                or
              </span>
            </div>
            {/* Done-For-You lane */}
            <div className="flex-1 flex items-center gap-3 px-5 py-4 rounded-2xl text-left"
              style={{
                background: 'linear-gradient(135deg, rgba(99,102,241,0.1) 0%, rgba(167,99,241,0.06) 100%)',
                border: '1px solid rgba(99,102,241,0.3)',
                boxShadow: '0 0 40px rgba(99,102,241,0.08)',
              }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)' }}>
                <Sparkles size={16} style={{ color: '#a5b4fc' }} />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-wider mb-0.5" style={{ color: '#a5b4fc' }}>
                  Done-For-You — Managed Rebuild
                </p>
                <p className="text-xs leading-snug" style={{ color: 'rgba(148,163,184,0.6)' }}>
                  We fix everything. +30 pt lift guaranteed.
                </p>
              </div>
            </div>
          </motion.div>

          {/* ── "What Scanora finds" intro strip ── */}
          <motion.div variants={fadeUp} className="mb-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] mb-3" style={{ color: 'rgba(148,163,184,0.3)' }}>
              What Scanora scans for
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {AUDIT_CATEGORIES.map(cat => (
                <div key={cat.label}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
                  style={{
                    background: `${cat.color}0a`,
                    border: `1px solid ${cat.color}28`,
                    color: cat.color,
                    boxShadow: `0 0 16px ${cat.color}0a`,
                  }}>
                  {cat.icon}
                  <span style={{ color: 'rgba(148,163,184,0.6)', fontWeight: 400 }}>{cat.label}</span>
                  <span className="font-black tabular-nums" style={{ color: cat.color }}>{cat.count}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Quick stats row */}
          <motion.div variants={fadeUp} className="flex flex-wrap items-center justify-center gap-3 mt-2">
            {[
              { val: '12', label: 'quick wins', color: '#34d399' },
              { val: `${TOTAL_POSSIBLE} pts`, label: 'total score gain', color: '#a5b4fc' },
              { val: '< 45 min', label: 'to fix all 12', color: '#f59e0b' },
              { val: '100%', label: 'free to apply', color: '#60a5fa' },
            ].map(s => (
              <div key={s.label} className="flex items-center gap-2 px-4 py-2 rounded-xl"
                style={{ background: `${s.color}0a`, border: `1px solid ${s.color}28`, boxShadow: `0 0 20px ${s.color}08` }}>
                <span className="text-base font-black tabular-nums" style={{ color: s.color, textShadow: `0 0 24px ${s.color}66` }}>
                  {s.val}
                </span>
                <span className="text-xs" style={{ color: 'rgba(148,163,184,0.5)' }}>{s.label}</span>
              </div>
            ))}
          </motion.div>
        </motion.div>

        {/* ── 6 Quick Wins at a Glance ── scannable preview strip ── */}
        <QuickWinsGlance />

        {/* ── Animated progress bar (appears when fixes checked) ── */}
        <AnimatePresence>
          {checked.size > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.3, ease: 'easeOut' as const }}
              className="mb-8 p-5 rounded-2xl relative overflow-hidden"
              style={{
                background: 'rgba(52,211,153,0.05)',
                border: '1px solid rgba(52,211,153,0.22)',
                boxShadow: '0 0 40px rgba(52,211,153,0.07)',
              }}
            >
              {/* Top accent */}
              <div className="absolute top-0 left-0 right-0 h-px"
                style={{ background: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.6), transparent)' }} />

              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                    style={{ background: 'rgba(52,211,153,0.15)', border: '1px solid rgba(52,211,153,0.3)' }}>
                    <Rocket size={14} style={{ color: '#34d399' }} />
                  </div>
                  <div>
                    <span className="text-sm font-bold block" style={{ color: '#34d399' }}>
                      {checked.size} fix{checked.size > 1 ? 'es' : ''} applied
                    </span>
                    <span className="text-[11px]" style={{ color: 'rgba(148,163,184,0.5)' }}>
                      Keep going — you're on a roll
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xl font-bold tabular-nums block"
                    style={{ color: '#f1f5f9', letterSpacing: '-0.04em', textShadow: '0 0 20px rgba(52,211,153,0.3)' }}>
                    +{checkedGain} pts
                  </span>
                  <span className="text-[11px]" style={{ color: 'rgba(148,163,184,0.4)' }}>potential gain</span>
                </div>
              </div>

              {/* Neon progress bar */}
              <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                <motion.div
                  className="h-full rounded-full relative overflow-hidden"
                  style={{ background: 'linear-gradient(90deg, #34d399, #60a5fa, #a5b4fc)' }}
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' as const }}
                >
                  <div className="absolute inset-0"
                    style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)',
                      animation: 'shimmer-x 1.8s ease-in-out infinite' }} />
                </motion.div>
              </div>
              <p className="text-[11px] mt-2" style={{ color: 'rgba(148,163,184,0.4)' }}>
                {progressPct}% of total possible score gain from self-fixable issues
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Category filter tabs ── */}
        <div className="flex flex-wrap gap-2 mb-7">
          {CATEGORIES.map(cat => {
            const isActive = activeCategory === cat.id;
            const count = cat.id === 'All' ? FIXES.length : FIXES.filter(f => f.category === cat.id).length;
            return (
              <motion.button
                key={cat.id}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setActiveCategory(cat.id)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-200"
                style={{
                  background: isActive ? cat.bg : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${isActive ? `${cat.color}50` : 'rgba(255,255,255,0.08)'}`,
                  color: isActive ? cat.color : 'rgba(148,163,184,0.55)',
                  boxShadow: isActive ? `0 0 20px ${cat.color}20, 0 4px 16px rgba(0,0,0,0.2)` : 'none',
                }}
              >
                {cat.icon}
                {cat.label}
                <span className="ml-0.5 text-[10px] opacity-60 tabular-nums">{count}</span>
              </motion.button>
            );
          })}
        </div>

        {/* ── Fix cards ── */}
        <motion.div
          key={activeCategory}
          variants={stagger}
          initial="hidden"
          animate="visible"
          className="space-y-3 mb-14"
        >
          {filtered.map(fix => (
            <FixCard
              key={fix.id}
              fix={fix}
              checked={checked.has(fix.id)}
              onToggle={toggleFix}
            />
          ))}
        </motion.div>

        {/* ── DIY vs Done-For-You split CTA ── */}
        <SplitCTA onAuditClick={onAuditClick} />

      </div>
    </section>
  );
}
