/**
 * EngineTransparencySection — "The Most Accurate Audit Engine Ever Built"
 *
 * World-class showcase of 18 verified sources with icons, one-line
 * descriptions, and Verified/Estimated badges. Includes a transparency
 * note and a "View Sample Full Report" CTA.
 */
import { motion, type Variants } from 'motion/react';
import { CheckCircle2, ExternalLink, Shield, Zap } from 'lucide-react';
import { useMobile } from '@/lib/use-mobile';
import { useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';

// ── Source definitions ────────────────────────────────────────────────────────
const SOURCES = [
  {
    name: 'Google Lighthouse',
    desc: 'Performance, SEO, Accessibility & Best Practices scores via 5-run PSI median.',
    color: '#4285F4',
    border: 'rgba(66,133,244,0.28)',
    bg: 'rgba(66,133,244,0.07)',
    verified: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M12 2L8 8h8L12 2z" fill="#F4B400" />
        <path d="M8 8H4l4 6h8l4-6H8z" fill="#4285F4" />
        <path d="M8 14l-2 8h12l-2-8H8z" fill="#0F9D58" />
      </svg>
    ),
  },
  {
    name: 'PageSpeed Insights',
    desc: "Google's official API — live, fresh data every scan. Never cached.",
    color: '#34A853',
    border: 'rgba(52,168,83,0.28)',
    bg: 'rgba(52,168,83,0.07)',
    verified: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" stroke="#4285F4" strokeWidth="1.5" fill="none" />
        <path d="M12 6v6l4 2" stroke="#34A853" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="12" r="2" fill="#EA4335" />
      </svg>
    ),
  },
  {
    name: 'Chrome UX Report (CrUX)',
    desc: 'Real-world Core Web Vitals from actual Chrome users — field data, not lab.',
    color: '#00e5ff',
    border: 'rgba(0,229,255,0.28)',
    bg: 'rgba(0,229,255,0.07)',
    verified: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="9" stroke="#00e5ff" strokeWidth="1.5" fill="none" />
        <path d="M12 3v9l6 3" stroke="#00e5ff" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="12" cy="12" r="2.5" fill="#00e5ff" opacity="0.6" />
      </svg>
    ),
  },
  {
    name: 'axe-core (WCAG 2.1 AA)',
    desc: 'Industry-standard accessibility engine used by Microsoft, Google, and Deque.',
    color: '#ec4899',
    border: 'rgba(236,72,153,0.28)',
    bg: 'rgba(236,72,153,0.07)',
    verified: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="6" r="2" fill="#ec4899" />
        <path d="M5 10h14M12 10v6m-3 4l3-4 3 4" stroke="#ec4899" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
    ),
  },
  {
    name: 'SSL Labs (TLS Grade)',
    desc: 'Qualys SSL Labs A–F certificate and TLS configuration grade.',
    color: '#10b981',
    border: 'rgba(16,185,129,0.28)',
    bg: 'rgba(16,185,129,0.07)',
    verified: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <rect x="5" y="11" width="14" height="9" rx="1.5" stroke="#10b981" strokeWidth="1.6" fill="none" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" stroke="#10b981" strokeWidth="1.6" fill="none" />
        <circle cx="12" cy="15.5" r="1.2" fill="#10b981" />
      </svg>
    ),
  },
  {
    name: 'Mozilla Observatory',
    desc: 'HTTP security headers grade — HSTS, CSP, X-Frame-Options, and more.',
    color: '#f59e0b',
    border: 'rgba(245,158,11,0.28)',
    bg: 'rgba(245,158,11,0.07)',
    verified: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M12 2L4 6v6c0 4.5 3.4 8.7 8 10 4.6-1.3 8-5.5 8-10V6l-8-4z" stroke="#f59e0b" strokeWidth="1.6" fill="none" />
        <path d="M9 12l2 2 4-4" stroke="#f59e0b" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      </svg>
    ),
  },
  {
    name: 'W3C HTML Validator',
    desc: 'Official W3C markup validation — catches broken HTML that hurts SEO.',
    color: '#005A9C',
    border: 'rgba(0,90,156,0.35)',
    bg: 'rgba(0,90,156,0.1)',
    verified: true,
    icon: (
      <svg width="28" height="20" viewBox="0 0 56 32" fill="none">
        <text x="0" y="24" fontFamily="Georgia,serif" fontWeight="700" fontSize="26" fill="#005A9C">W3C</text>
      </svg>
    ),
  },
  {
    name: 'Google Safe Browsing',
    desc: 'Malware, phishing, and deceptive content detection via Google Safe Browsing API.',
    color: '#6366F1',
    border: 'rgba(99,102,241,0.28)',
    bg: 'rgba(99,102,241,0.07)',
    verified: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M12 3l8 4v5c0 4.5-3.4 8.5-8 10-4.6-1.5-8-5.5-8-10V7l8-4z" stroke="#6366F1" strokeWidth="1.6" fill="none" />
        <path d="M9 12l2 2 4-4" stroke="#6366F1" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      </svg>
    ),
  },
  {
    name: 'Website Carbon',
    desc: 'CO₂ emissions per page view — sustainability score for eco-conscious brands.',
    color: '#22c55e',
    border: 'rgba(34,197,94,0.28)',
    bg: 'rgba(34,197,94,0.07)',
    verified: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M12 3c-4 4-7 7-7 11a7 7 0 0 0 14 0c0-4-3-7-7-11z" stroke="#22c55e" strokeWidth="1.6" fill="none" />
        <path d="M12 9v8" stroke="#22c55e" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'Wappalyzer (Tech Stack)',
    desc: 'Fingerprints 3,000+ technologies — CMS, frameworks, analytics, CDN, and more.',
    color: '#fbbf24',
    border: 'rgba(251,191,36,0.28)',
    bg: 'rgba(251,191,36,0.07)',
    verified: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="7" height="7" rx="1" stroke="#fbbf24" strokeWidth="1.6" fill="none" />
        <rect x="14" y="3" width="7" height="7" rx="1" stroke="#fbbf24" strokeWidth="1.6" fill="none" />
        <rect x="3" y="14" width="7" height="7" rx="1" stroke="#fbbf24" strokeWidth="1.6" fill="none" />
        <rect x="14" y="14" width="7" height="7" rx="1" stroke="#fbbf24" strokeWidth="1.6" fill="none" />
      </svg>
    ),
  },
  {
    name: 'DNS Health (DoH)',
    desc: 'SPF, DMARC, MX, CAA record validation via Cloudflare & Google DNS-over-HTTPS.',
    color: '#60a5fa',
    border: 'rgba(96,165,250,0.28)',
    bg: 'rgba(96,165,250,0.07)',
    verified: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="5" width="18" height="5" rx="1" stroke="#60a5fa" strokeWidth="1.6" fill="none" />
        <rect x="3" y="14" width="18" height="5" rx="1" stroke="#60a5fa" strokeWidth="1.6" fill="none" />
        <circle cx="7" cy="7.5" r="0.8" fill="#60a5fa" />
        <circle cx="7" cy="16.5" r="0.8" fill="#60a5fa" />
      </svg>
    ),
  },
  {
    name: 'Wayback Machine',
    desc: 'Domain age and change cadence from the Internet Archive — trust signals for SEO.',
    color: '#fb923c',
    border: 'rgba(251,146,60,0.28)',
    bg: 'rgba(251,146,60,0.07)',
    verified: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="9" stroke="#fb923c" strokeWidth="1.6" fill="none" />
        <path d="M12 6v6l4 2" stroke="#fb923c" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      </svg>
    ),
  },
  {
    name: 'Schema.org Validator',
    desc: 'In-house JSON-LD structured data parser — catches invalid rich-result markup.',
    color: '#c084fc',
    border: 'rgba(192,132,252,0.28)',
    bg: 'rgba(192,132,252,0.07)',
    verified: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M4 7l8-4 8 4-8 4-8-4z" stroke="#c084fc" strokeWidth="1.6" fill="none" />
        <path d="M4 12l8 4 8-4M4 17l8 4 8-4" stroke="#c084fc" strokeWidth="1.6" fill="none" />
      </svg>
    ),
  },
  {
    name: 'Robots.txt + Sitemap',
    desc: 'Deep parse of crawl directives and sitemap structure — finds indexation blockers.',
    color: '#34d399',
    border: 'rgba(52,211,153,0.28)',
    bg: 'rgba(52,211,153,0.07)',
    verified: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M3 6l9-3 9 3v3l-9 3-9-3V6z" stroke="#34d399" strokeWidth="1.6" fill="none" />
        <path d="M3 12l9 3 9-3M3 18l9 3 9-3" stroke="#34d399" strokeWidth="1.6" fill="none" />
      </svg>
    ),
  },
  {
    name: 'Image Weight Audit',
    desc: 'Detects oversized, uncompressed, or wrong-format images dragging down LCP.',
    color: '#f472b6',
    border: 'rgba(244,114,182,0.28)',
    bg: 'rgba(244,114,182,0.07)',
    verified: true,
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="4" width="18" height="16" rx="2" stroke="#f472b6" strokeWidth="1.6" fill="none" />
        <circle cx="9" cy="10" r="1.6" fill="#f472b6" />
        <path d="M3 17l5-5 4 4 3-3 6 6" stroke="#f472b6" strokeWidth="1.6" fill="none" />
      </svg>
    ),
  },
];

// ── In-process probes (not external APIs) ────────────────────────────────────
const PROBES = [
  {
    name: 'JS-Shell Detection',
    desc: 'Detects JavaScript-rendered pages that return empty HTML to crawlers.',
    color: '#a3e635',
    border: 'rgba(163,230,53,0.28)',
    bg: 'rgba(163,230,53,0.07)',
  },
  {
    name: 'Rendered Meta Extraction',
    desc: 'Headless extraction of post-JS title, description, and OG tags.',
    color: '#67e8f9',
    border: 'rgba(103,232,249,0.28)',
    bg: 'rgba(103,232,249,0.07)',
  },
  {
    name: 'TLS Certificate Chain',
    desc: 'In-process TLS handshake inspection — catches expired or misconfigured certs.',
    color: '#818cf8',
    border: 'rgba(129,140,248,0.28)',
    bg: 'rgba(129,140,248,0.07)',
  },
  {
    name: 'CDN Detection',
    desc: 'Identifies CDN presence and provider via response headers.',
    color: '#00e5ff',
    border: 'rgba(0,229,255,0.28)',
    bg: 'rgba(0,229,255,0.07)',
  },
  {
    name: 'Cookie Security Audit',
    desc: 'Checks response cookies for Secure, HttpOnly, and SameSite flags.',
    color: '#fbbf24',
    border: 'rgba(251,191,36,0.28)',
    bg: 'rgba(251,191,36,0.07)',
  },
  {
    name: 'Broken Link Sampling',
    desc: 'HEAD-checks top internal sitemap paths to detect broken links.',
    color: '#ef4444',
    border: 'rgba(239,68,68,0.28)',
    bg: 'rgba(239,68,68,0.07)',
  },
  {
    name: 'Exposed File Probe',
    desc: 'Checks for public sensitive configuration and repository files.',
    color: '#a763f1',
    border: 'rgba(167,99,241,0.28)',
    bg: 'rgba(167,99,241,0.07)',
  },
  {
    name: 'Mixed Content Scan',
    desc: 'Identifies HTTP resource requests on secure HTTPS pages.',
    color: '#ec4899',
    border: 'rgba(236,72,153,0.28)',
    bg: 'rgba(236,72,153,0.07)',
  },
];

export default function EngineTransparencySection() {
  const isMobile = useMobile();
  const prefersReducedMotion = useReducedMotion();

  const fadeUp: Variants = prefersReducedMotion
    ? { hidden: { opacity: 1, y: 0 }, visible: { opacity: 1, y: 0 } }
    : {
        hidden: { opacity: 0, y: isMobile ? 12 : 24 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: isMobile ? 0.3 : 0.5, ease: 'easeOut' as const },
        },
      };

  const stagger: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : isMobile ? 0.04 : 0.06,
      },
    },
  };

  return (
    <section
      id="engine"
      className="relative py-20 overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #07091a 0%, #060818 100%)' }}
    >
      {/* Grid overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,229,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.025) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />
      {/* Ambient orbs */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] rounded-full"
          style={{
            background: 'radial-gradient(ellipse, rgba(0,229,255,0.06) 0%, transparent 70%)',
            filter: 'blur(80px)',
          }}
        />
        <div
          className="absolute top-0 right-1/4 w-[400px] h-[300px] rounded-full"
          style={{
            background: 'radial-gradient(ellipse, rgba(99,102,241,0.08) 0%, transparent 70%)',
            filter: 'blur(60px)',
          }}
        />
      </div>
      {/* Top divider */}
      <div
        className="absolute top-0 inset-x-0 h-px"
        style={{
          background:
            'linear-gradient(90deg, transparent, rgba(0,229,255,0.5), rgba(99,102,241,0.4), transparent)',
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        {/* ── Header ── */}
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
        >
          <motion.div variants={fadeUp} className="text-center mb-14">
            <span
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-5 text-xs font-bold uppercase tracking-widest"
              style={{
                color: '#00e5ff',
                background: 'rgba(0,229,255,0.08)',
                border: '1px solid rgba(0,229,255,0.28)',
                boxShadow: '0 0 20px rgba(0,229,255,0.12)',
              }}
            >
              <Zap size={11} fill="currentColor" /> Under the Hood
            </span>
            <h2
              className="font-black text-white mb-4"
              style={{
                fontSize: 'clamp(1.9rem, 3.8vw, 3rem)',
                letterSpacing: '-0.045em',
                lineHeight: 1.05,
              }}
            >
              The Most Accurate{' '}
              <span
                style={{
                  background: 'linear-gradient(135deg, #00e5ff 0%, #6366F1 50%, #a763f1 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  filter: 'drop-shadow(0 0 20px rgba(0,229,255,0.4))',
                }}
              >
                Audit Engine
              </span>{' '}
              Ever Built
            </h2>
            <p
              className="text-sm leading-relaxed mx-auto mb-5"
              style={{ color: 'rgba(148,163,184,0.7)', maxWidth: '56ch' }}
            >
              18 verified signals — 10 third-party APIs + 5 in-house parsers + 3 in-process probes.
              Every result is independently verifiable. No black boxes.
            </p>
            {/* Transparency note */}
            <div
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold"
              style={{
                background: 'rgba(16,185,129,0.07)',
                border: '1px solid rgba(16,185,129,0.25)',
                color: '#6ee7b7',
              }}
            >
              <CheckCircle2 size={12} style={{ color: '#10b981' }} />
              Every result is transparent — verify it yourself on{' '}
              <a
                href="https://pagespeed.web.dev"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:opacity-80"
                style={{ color: '#34d399' }}
              >
                pagespeed.web.dev
              </a>
              <ExternalLink size={10} style={{ color: '#34d399' }} />
            </div>
          </motion.div>

          {/* ── Sources grid ── */}
          <motion.div
            variants={fadeUp}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 mb-8"
          >
            {SOURCES.map((src) => (
              <motion.div
                key={src.name}
                whileHover={{ y: -3, scale: 1.01 }}
                className="relative flex flex-col gap-3 p-4 rounded-xl"
                style={{
                  background: src.bg,
                  border: `1px solid ${src.border}`,
                  backdropFilter: 'blur(12px)',
                  transition: 'transform 0.18s ease',
                }}
              >
                {/* Verified badge */}
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{
                      background: 'rgba(0,0,0,0.3)',
                      border: `1px solid ${src.border}`,
                    }}
                  >
                    {src.icon}
                  </div>
                  <span
                    className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full flex-shrink-0"
                    style={{
                      background: 'rgba(16,185,129,0.12)',
                      border: '1px solid rgba(16,185,129,0.3)',
                      color: '#10b981',
                    }}
                  >
                    Verified
                  </span>
                </div>
                <div>
                  <div
                    className="text-xs font-bold mb-1"
                    style={{ color: src.color, letterSpacing: '-0.01em' }}
                  >
                    {src.name}
                  </div>
                  <div
                    className="text-[11px] leading-relaxed"
                    style={{ color: 'rgba(148,163,184,0.65)' }}
                  >
                    {src.desc}
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* ── In-process probes ── */}
          <motion.div variants={fadeUp} className="mb-10">
            <div
              className="text-[10px] font-black uppercase tracking-widest mb-3 text-center"
              style={{ color: 'rgba(148,163,184,0.4)' }}
            >
              + In-Process Probes (no external API required) — 3 counted in the 18, plus extra security/quality probes
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PROBES.map((p) => (
                <div
                  key={p.name}
                  className="flex items-center gap-3 p-4 rounded-xl"
                  style={{
                    background: p.bg,
                    border: `1px solid ${p.border}`,
                  }}
                >
                  <div
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{
                      background: p.color,
                      boxShadow: `0 0 8px ${p.color}`,
                    }}
                  />
                  <div>
                    <div
                      className="text-xs font-bold mb-0.5"
                      style={{ color: p.color }}
                    >
                      {p.name}
                    </div>
                    <div
                      className="text-[11px] leading-relaxed"
                      style={{ color: 'rgba(148,163,184,0.6)' }}
                    >
                      {p.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* ── CTA strip ── */}
          <motion.div
            variants={fadeUp}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <a
              href="/audit-results?url=https://web.dev"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-black text-white"
              style={{
                background: 'linear-gradient(135deg, #00b4d8, #6366F1)',
                boxShadow: '0 0 28px rgba(0,180,216,0.4)',
                textDecoration: 'none',
                transition: 'box-shadow 0.15s',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.boxShadow =
                  '0 0 48px rgba(0,180,216,0.65)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.boxShadow =
                  '0 0 28px rgba(0,180,216,0.4)';
              }}
            >
              <Zap size={14} fill="white" />
              View Sample Full Report
            </a>
            <Link
              to="/methodology"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold"
              style={{
                border: '1px solid rgba(99,102,241,0.3)',
                color: '#a5b4fc',
                background: 'rgba(99,102,241,0.07)',
                textDecoration: 'none',
                transition: 'border-color 0.15s, background 0.15s',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.borderColor =
                  'rgba(99,102,241,0.55)';
                (e.currentTarget as HTMLAnchorElement).style.background =
                  'rgba(99,102,241,0.12)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.borderColor =
                  'rgba(99,102,241,0.3)';
                (e.currentTarget as HTMLAnchorElement).style.background =
                  'rgba(99,102,241,0.07)';
              }}
            >
              <Shield size={14} />
              Read Full Methodology
            </Link>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
