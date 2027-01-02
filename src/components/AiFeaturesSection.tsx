/**
 * AiFeaturesSection — highlights the three core AI capabilities:
 * automated troubleshooting, performance optimisation, proactive monitoring.
 * Includes a "How the AI works" 3-step process explainer and a grid of
 * verified data sources used in every scan.
 *
 * Updated for engine v11.0 — every scan cross-checks 18 counted signals from 15 verified data
 * sources in parallel: 10 third-party APIs (Lighthouse, axe-core, Mozilla
 * Observatory, SSL Labs, Safe Browsing, W3C Validator, Website Carbon,
 * Wappalyzer tech detection, DNS health, Wayback domain age) plus 5
 * in-house parsers (content-SEO, schema.org JSON-LD validator,
 * robots/sitemap deep audit, image weight/format audit, internal-link
 * graph + orphan detector) plus 3 counted in-process probes (JS-shell detection,
 * rendered-meta extraction, TLS certificate-chain inspection, CDN detection,
 * cookie security audit, broken link sampling, exposed file detection,
 * mixed content detection).
 */
import { motion, type Variants } from 'motion/react';
import {
  Wrench, Gauge, Bell, CheckCircle2, Search, BrainCircuit, FileCode2,
  Globe, ShieldCheck, Smartphone, Code2, BarChart2, Eye,
  Accessibility, ShieldAlert, Lock, Wifi, Leaf, Cpu, Sparkles,
  FileText, Boxes, Map, Server, History, Image as ImageIcon, Network,
} from 'lucide-react';
import { engineConfig, ISSUE_CATEGORY_LABEL } from '@/lib/engine-config';

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.12, ease: 'easeOut' as const },
  }),
};

/* ── 18 counted signals from 15 verified data sources, cross-checked in every audit ────────────── */
const VERIFIED_SOURCES = [
  { Icon: Gauge,         color: '#00e5ff', label: 'Google Lighthouse',     detail: 'Performance · SEO · A11y · Best Practices — diagnostic engine; Core Web Vitals from CrUX are the actual ranking signal' },
  { Icon: Accessibility, color: '#ec4899', label: 'axe-core',              detail: 'WCAG 2.1 AA accessibility audit — industry-standard a11y engine. Runs on the static (server-rendered) DOM, so JavaScript-rendered ARIA states and dynamic widgets need a manual pass with browser axe DevTools.' },
  { Icon: ShieldAlert,   color: '#f59e0b', label: 'Mozilla Observatory',   detail: 'Security headers grade (CSP, HSTS, X-Frame-Options, Referrer-Policy, more)' },
  { Icon: Lock,          color: '#10b981', label: 'SSL Labs',              detail: 'TLS / certificate grade — chain validity, protocol versions, cipher strength' },
  { Icon: Wifi,          color: '#6366F1', label: 'Google Safe Browsing',  detail: 'Live malware and phishing screen — same list Chrome uses' },
  { Icon: Code2,         color: '#a763f1', label: 'W3C HTML Validator',    detail: 'HTML standards compliance — markup errors and warnings flagged' },
  { Icon: Leaf,          color: '#22c55e', label: 'Website Carbon',        detail: 'Sustainability score — page weight and grid carbon estimate' },
  { Icon: Cpu,           color: '#fbbf24', label: 'Tech-stack detection',  detail: 'Wappalyzer-powered: 3,000+ technology fingerprints (CMS, frameworks, analytics, CDN, more). Detected via HTTP probe — JavaScript-rendered or dynamically loaded technologies may not be visible.' },
  { Icon: Server,        color: '#60a5fa', label: 'DNS health',            detail: 'Live DoH lookup (Cloudflare/Google) for SPF, DMARC, MX, CAA, AAAA records — sending-domain verifiability and email deliverability signals' },
  { Icon: History,       color: '#fb923c', label: 'Wayback Machine',       detail: 'archive.org CDX — domain age (first-archive date) and change cadence as a trust signal; flags brand-new and stale-archive domains' },
  // ── 5 in-house parsers — separate row colour-wise but still verified.
  { Icon: FileText,      color: '#67e8f9', label: 'Content-SEO parser',    detail: 'In-house: thin content, heading hierarchy, anchor-text quality, multiple-H1 detection' },
  { Icon: Boxes,         color: '#c084fc', label: 'Schema.org validator',  detail: 'In-house: JSON-LD extraction with required-property checks across 17 schema types' },
  { Icon: Map,           color: '#34d399', label: 'Robots + Sitemap audit', detail: 'In-house: crawl-delay, sitemap freshness, mixed-protocol detection, sitemap-index descent, 10-URL HEAD sample' },
  { Icon: ImageIcon,     color: '#f472b6', label: 'Image weight/format audit', detail: 'In-house HTML parser: CLS risk from missing width/height, lazy-load coverage on positions 4+, modern-format opportunity (WebP/AVIF), fetchpriority misuse' },
  { Icon: Network,       color: '#a3e635', label: 'Internal-link graph',   detail: 'In-house: link map from audited pages — orphan detection, shallow-link pages, hub-page identification (depth scales with crawl mode)' },
];

/* ── What we analyse in every scan — categories rolled up across sources ── */
const WHAT_WE_SCAN = [
  { Icon: Globe,       color: '#6366F1', label: 'SEO Signals',              detail: 'Meta tags, canonicals, Open Graph, schema.org, robots.txt, sitemap, hreflang, duplicate titles' },
  { Icon: Gauge,       color: '#00e5ff', label: 'Core Web Vitals',          detail: 'LCP, CLS, TBT from a median of up to 5 PSI lab runs; INP, FCP, TTFB from CrUX p75 when the site has field data' },
  { Icon: Smartphone,  color: '#a763f1', label: 'Mobile Usability',         detail: 'Viewport config, touch target sizing, font legibility, horizontal scroll, tap spacing' },
  { Icon: ShieldCheck, color: '#10b981', label: 'Security & TLS',           detail: 'Headers (Mozilla Observatory), certificate / chain (SSL Labs), HSTS, CSP, malware screen' },
  { Icon: Eye,         color: '#ec4899', label: 'Accessibility (WCAG)',     detail: 'axe-core 2.1 AA — contrast, alt coverage, ARIA, keyboard nav, focus indicators, form labels' },
  { Icon: Code2,       color: '#f59e0b', label: 'Code Quality',             detail: 'Render-blocking JS, unused CSS/JS, third-party blocking time, W3C HTML validation' },
  { Icon: BarChart2,   color: '#67e8f9', label: 'Images & Media',           detail: 'Oversized images, missing width/height, lazy-load status, WebP/AVIF, LCP element ID' },
  { Icon: Leaf,        color: '#22c55e', label: 'Sustainability & Stack',   detail: 'Website Carbon score, page weight, grid CO₂ estimate, full tech-stack fingerprint' },
];

/* ── Three pillar features ──────────────────────────────────────────── */
const FEATURES = [
  {
    Icon: Wrench,
    color: '#6366F1',
    glow: 'rgba(99,102,241,0.35)',
    bg: 'rgba(99,102,241,0.07)',
    border: 'rgba(99,102,241,0.22)',
    title: 'Automated Troubleshooting',
    desc: `Scanora cross-checks every layer of your site against ${engineConfig.signalCount} verified data sources — HTML, CSS, JS, server headers, certificates, accessibility, malware screens, schema, and crawl/index signals — then ranks every issue by its real-world impact on rankings and conversions.`,
    bullets: [
      `${engineConfig.signalCount} verified data sources, run in parallel`,
      `Detects ${ISSUE_CATEGORY_LABEL} per scan`,
      'AI-explained fixes with copy-paste code',
    ],
  },
  {
    Icon: Gauge,
    color: '#00e5ff',
    glow: 'rgba(0,229,255,0.35)',
    bg: 'rgba(0,229,255,0.06)',
    border: 'rgba(0,229,255,0.2)',
    title: 'Performance Optimisation',
    desc: 'Powered by Google PageSpeed Insights — Lighthouse diagnostics plus CrUX field data (real Chrome users, last 28 days) for LCP, CLS, and INP when available. Core Web Vitals and page experience can influence search performance; Lighthouse scores themselves are diagnostic, not direct ranking signals. We take the median of up to 5 independent PSI runs per device and show the run count.',
    bullets: [
      'Median of up to 5 Lighthouse runs, run count shown',
      'CrUX real-user field data vs lab comparison',
      'LCP element identified: tag, src, size, lazy status',
    ],
  },
  {
    Icon: Sparkles,
    color: '#f1ee63',
    glow: 'rgba(241,238,99,0.35)',
    bg: 'rgba(241,238,99,0.05)',
    border: 'rgba(241,238,99,0.22)',
    title: 'AI-Explained Fixes',
    desc: 'Every issue surfaced from the 18 verified signals is run through Gemini 2.5 Flash (with GPT-4o Mini as fallback) for a plain-language explanation, an impact estimate, and a copy-paste code fix tailored to your stack — clearly labelled "AI-explained" so you always know what was measured and what is reasoning.',
    bullets: [
      'Gemini 2.5 Flash (GPT-4o Mini fallback) per issue',
      'Plain-language "why this matters" for every fix',
      'Copy-paste code tailored to your detected stack',
    ],
  },
  {
    Icon: Bell,
    color: '#22c55e',
    glow: 'rgba(34,197,94,0.35)',
    bg: 'rgba(34,197,94,0.06)',
    border: 'rgba(34,197,94,0.2)',
    title: 'Proactive Monitoring',
    desc: 'Schedule weekly re-audits and get an email the moment your score moves — up or down — so you catch regressions before they cost you traffic.',
    bullets: [
      'Score-drop alerts via email',
      'Weekly digest of new issues found',
      'Trend tracking across multiple audits',
    ],
    comingSoon: false,
  },
];

export default function AiFeaturesSection() {
  return (
    <section
      id="features-section"
      aria-labelledby="features-heading"
      className="relative py-14 overflow-hidden"
      style={{ background: 'rgba(3,4,14,0.98)', scrollMarginTop: '96px' }}
    >
      {/* Background grid */}
      <div className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }} />

      {/* Ambient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(ellipse, rgba(99,102,241,0.08) 0%, transparent 70%)', filter: 'blur(60px)' }} />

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
            AI-Powered Features
          </span>
          <h2 id="features-heading" className="font-black tracking-tight mb-4"
            style={{ fontSize: 'clamp(1.9rem, 4vw, 2.8rem)', letterSpacing: '-0.05em', color: '#f1f5f9' }}>
            Everything your site needs.{' '}
            <span style={{
              background: 'linear-gradient(135deg, #00e5ff 0%, #6366F1 50%, #a763f1 100%)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
            }}>
              Done in minutes.
            </span>
          </h2>
          <p className="text-base leading-relaxed mx-auto" style={{ color: 'rgba(148,163,184,0.7)', maxWidth: '56ch' }}>
            Scanora cross-checks your site against 18 counted signals from 15 verified data sources — Lighthouse, axe-core, SSL Labs, Mozilla Observatory, Safe Browsing, W3C, Carbon, Wappalyzer tech detection, DNS health, and Wayback domain age (10 third-party); plus our in-house content-SEO, schema.org, robots/sitemap, image weight/format, and internal-link graph parsers (5 in-house); plus three counted in-process probes that run during every audit — JS-shell detection, rendered-meta extraction, TLS certificate-chain inspection — plus five supplementary probes (CDN detection, cookie security audit, broken link sampling, exposed file detection, mixed content detection) that report inside those signals without being counted. Every finding is then run through AI for a plain-language fix.
          </p>
        </motion.div>

        {/* ── How the AI works — 3-step process ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="mb-10 rounded-2xl p-6 md:p-8"
          style={{ background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.15)' }}
        >
          <p className="text-center text-xs font-bold uppercase tracking-widest mb-8"
            style={{ color: 'rgba(129,140,248,0.7)' }}>
            How the AI works — 3 steps
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            {/* Connector line — desktop only */}
            <div className="hidden md:block absolute top-7 left-[calc(16.67%+1rem)] right-[calc(16.67%+1rem)] h-px"
              style={{ background: 'linear-gradient(90deg, rgba(99,102,241,0.4), rgba(0,229,255,0.4), rgba(167,99,241,0.4))' }} />

            {[
              {
                step: '01',
                Icon: Search,
                color: '#6366F1',
                title: 'Scan',
                desc: `We fan out ${engineConfig.signalCount} parallel checks: Lighthouse (5-run PSI median + CrUX), axe-core for WCAG 2.1 AA, Mozilla Observatory for security headers, SSL Labs for TLS, Safe Browsing for malware, W3C for HTML, Website Carbon for sustainability, Wappalyzer tech-stack fingerprinting, DNS health, Wayback domain age, plus in-house content-SEO, schema.org, robots/sitemap, image weight/format, internal-link graph, JS-shell detection, rendered-meta extraction, TLS cert chain, CDN detection, cookie security audit, broken link sampling, exposed file detection, and mixed content detection.`,
              },
              {
                step: '02',
                Icon: BrainCircuit,
                color: '#00e5ff',
                title: 'Analyse',
                desc: `Our engine merges the raw results from all ${engineConfig.signalCount} evidence sources, cross-references ${ISSUE_CATEGORY_LABEL} patterns, dedupes, and ranks every problem by its real-world impact on SEO, speed, security, and conversions.`,
              },
              {
                step: '03',
                Icon: FileCode2,
                color: '#a763f1',
                title: 'Fix',
                desc: 'Every issue gets a plain-language AI explanation (Gemini 2.5 Flash, with GPT-4o Mini as fallback) plus a copy-paste code fix tailored to your detected stack. Implement yourself or hire us for a managed rebuild.',
              },
            ].map((s, i) => (
              <motion.div
                key={s.step}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: 0.15 + i * 0.1 }}
                className="flex flex-col items-center text-center gap-3 relative"
              >
                {/* Step number + icon */}
                <div className="relative">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                    style={{ background: `${s.color}14`, border: `1px solid ${s.color}30`, boxShadow: `0 0 24px ${s.color}30` }}>
                    <s.Icon size={22} style={{ color: s.color }} />
                  </div>
                  <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black"
                    style={{ background: s.color, color: '#fff', boxShadow: `0 0 8px ${s.color}80` }}>
                    {s.step}
                  </span>
                </div>
                <h3 className="text-base font-black" style={{ color: '#f1f5f9', letterSpacing: '-0.02em' }}>{s.title}</h3>
                <p className="text-xs leading-relaxed" style={{ color: 'rgba(148,163,184,0.65)', maxWidth: '30ch' }}>{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* ── 15 Verified Data Sources ────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="mb-10"
        >
          <p className="text-center text-xs font-bold uppercase tracking-widest mb-2"
            style={{ color: 'rgba(129,140,248,0.7)' }}>
            18 counted signals from 15 verified data sources — cross-checked every scan
          </p>
          <p className="text-center text-[11px] mb-6" style={{ color: 'rgba(100,116,139,0.65)', maxWidth: '52ch', margin: '0 auto 1.5rem' }}>
            Every audit row links back to the source provider so you can verify the result independently — see the &ldquo;Verified by&rdquo; panel on every report.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {VERIFIED_SOURCES.map((item, i) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: 0.05 + i * 0.05 }}
                className="rounded-xl p-4 flex flex-col gap-2"
                style={{
                  background: `${item.color}08`,
                  border: `1px solid ${item.color}20`,
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: `${item.color}18`, border: `1px solid ${item.color}30` }}>
                    <item.Icon size={13} style={{ color: item.color }} />
                  </div>
                  <span className="text-xs font-black" style={{ color: '#e2e8f0', letterSpacing: '-0.01em' }}>{item.label}</span>
                </div>
                <p className="text-[11px] leading-relaxed" style={{ color: 'rgba(148,163,184,0.6)' }}>{item.detail}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* ── What We Analyse — rolled-up categories ──────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="mb-8"
        >
          <p className="text-center text-xs font-bold uppercase tracking-widest mb-6"
            style={{ color: 'rgba(129,140,248,0.7)' }}>
            What we analyse in every scan
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {WHAT_WE_SCAN.map((item, i) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: 0.05 + i * 0.06 }}
                className="rounded-xl p-4 flex flex-col gap-2"
                style={{
                  background: `${item.color}08`,
                  border: `1px solid ${item.color}20`,
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: `${item.color}18`, border: `1px solid ${item.color}30` }}>
                    <item.Icon size={13} style={{ color: item.color }} />
                  </div>
                  <span className="text-xs font-black" style={{ color: '#e2e8f0', letterSpacing: '-0.01em' }}>{item.label}</span>
                </div>
                <p className="text-[11px] leading-relaxed" style={{ color: 'rgba(148,163,184,0.6)' }}>{item.detail}</p>
              </motion.div>
            ))}
          </div>
          {/* Timing note */}
          <p className="text-center text-[11px] mt-5" style={{ color: 'rgba(100,116,139,0.6)' }}>
            Simple sites complete in <span style={{ color: '#a5b4fc' }}>~30 seconds</span> · Complex or JS-heavy sites may take up to <span style={{ color: '#a5b4fc' }}>5 minutes</span> · Live progress shown throughout
          </p>
        </motion.div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              custom={i}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-60px' }}
              whileHover={{ y: -6, boxShadow: `0 24px 80px rgba(0,0,0,0.5), 0 0 48px ${f.glow}` }}
              transition={{ duration: 0.22 }}
              className="relative rounded-2xl p-7 flex flex-col gap-5 overflow-hidden"
              style={{
                background: f.bg,
                border: `1px solid ${f.border}`,
                boxShadow: `0 4px 24px rgba(0,0,0,0.3), 0 0 20px ${f.glow.replace('0.35', '0.1')}`,
              }}
            >
              {/* Top accent line */}
              <div className="absolute top-0 inset-x-0 h-[2px] rounded-t-2xl"
                style={{ background: `linear-gradient(90deg, transparent, ${f.color}, transparent)` }} />

              {/* Coming soon badge */}
              {f.comingSoon && (
                <div className="absolute top-4 right-4 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest"
                  style={{ background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.3)', color: '#4ade80' }}>
                  Coming Soon
                </div>
              )}

              {/* Icon */}
              <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: `${f.color}18`, border: `1px solid ${f.color}30`, boxShadow: `0 0 20px ${f.glow}` }}>
                <f.Icon size={22} style={{ color: f.color }} />
              </div>

              {/* Content */}
              <div>
                <h3 className="text-lg font-black mb-2 leading-tight" style={{ color: '#f1f5f9', letterSpacing: '-0.02em' }}>
                  {f.title}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: 'rgba(148,163,184,0.72)' }}>
                  {f.desc}
                </p>
              </div>

              {/* Bullets */}
              <ul className="flex flex-col gap-2 mt-auto">
                {f.bullets.map(b => (
                  <li key={b} className="flex items-start gap-2 text-xs font-medium" style={{ color: 'rgba(226,232,240,0.75)' }}>
                    <CheckCircle2 size={12} className="mt-0.5 flex-shrink-0" style={{ color: f.color }} />
                    {b}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
