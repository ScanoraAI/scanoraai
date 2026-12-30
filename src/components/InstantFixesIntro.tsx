/**
 * InstantFixesIntro — Prominent two-path section that sits above InstantFixesSection.
 *
 * Shows:
 *  1. Bold headline: "Fix Many Critical Issues Yourself in Minutes"
 *  2. 8 concrete DIY fix examples in a scannable grid (icon + title + time + score gain)
 *  3. Clear visual separator: "OR — Full Managed AI Rebuild (Done-For-You)"
 *  4. Done-For-You value prop with what's included, timeline, guarantee
 *  5. Dual CTA: "Start fixing free →" | "See managed rebuild →"
 */

import { useState } from 'react';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import {
  Zap, Wrench, Rocket, ArrowRight, Clock, TrendingUp,
  CheckCircle2, Shield, Globe, Gauge, Smartphone, Code2,
  MousePointer, Lock, Sparkles, Star, Users, Timer,
  ChevronDown, Copy, Check,
} from 'lucide-react';

// ─── Animation variants ───────────────────────────────────────────────────────
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' as const } },
};
const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

// ─── 8 concrete DIY fix examples ─────────────────────────────────────────────
const DIY_FIXES = [
  {
    id: 'meta-desc',
    icon: <Globe size={16} />,
    category: 'SEO',
    title: 'Add a meta description',
    why: 'Google writes its own snippet when yours is missing — usually badly. A 160-char description with your keyword can lift click-through by 20–30%.',
    time: '2 min',
    gain: '+12 SEO pts',
    difficulty: 'Easy',
    color: '#34d399',
    snippet: `<meta name="description"\n  content="Your 150-char description here.\n  Include your main keyword naturally." />`,
    steps: [
      'Open your page HTML and find the <head> section',
      'Paste the snippet, replacing the placeholder text',
      'Keep it under 160 characters with your primary keyword',
    ],
  },
  {
    id: 'render-blocking',
    icon: <Gauge size={16} />,
    category: 'Performance',
    title: 'Defer render-blocking scripts',
    why: 'Scripts without defer/async block the browser from painting your page. Every 100ms delay costs ~1% in conversions. Usually the single biggest quick win.',
    time: '5 min',
    gain: '+18 Perf pts',
    difficulty: 'Easy',
    color: '#f59e0b',
    snippet: `<!-- ✅ Your scripts — use defer (preserves order) -->\n<script src="/app.js" defer></script>\n\n<!-- ✅ Third-party widgets — use async -->\n<script src="/analytics.js" async></script>`,
    steps: [
      'Find all <script> tags in your HTML <head>',
      'Add defer to your own scripts',
      'Add async to independent third-party scripts',
    ],
  },
  {
    id: 'image-webp',
    icon: <Gauge size={16} />,
    category: 'Performance',
    title: 'Convert images to WebP + lazy load',
    why: 'Images are the #1 cause of slow pages. WebP cuts file size 30–50% with no visible quality loss. Lazy loading defers off-screen images entirely.',
    time: '10 min',
    gain: '+9 Perf pts',
    difficulty: 'Easy',
    color: '#f59e0b',
    snippet: `<picture>\n  <source srcset="/hero.webp" type="image/webp" />\n  <img src="/hero.jpg" alt="Hero"\n       loading="lazy" decoding="async"\n       width="1200" height="630" />\n</picture>`,
    steps: [
      'Convert images at Squoosh.app (free, browser-based)',
      'Target < 200 KB for heroes, < 80 KB for thumbnails',
      'Add loading="lazy" on all below-the-fold images',
    ],
  },
  {
    id: 'alt-text',
    icon: <Shield size={16} />,
    category: 'Accessibility',
    title: 'Add alt text to all images',
    why: 'Alt text is read by screen readers for 300M+ visually impaired users and indexed by Google for image search. Missing it fails WCAG 2.1 and hurts both SEO and accessibility scores.',
    time: '5 min',
    gain: '+7 A11y pts',
    difficulty: 'Easy',
    color: '#60a5fa',
    snippet: `<!-- ✅ Descriptive alt for meaningful images -->\n<img src="/team.jpg"\n     alt="Scanora team at Austin office, 2025" />\n\n<!-- ✅ Empty alt for decorative images -->\n<img src="/divider.png" alt="" role="presentation" />`,
    steps: [
      'Search your HTML for <img tags without alt attributes',
      'Add descriptive alt text to every meaningful image',
      'Use alt="" for purely decorative images',
    ],
  },
  {
    id: 'viewport',
    icon: <Smartphone size={16} />,
    category: 'Mobile',
    title: 'Fix missing viewport meta tag',
    why: 'Without this tag, mobile browsers render your page at desktop width and scale it down — making text tiny and buttons impossible to tap. Google penalises non-mobile-friendly pages.',
    time: '1 min',
    gain: '+8 Mobile pts',
    difficulty: 'Easy',
    color: '#c084fc',
    snippet: `<!-- ✅ One line — add to <head> -->\n<meta name="viewport"\n  content="width=device-width, initial-scale=1" />`,
    steps: [
      'Find the <head> section in your HTML',
      'Paste the viewport meta tag — just one line',
      'Test in Chrome DevTools with device toolbar (Ctrl+Shift+M)',
    ],
  },
  {
    id: 'cta-copy',
    icon: <MousePointer size={16} />,
    category: 'Conversion',
    title: 'Rewrite weak CTA copy',
    why: 'Generic CTAs like "Submit" or "Click Here" convert 40–60% worse than action-specific, benefit-led copy. Highest-ROI change you can make in under 5 minutes — no code required.',
    time: '5 min',
    gain: '+15% CVR',
    difficulty: 'Easy',
    color: '#f1ee63',
    snippet: `<!-- ❌ Weak — generic, no benefit -->\n<button>Submit</button>\n\n<!-- ✅ Strong — action + benefit + friction reducer -->\n<button>Get My Free Audit →</button>\n<button>Start Free — No Card Needed</button>`,
    steps: [
      'Find every button and CTA link on your page',
      'Replace generic words with action verbs (Get, Start, See)',
      'Add the specific benefit + a friction reducer ("Free", "Instant")',
    ],
  },
  {
    id: 'open-graph',
    icon: <Globe size={16} />,
    category: 'SEO',
    title: 'Add Open Graph social preview tags',
    why: 'Without OG tags, sharing your page on LinkedIn or Twitter shows a blank card. Adding them takes 5 minutes and dramatically increases click-through from social shares.',
    time: '5 min',
    gain: '+6 SEO pts',
    difficulty: 'Easy',
    color: '#34d399',
    snippet: `<!-- Add inside <head> -->\n<meta property="og:title" content="Your Title" />\n<meta property="og:description" content="150-char desc" />\n<meta property="og:image" content="https://yourdomain.com/og.jpg" />\n<meta property="og:type" content="website" />`,
    steps: [
      'Create a 1200×630px OG image (Canva free tier)',
      'Paste the OG meta tags into your <head>',
      'Test at developers.facebook.com/tools/debug',
    ],
  },
  {
    id: 'https',
    icon: <Lock size={16} />,
    category: 'Security',
    title: 'Force HTTPS with 301 redirect',
    why: 'Google marks HTTP pages as "Not Secure" and ranks HTTPS sites higher. If your site loads on both http:// and https://, you have duplicate content and split link equity.',
    time: '5 min',
    gain: '+9 SEO pts',
    difficulty: 'Easy',
    color: '#f87171',
    snippet: `# Apache — add to .htaccess\nRewriteEngine On\nRewriteCond %{HTTPS} off\nRewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]\n\n# Nginx — inside server {} block\nreturn 301 https://$host$request_uri;`,
    steps: [
      'Enable SSL/TLS in your hosting control panel',
      'Add the redirect rule to .htaccess or nginx.conf',
      'Test: visit http://yourdomain.com — should redirect to https://',
    ],
  },
] as const;

// ─── DFY features list ────────────────────────────────────────────────────────
const DFY_FEATURES = [
  { text: 'Every issue fixed — not just surface quick wins', highlight: false },
  { text: 'Core Web Vitals fully optimised (LCP, CLS, INP)', highlight: false },
  { text: 'SEO architecture, schema markup, canonical URLs', highlight: false },
  { text: 'Accessibility WCAG 2.1 AA compliance', highlight: false },
  { text: 'Mobile-first rebuild with real device testing', highlight: false },
  { text: '+30 pts score lift, capped at 90 — or one free second pass (managed rebuild only)', highlight: true },
];

// ─── CopyButton ───────────────────────────────────────────────────────────────
function CopyBtn({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(code).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-md transition-all duration-150"
      style={{
        background: copied ? 'rgba(52,211,153,0.15)' : 'rgba(255,255,255,0.05)',
        border: `1px solid ${copied ? 'rgba(52,211,153,0.4)' : 'rgba(255,255,255,0.1)'}`,
        color: copied ? '#34d399' : 'rgba(148,163,184,0.5)',
      }}
    >
      {copied ? <Check size={9} /> : <Copy size={9} />}
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
}

// ─── DIY Fix Card ─────────────────────────────────────────────────────────────
function DiyFixCard({ fix, index }: { fix: typeof DIY_FIXES[number]; index: number }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      variants={fadeUp}
      layout
      className="relative rounded-2xl overflow-hidden group cursor-pointer"
      onClick={() => setExpanded(e => !e)}
      animate={expanded
        ? { boxShadow: `0 0 80px ${fix.color}20, 0 0 40px ${fix.color}0c, 0 20px 60px rgba(0,0,0,0.6)` }
        : { boxShadow: '0 4px 28px rgba(0,0,0,0.4)' }
      }
      transition={{ duration: 0.3 }}
      style={{
        background: expanded
          ? `linear-gradient(145deg, ${fix.color}08 0%, rgba(3,4,14,0.98) 100%)`
          : 'rgba(5,6,18,0.88)',
        border: `1px solid ${expanded ? `${fix.color}45` : 'rgba(255,255,255,0.08)'}`,
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        transition: 'background 0.3s ease, border-color 0.3s ease',
      }}
    >
      {/* Top accent line */}
      <div className="absolute top-0 left-0 right-0 h-px pointer-events-none"
        style={{
          background: `linear-gradient(90deg, transparent, ${fix.color}${expanded ? 'cc' : '55'}, transparent)`,
          transition: 'background 0.3s ease',
        }} />

      {/* Card header */}
      <div className="flex items-start gap-3.5 p-5">
        {/* Index + icon */}
        <div className="flex-shrink-0 flex flex-col items-center gap-1.5">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{
              background: `${fix.color}14`,
              border: `1px solid ${fix.color}35`,
              color: fix.color,
              boxShadow: expanded ? `0 0 28px ${fix.color}35` : `0 0 12px ${fix.color}18`,
              transition: 'box-shadow 0.3s ease',
            }}>
            {fix.icon}
          </div>
          <span className="text-[9px] font-black tabular-nums"
            style={{ color: `${fix.color}70` }}>
            {String(index + 1).padStart(2, '0')}
          </span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {/* Badges */}
          <div className="flex flex-wrap items-center gap-1.5 mb-2">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
              style={{ background: `${fix.color}12`, color: fix.color, border: `1px solid ${fix.color}28` }}>
              {fix.category}
            </span>
            <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
              style={{ background: 'rgba(99,102,241,0.1)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.22)' }}>
              <TrendingUp size={8} />{fix.gain}
            </span>
            <span className="flex items-center gap-1 text-[10px]"
              style={{ color: 'rgba(148,163,184,0.45)' }}>
              <Clock size={9} />{fix.time}
            </span>
          </div>

          <h4 className="text-sm font-bold leading-snug mb-1.5"
            style={{ color: '#f1f5f9', letterSpacing: '-0.01em' }}>
            {fix.title}
          </h4>

          <p className="text-xs leading-relaxed"
            style={{ color: 'rgba(148,163,184,0.55)', lineHeight: 1.65 }}>
            {fix.why}
          </p>
        </div>

        {/* Expand chevron */}
        <motion.div
          animate={{ rotate: expanded ? 180 : 0 }}
          transition={{ duration: 0.22 }}
          className="flex-shrink-0 w-6 h-6 rounded-lg flex items-center justify-center mt-1"
          style={{
            background: expanded ? `${fix.color}14` : 'rgba(255,255,255,0.04)',
            border: `1px solid ${expanded ? `${fix.color}35` : 'rgba(255,255,255,0.07)'}`,
            color: expanded ? fix.color : 'rgba(148,163,184,0.3)',
            transition: 'all 0.22s ease',
          }}
        >
          <ChevronDown size={12} />
        </motion.div>
      </div>

      {/* Expanded: code snippet + steps */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="expanded"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' as const }}
            style={{ overflow: 'hidden' }}
          >
            <div className="px-5 pb-5 space-y-4" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>

              {/* Code snippet */}
              <div className="rounded-xl overflow-hidden mt-4"
                style={{ border: `1px solid ${fix.color}22` }}>
                <div className="flex items-center justify-between px-3 py-2"
                  style={{ background: 'rgba(3,4,14,0.99)', borderBottom: `1px solid ${fix.color}14` }}>
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1.5">
                      <div className="w-2 h-2 rounded-full" style={{ background: '#f87171', opacity: 0.7 }} />
                      <div className="w-2 h-2 rounded-full" style={{ background: '#facc15', opacity: 0.7 }} />
                      <div className="w-2 h-2 rounded-full" style={{ background: '#34d399', opacity: 0.7 }} />
                    </div>
                    <span className="text-[10px] font-mono" style={{ color: 'rgba(148,163,184,0.4)' }}>
                      copy-paste snippet
                    </span>
                  </div>
                  <CopyBtn code={fix.snippet} />
                </div>
                <pre className="px-3 py-3 text-[11px] leading-relaxed overflow-x-auto font-mono m-0"
                  style={{
                    background: 'rgba(2,3,12,0.99)',
                    color: `${fix.color}cc`,
                    textShadow: `0 0 8px ${fix.color}30`,
                  }}>
                  <code>{fix.snippet}</code>
                </pre>
              </div>

              {/* Steps */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] mb-2.5"
                  style={{ color: 'rgba(148,163,184,0.3)' }}>
                  Step-by-step
                </p>
                <ol className="space-y-2">
                  {fix.steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs"
                      style={{ color: 'rgba(148,163,184,0.72)' }}>
                      <span className="flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold mt-0.5"
                        style={{
                          background: 'rgba(99,102,241,0.14)',
                          color: '#a5b4fc',
                          border: '1px solid rgba(99,102,241,0.22)',
                        }}>
                        {i + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function InstantFixesIntro({ onAuditClick, onRebuildClick }: {
  onAuditClick: () => void;
  onRebuildClick: () => void;
}) {
  return (
    <section
      className="relative overflow-hidden py-28"
      style={{ background: 'linear-gradient(180deg, #020410 0%, #010208 50%, #030514 100%)' }}
    >
      {/* ── Background glows ── */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        {/* Top center — green bloom */}
        <div style={{
          position: 'absolute', top: '-60px', left: '50%', transform: 'translateX(-50%)',
          width: 1200, height: 700,
          background: 'radial-gradient(ellipse, rgba(52,211,153,0.1) 0%, rgba(99,102,241,0.08) 40%, transparent 70%)',
          filter: 'blur(80px)',
        }} />
        {/* Bottom right — indigo */}
        <div style={{
          position: 'absolute', bottom: '0', right: '0',
          width: 800, height: 600,
          background: 'radial-gradient(ellipse, rgba(99,102,241,0.12) 0%, transparent 70%)',
          filter: 'blur(80px)',
        }} />
        {/* Left — magenta accent */}
        <div style={{
          position: 'absolute', top: '40%', left: '-80px',
          width: 500, height: 500,
          background: 'radial-gradient(ellipse, rgba(255,0,240,0.05) 0%, transparent 70%)',
          filter: 'blur(60px)',
        }} />
      </div>

      {/* Top neon divider */}
      <div className="absolute inset-x-0 top-0 h-px pointer-events-none"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.55), rgba(99,102,241,0.75), rgba(0,229,255,0.45), transparent)', boxShadow: '0 0 16px rgba(99,102,241,0.3)' }} />
      <div className="absolute inset-x-0 top-0 h-24 pointer-events-none"
        style={{ background: 'linear-gradient(180deg, rgba(52,211,153,0.06) 0%, transparent 100%)' }} />

      {/* Cyber grid */}
      <div className="absolute inset-0 cyber-grid-bg pointer-events-none" style={{ opacity: 0.15 }} />

      <div className="container mx-auto max-w-5xl px-4 relative z-10">

        {/* ══════════════════════════════════════════════════════════════════
            PART 1 — DIY FIXES
        ══════════════════════════════════════════════════════════════════ */}
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          className="mb-20"
        >
          {/* Section label */}
          <motion.div variants={fadeUp} className="text-center mb-10">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black mb-7"
              style={{
                background: 'rgba(52,211,153,0.1)',
                border: '1px solid rgba(52,211,153,0.35)',
                color: '#34d399',
                boxShadow: '0 0 40px rgba(52,211,153,0.18)',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}>
              <Wrench size={11} />
              Path 1 — Fix it yourself · 100% free · no signup
            </span>

            <h2 className="font-black tracking-tight leading-tight mb-5"
              style={{ fontSize: 'clamp(2rem, 5vw, 3.6rem)', letterSpacing: '-0.05em', color: '#f1f5f9' }}>
              Fix Many Critical Issues{' '}
              <span style={{
                background: 'linear-gradient(135deg, #34d399 0%, #60a5fa 50%, #a5b4fc 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                filter: 'drop-shadow(0 0 40px rgba(52,211,153,0.35))',
              }}>
                Yourself in Minutes
              </span>
            </h2>

            <p className="text-base max-w-2xl mx-auto leading-relaxed mb-6"
              style={{ color: 'rgba(203,213,225,0.72)', lineHeight: 1.8 }}>
              These 8 issues are found on{' '}
              <strong style={{ color: '#e2e8f0' }}>90%+ of sites we audit</strong>.
              Each one has a copy-paste snippet and step-by-step instructions.
              No developer. No account. No cost. Expand any card to get the exact code.
            </p>

            {/* Quick stats row */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              {[
                { val: '8 fixes', label: 'shown here', color: '#34d399' },
                { val: '< 45 min', label: 'to apply all 8', color: '#f59e0b' },
                { val: '+74 pts', label: 'potential score gain', color: '#a5b4fc' },
                { val: '100% free', label: 'no account needed', color: '#60a5fa' },
              ].map(s => (
                <div key={s.label}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl"
                  style={{ background: `${s.color}0a`, border: `1px solid ${s.color}28` }}>
                  <span className="text-sm font-black tabular-nums"
                    style={{ color: s.color, textShadow: `0 0 20px ${s.color}60` }}>
                    {s.val}
                  </span>
                  <span className="text-xs" style={{ color: 'rgba(148,163,184,0.45)' }}>{s.label}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* 8 fix cards — 2 columns on desktop */}
          <motion.div
            variants={stagger}
            className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-10"
          >
            {DIY_FIXES.map((fix, i) => (
              <DiyFixCard key={fix.id} fix={fix} index={i} />
            ))}
          </motion.div>

          {/* DIY CTA */}
          <motion.div variants={fadeUp} className="text-center">
            <motion.button
              whileHover={{ scale: 1.04, boxShadow: '0 0 80px rgba(52,211,153,0.4), 0 0 40px rgba(52,211,153,0.2)' }}
              whileTap={{ scale: 0.97 }}
              onClick={onAuditClick}
              className="inline-flex items-center gap-2.5 text-sm font-black px-8 py-4 rounded-2xl"
              style={{
                background: 'linear-gradient(135deg, rgba(52,211,153,0.15) 0%, rgba(52,211,153,0.08) 100%)',
                border: '1px solid rgba(52,211,153,0.45)',
                color: '#34d399',
                boxShadow: '0 0 40px rgba(52,211,153,0.15)',
                letterSpacing: '-0.01em',
              }}
            >
              <Zap size={15} fill="#34d399" />
              Get my free audit — start fixing now
              <ArrowRight size={14} />
            </motion.button>
            <p className="text-[11px] mt-2.5" style={{ color: 'rgba(148,163,184,0.3)' }}>
              No signup · no card · 18 verified signals in 30s–5 min
            </p>
          </motion.div>
        </motion.div>

        {/* ══════════════════════════════════════════════════════════════════
            DIVIDER — "OR"
        ══════════════════════════════════════════════════════════════════ */}
        <motion.div
          initial={{ opacity: 0, scaleX: 0.7 }}
          whileInView={{ opacity: 1, scaleX: 1 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.7, ease: 'easeOut' as const }}
          className="relative flex items-center gap-6 mb-20"
        >
          {/* Left line — green fading to center */}
          <div className="flex-1 h-px"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(52,211,153,0.4), rgba(99,102,241,0.5))' }} />

          {/* Center badge */}
          <div className="flex-shrink-0 relative">
            {/* Outer pulse ring */}
            <div className="absolute inset-0 rounded-full pointer-events-none"
              style={{
                border: '1px solid rgba(99,102,241,0.3)',
                borderRadius: 9999,
                animation: 'pulse-ring 3s ease-in-out infinite',
              }} />
            <div className="relative flex flex-col items-center gap-1 px-8 py-4 rounded-2xl"
              style={{
                background: 'linear-gradient(145deg, rgba(3,4,14,0.99) 0%, rgba(5,6,20,0.98) 100%)',
                border: '1px solid rgba(99,102,241,0.35)',
                boxShadow: '0 0 60px rgba(99,102,241,0.2), 0 0 120px rgba(99,102,241,0.08)',
              }}>
              <span className="text-[9px] font-black uppercase tracking-[0.2em]"
                style={{ color: 'rgba(148,163,184,0.35)' }}>
                or if you want
              </span>
              <span className="text-2xl font-black"
                style={{
                  background: 'linear-gradient(135deg, #6366F1, #a763f1, #ff00f0)',
                  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                  letterSpacing: '-0.04em',
                  filter: 'drop-shadow(0 0 20px rgba(99,102,241,0.5))',
                }}>
                Everything Fixed
              </span>
              <span className="text-[9px] font-black uppercase tracking-[0.2em]"
                style={{ color: 'rgba(148,163,184,0.35)' }}>
                done for you
              </span>
            </div>
          </div>

          {/* Right line — indigo fading to right */}
          <div className="flex-1 h-px"
            style={{ background: 'linear-gradient(90deg, rgba(99,102,241,0.5), rgba(167,99,241,0.4), transparent)' }} />
        </motion.div>

        {/* ══════════════════════════════════════════════════════════════════
            PART 2 — DONE-FOR-YOU MANAGED REBUILD
        ══════════════════════════════════════════════════════════════════ */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.65, ease: 'easeOut' as const }}
          className="relative rounded-3xl overflow-hidden"
          style={{
            border: '1px solid rgba(99,102,241,0.38)',
            boxShadow: '0 0 180px rgba(99,102,241,0.18), 0 0 80px rgba(167,99,241,0.1), 0 48px 120px rgba(0,0,0,0.75)',
          }}
        >
          {/* Top neon accent line */}
          <div className="absolute top-0 left-0 right-0 h-0.5 pointer-events-none"
            style={{
              background: 'linear-gradient(90deg, rgba(99,102,241,0.9), rgba(167,99,241,1), rgba(255,0,240,0.8))',
              boxShadow: '0 0 40px rgba(99,102,241,0.8), 0 0 20px rgba(167,99,241,0.5)',
            }} />
          {/* Top bloom */}
          <div className="absolute top-0 left-0 right-0 h-32 pointer-events-none"
            style={{ background: 'linear-gradient(180deg, rgba(99,102,241,0.12) 0%, transparent 100%)' }} />

          {/* Background ambient glows */}
          <div className="absolute inset-0 pointer-events-none">
            <div style={{
              position: 'absolute', top: '-40px', right: '-60px',
              width: 600, height: 600,
              background: 'radial-gradient(circle, rgba(167,99,241,0.18) 0%, transparent 70%)',
              filter: 'blur(60px)',
            }} />
            <div style={{
              position: 'absolute', bottom: '-40px', left: '-40px',
              width: 500, height: 500,
              background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)',
              filter: 'blur(60px)',
            }} />
          </div>

          <div className="relative z-10 p-8 md:p-12"
            style={{ background: 'linear-gradient(145deg, rgba(4,5,18,0.99) 0%, rgba(6,7,22,0.98) 100%)' }}>

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-start gap-8 mb-10">
              <div className="flex-1">
                {/* Label */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-5"
                  style={{
                    background: 'rgba(99,102,241,0.12)',
                    border: '1px solid rgba(99,102,241,0.35)',
                    boxShadow: '0 0 24px rgba(99,102,241,0.15)',
                  }}>
                  <Rocket size={11} style={{ color: '#a5b4fc' }} />
                  <span className="text-[10px] font-black uppercase tracking-wider" style={{ color: '#a5b4fc' }}>
                    Path 2 — Full Managed AI Rebuild · Done-For-You
                  </span>
                </div>

                <h2 className="font-black tracking-tight leading-tight mb-4"
                  style={{ fontSize: 'clamp(1.8rem, 4vw, 3rem)', letterSpacing: '-0.045em', color: '#f1f5f9' }}>
                  We Fix{' '}
                  <span style={{
                    background: 'linear-gradient(135deg, #6366F1 0%, #a763f1 55%, #ff00f0 100%)',
                    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                    filter: 'drop-shadow(0 0 30px rgba(99,102,241,0.5))',
                  }}>
                    Everything
                  </span>
                  {' '}— Guaranteed
                </h2>

                <p className="text-base leading-relaxed mb-6"
                  style={{ color: 'rgba(203,213,225,0.7)', lineHeight: 1.8, maxWidth: '52ch' }}>
                  DIY fixes address individual issues fast. But deep problems —{' '}
                  <strong style={{ color: '#e2e8f0' }}>Core Web Vitals, server config, JS bloat, SEO architecture, code structure</strong>
                  {' '}— need a full rebuild to truly resolve. That's what our managed service delivers in 3–5 days.
                </p>

                {/* Timeline chips */}
                <div className="flex flex-wrap gap-2.5 mb-6">
                  {[
                    { icon: <Timer size={11} />, text: 'Results in 3–5 days', color: '#a5b4fc' },
                    { icon: <Shield size={11} />, text: '+30 pt lift guaranteed', color: '#34d399' },
                    { icon: <Users size={11} />, text: 'No dev skills needed', color: '#f59e0b' },
                    { icon: <Star size={11} />, text: 'Free redo if not satisfied', color: '#c084fc' },
                  ].map(chip => (
                    <div key={chip.text}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
                      style={{
                        background: `${chip.color}0e`,
                        border: `1px solid ${chip.color}28`,
                        color: chip.color,
                      }}>
                      {chip.icon}{chip.text}
                    </div>
                  ))}
                </div>
              </div>

              {/* Pricing card */}
              <div className="flex-shrink-0 w-full md:w-72">
                <div className="relative rounded-2xl p-6 overflow-hidden"
                  style={{
                    background: 'rgba(99,102,241,0.07)',
                    border: '1px solid rgba(99,102,241,0.28)',
                    boxShadow: '0 0 60px rgba(99,102,241,0.12)',
                  }}>
                  <div className="absolute top-0 left-0 right-0 h-px"
                    style={{ background: 'linear-gradient(90deg, rgba(99,102,241,0.6), rgba(167,99,241,0.5), transparent)' }} />

                  {/* Most popular badge */}
                  <div className="absolute top-4 right-4">
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black"
                      style={{ background: 'rgba(99,102,241,0.18)', border: '1px solid rgba(99,102,241,0.4)', color: '#a5b4fc', boxShadow: '0 0 16px rgba(99,102,241,0.25)' }}>
                      <Sparkles size={8} /> Most popular
                    </span>
                  </div>

                  <p className="text-[10px] font-bold uppercase tracking-wider mb-1"
                    style={{ color: 'rgba(165,180,252,0.45)' }}>Pricing</p>
                  <div className="flex items-end gap-1.5 mb-1">
                    <span className="font-black"
                      style={{ fontSize: '2.4rem', letterSpacing: '-0.05em', lineHeight: 1, color: '#a5b4fc' }}>
                      $499
                    </span>
                    <span className="text-sm font-semibold pb-1.5" style={{ color: 'rgba(148,163,184,0.55)' }}>+ from</span>
                  </div>
                  <p className="text-xs mb-5" style={{ color: 'rgba(148,163,184,0.55)' }}>Site Optimization $499 · Full Rebuild $1,499</p>

                  {/* Feature list */}
                  <div className="space-y-2.5 mb-5">
                    {DFY_FEATURES.map(f => (
                      <div key={f.text} className="flex items-start gap-2">
                        <div className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                          style={{
                            background: f.highlight ? 'rgba(99,102,241,0.2)' : 'rgba(99,102,241,0.1)',
                            border: `1px solid ${f.highlight ? 'rgba(165,180,252,0.45)' : 'rgba(99,102,241,0.22)'}`,
                          }}>
                          <CheckCircle2 size={9} style={{ color: f.highlight ? '#a5b4fc' : '#6366F1' }} />
                        </div>
                        <span className="text-xs leading-snug"
                          style={{ color: f.highlight ? '#a5b4fc' : 'rgba(148,163,184,0.68)', fontWeight: f.highlight ? 700 : 400 }}>
                          {f.text}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Testimonial */}
                  <div className="p-3 rounded-xl mb-4"
                    style={{ background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.14)' }}>
                    <p className="text-[11px] italic leading-relaxed mb-1"
                      style={{ color: 'rgba(148,163,184,0.6)' }}>
                      "Went from 41 to 94 in 48 hours. I'd been trying to fix it myself for months."
                    </p>
                    <p className="text-[10px] font-bold" style={{ color: 'rgba(165,180,252,0.45)' }}>
                      — Marcus T., e-commerce founder
                    </p>
                  </div>

                  <motion.a
                    href="/pricing"
                    whileHover={{ scale: 1.03, boxShadow: '0 0 60px rgba(99,102,241,0.7), 0 0 0 1px rgba(255,255,255,0.15) inset' }}
                    whileTap={{ scale: 0.97 }}
                    className="flex items-center justify-center gap-2 text-sm font-black px-5 py-3.5 rounded-xl w-full relative overflow-hidden"
                    style={{
                      background: 'linear-gradient(135deg, #6366F1 0%, #a763f1 100%)',
                      color: '#fff',
                      boxShadow: '0 0 0 1px rgba(255,255,255,0.12) inset, 0 8px 40px rgba(99,102,241,0.55)',
                    }}
                  >
                    <span className="absolute inset-0 btn-shimmer-sweep pointer-events-none" />
                    <Rocket size={14} />
                    See full rebuild plans
                    <ArrowRight size={13} />
                  </motion.a>
                </div>
              </div>
            </div>

            {/* What's different: DIY vs Managed — comparison table */}
            <div className="rounded-2xl overflow-hidden"
              style={{ border: '1px solid rgba(255,255,255,0.07)' }}>
              {/* Table header */}
              <div className="grid grid-cols-3 text-center"
                style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="py-3 px-4 text-left">
                  <span className="text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: 'rgba(148,163,184,0.35)' }}>What gets fixed</span>
                </div>
                <div className="py-3 px-4 border-l"
                  style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                  <span className="text-[10px] font-black uppercase tracking-wider"
                    style={{ color: '#34d399' }}>DIY (Free)</span>
                </div>
                <div className="py-3 px-4 border-l"
                  style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                  <span className="text-[10px] font-black uppercase tracking-wider"
                    style={{ color: '#a5b4fc' }}>Managed Rebuild</span>
                </div>
              </div>

              {/* Rows */}
              {[
                { issue: 'Meta tags & title', diy: true, managed: true },
                { issue: 'Image compression & WebP', diy: true, managed: true },
                { issue: 'Alt text & WCAG contrast', diy: true, managed: true },
                { issue: 'CTA copy & conversion', diy: true, managed: true },
                { issue: 'Core Web Vitals (LCP, CLS, INP)', diy: false, managed: true },
                { issue: 'JavaScript bundle optimisation', diy: false, managed: true },
                { issue: 'Server config & caching', diy: false, managed: true },
                { issue: 'Full SEO architecture rebuild', diy: false, managed: true },
                { issue: 'Mobile UX & real device testing', diy: false, managed: true },
                { issue: 'Guaranteed +30 pt score lift', diy: false, managed: true },
              ].map((row, i) => (
                <div key={row.issue}
                  className="grid grid-cols-3 text-center"
                  style={{
                    borderBottom: i < 9 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                    background: i % 2 === 0 ? 'rgba(255,255,255,0.01)' : 'transparent',
                  }}>
                  <div className="py-3 px-4 text-left">
                    <span className="text-xs" style={{ color: 'rgba(148,163,184,0.65)' }}>{row.issue}</span>
                  </div>
                  <div className="py-3 px-4 flex items-center justify-center border-l"
                    style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                    {row.diy
                      ? <CheckCircle2 size={14} style={{ color: '#34d399' }} />
                      : <span className="text-[10px] font-bold" style={{ color: 'rgba(148,163,184,0.2)' }}>—</span>
                    }
                  </div>
                  <div className="py-3 px-4 flex items-center justify-center border-l"
                    style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                    <CheckCircle2 size={14} style={{ color: '#a5b4fc' }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom dual CTA */}
            <div className="flex flex-col sm:flex-row gap-4 mt-8 pt-8"
              style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <motion.button
                whileHover={{ scale: 1.03, boxShadow: '0 0 60px rgba(52,211,153,0.35)' }}
                whileTap={{ scale: 0.97 }}
                onClick={onAuditClick}
                className="flex-1 flex items-center justify-center gap-2 text-sm font-black px-6 py-4 rounded-2xl"
                style={{
                  background: 'rgba(52,211,153,0.08)',
                  border: '1px solid rgba(52,211,153,0.35)',
                  color: '#34d399',
                  boxShadow: '0 0 24px rgba(52,211,153,0.1)',
                }}
              >
                <Zap size={14} fill="#34d399" />
                Start fixing free — DIY
                <ArrowRight size={13} />
              </motion.button>

              <motion.a
                href="/pricing"
                whileHover={{ scale: 1.03, boxShadow: '0 0 80px rgba(99,102,241,0.65), 0 0 0 1px rgba(255,255,255,0.15) inset' }}
                whileTap={{ scale: 0.97 }}
                className="flex-1 flex items-center justify-center gap-2 text-sm font-black px-6 py-4 rounded-2xl relative overflow-hidden"
                style={{
                  background: 'linear-gradient(135deg, #6366F1 0%, #a763f1 100%)',
                  color: '#fff',
                  boxShadow: '0 0 0 1px rgba(255,255,255,0.12) inset, 0 8px 40px rgba(99,102,241,0.5)',
                }}
              >
                <span className="absolute inset-0 btn-shimmer-sweep pointer-events-none" />
                <Rocket size={14} />
                See managed rebuild plans
                <ArrowRight size={13} />
              </motion.a>
            </div>

            {/* Trust strip */}
            <div className="flex flex-wrap items-center justify-center gap-5 mt-6">
              {[
                { icon: <Shield size={11} />, text: '+30 pt lift guaranteed', color: '#34d399' },
                { icon: <Timer size={11} />, text: 'Results in 3–5 days', color: '#a5b4fc' },
                { icon: <Code2 size={11} />, text: 'No developer needed', color: '#f59e0b' },
                { icon: <Star size={11} />, text: 'Live now — book today', color: '#c084fc' },
              ].map(item => (
                <span key={item.text}
                  className="flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: item.color }}>
                  {item.icon}{item.text}
                </span>
              ))}
            </div>
          </div>
        </motion.div>

      </div>
    </section>
  );
}
