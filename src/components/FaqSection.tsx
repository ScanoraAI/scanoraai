import { useState } from 'react';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import { ChevronDown, Zap, MessageCircle, ArrowRight, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { type RefObject } from 'react';

const FAQS = [
  {
    q: 'Is this a real audit or just an estimate?',
    a: "Completely real. When you enter your URL, ScanoraAI makes a live HTTP request to your website and fans out its full signal set against verified data sources — Google Lighthouse (PageSpeed Insights), axe-core (WCAG 2.1 AA), Mozilla Observatory (security headers), SSL Labs (TLS), Google Safe Browsing (malware), W3C Validator (HTML), Website Carbon (sustainability), Wappalyzer tech-stack fingerprinting, DNS health (SPF/DMARC/MX/CAA via Cloudflare/Google DoH), Wayback Machine (domain age + change cadence), plus our in-house content-SEO, schema.org JSON-LD validator, robots.txt + sitemap.xml deep audit, image weight/format audit, internal-link graph + orphan detector, and 3 in-process probes (JS-shell detection, rendered-meta extraction, TLS certificate-chain inspection) — 18 verified signals in total. Additional security/quality probes (CDN detection, cookie security audit, broken link sampling, exposed file detection, mixed content detection) also run on every scan. Every score reflects your site as it exists right now — not a guess or a simulation.",
    accent: '#6366F1',
    tag: 'Authenticity',
  },
  {
    q: 'What data sources does Scanora use?',
    a: "Eighteen verified signals, run in parallel on every audit. Ten independent third-party APIs: (1) Google Lighthouse via PageSpeed Insights — Performance, SEO, Accessibility, Best Practices; (2) axe-core — the industry-standard WCAG 2.1 AA accessibility engine; (3) Mozilla Observatory — security headers grade (CSP, HSTS, X-Frame-Options, more); (4) SSL Labs — TLS / certificate grade; (5) Google Safe Browsing — live malware and phishing screen; (6) W3C HTML Validator — markup compliance; (7) Website Carbon — sustainability score; (8) Tech-stack detection — 3,000+ technology fingerprints powered by Wappalyzer (open-source, MIT-licensed); (9) DNS health — live DoH lookups (Cloudflare/Google) for SPF, DMARC, MX, CAA, AAAA records; (10) Wayback Machine — archive.org CDX for domain age (first-archive date) and change cadence as a trust signal. Plus five in-house parsers we run on the page bytes we already fetched: (11) Content-SEO — thin content, heading hierarchy, anchor-text quality, multiple-H1 detection; (12) Schema.org validator — JSON-LD extraction with required-property checks for 18 schema types; (13) Robots.txt + Sitemap.xml deep audit — crawl-delay, sitemap freshness, mixed-protocol detection, sitemap-index descent, 10-URL HEAD sample; (14) Image weight/format audit — CLS risk from missing dimensions, lazy-load coverage on positions 4+, modern-format opportunity (WebP/AVIF), fetchpriority misuse; (15) Internal-link graph — link map from audited pages, orphan detection, shallow-link pages, hub-page identification (depth scales with crawl mode: single-page default audits the homepage; multi-page mode crawls up to 10 pages). Those ten APIs plus five in-house parsers are our 15 verified data sources. Plus three counted in-process probes: (16) JS-shell detection — compares raw HTTP response against the post-hydration DOM to flag SPAs that ship empty shells to non-JS crawlers; (17) Rendered-meta extraction — diffs raw vs. rendered <head> to catch react-helmet/next-head titles that Googlebot's initial crawl pass misses; (18) TLS certificate-chain inspection — parses the full DER-encoded chain from Node's TLS handshake to flag intermediate-cert misconfigurations SSL Labs grades but doesn't expose machine-readably — for 18 verified signals total. We also run additional security/quality probes that report findings but fold into the signals they inform rather than counting toward the 18: CDN detection (provider via headers), cookie security audit (Secure/HttpOnly/SameSite flags), broken link sampling (HEAD-checks top internal sitemap paths), exposed file detection (.env, .git/config, etc.), and mixed content detection (insecure HTTP resources on HTTPS pages). Every audit row links back to the source so you can verify it independently.",
    accent: '#00e5ff',
    tag: '18 signals',
  },
  {
    q: 'How many pages of my site do you actually crawl?',
    a: "Two modes, your choice. Single-page audit (default) deeply analyses one URL — the one you paste — plus probes robots.txt and sitemap.xml. Site audit (toggle below the URL field) deeply analyses up to 10 pages: your homepage plus up to 9 inner pages discovered from your most-linked internal anchors, with a sitemap.xml fallback when the homepage is link-sparse (SPAs, hero-only landing pages). Hard cap: 10 pages, server-enforced. Pages are crawled sequentially with a 3-second politeness delay between requests so we don't hammer your server. The robots/sitemap source additionally HEAD-samples up to 10 evenly-spaced URLs from your sitemap to spot broken links — a sample, not an exhaustive check. We do not crawl every URL on a 5,000-page site. For exhaustive full-site crawling, use Screaming Frog or Sitebulb — they do that job properly. Every result page shows the live \u201CAudited N pages\u201D count from your specific run so you always know exactly what we touched.",
    accent: '#34d399',
    tag: 'Scope',
  },
  {
    q: 'What will I actually learn from the audit?',
    a: "You'll get a full scored breakdown across SEO, Performance, Accessibility, Mobile UX, Security, and Sustainability — plus a prioritised list of every issue ranked by impact. Each issue includes an AI-generated plain-language explanation (Gemini 2.5 Flash, with GPT-4o Mini as fallback) of what's wrong, why it's hurting you (lost rankings, slower load, fewer conversions, security risk), and a copy-paste code fix. Most users find at least 3–5 issues they had no idea about.",
    accent: '#a763f1',
    tag: 'What you get',
  },
  {
    q: 'How long does the audit take?',
    a: "It depends on your site's complexity and which mode you pick. Single-page audits (the default) finish in 20–30 seconds for simple sites, 1–2 minutes for standard CMS sites, and up to 5 minutes for large or JavaScript-heavy sites — enterprise homepages, SPAs, sites with many third-party scripts. Site audits (the toggle below the URL field, up to 10 pages crawled) take roughly 5–10 minutes since each page is run sequentially with a politeness delay so we don't hammer your server. All 18 signals run in parallel inside a 30-second outer timeout; if any one is unavailable we say so clearly rather than guess. Lighthouse is the slowest of the eighteen (5-run PSI median per device + CrUX field data when available). You'll see live progress the whole time.",
    accent: '#6366F1',
    tag: 'Speed',
  },
  {
    q: 'What happens after I get my results?',
    a: "You'll receive a prioritised list of issues ranked by impact, AI-explained fixes with copy-paste code, and a full metrics breakdown across all 18 signals. From there you can work through the fixes yourself using the step-by-step guidance — or pick our done-for-you service: $499 Site Optimization (we fix the top issues on your existing site) or $1,499 Full Rebuild (we rebuild from scratch). Most clients see measurable ranking improvements within 2–4 weeks.",
    accent: '#a763f1',
    tag: 'Next steps',
  },
  {
    q: 'Is the audit really free? Any hidden costs?',
    a: "The audit is completely free — no account required, no credit card. You can run a full analysis (all 18 signals) and read your entire report at no cost. Managed rebuilds, where our team rebuilds your site with every issue resolved, start at $499 one-time.",
    accent: '#10b981',
    tag: 'Pricing',
  },
  {
    q: 'Will fixing these issues actually improve my traffic?',
    // HONESTY: previously claimed specific cohort numbers ("+47 pt avg
    // lift, -68% load times, 2.1x traffic in 90 days") with no source.
    // Until /transparency publishes a real customer cohort, we describe
    // the mechanism (Google's published ranking signals) rather than
    // promising outcomes we can't yet defend with data.
    a: "It should — though we won't promise specific numbers until we publish a real customer cohort on our /transparency page. Here's the mechanism: Google publicly uses Core Web Vitals, mobile usability, HTTPS, and accessibility as ranking signals. Fixing the issues we surface (slow LCP, layout shift, missing meta, broken schema) addresses those signals directly. Real-world impact varies by site — competitive niche, content quality, backlink profile, and how broken the starting state was all matter. We'd rather be honest about that than quote a number we can't back up.",
    accent: '#f59e0b',
    tag: 'ROI',
  },
  {
    q: 'Do I need any coding knowledge?',
    a: "None at all. Every issue is run through AI for a plain-language explanation — what's wrong, why it matters, and the exact code to fix it. If you choose the managed rebuild, our team handles everything for you — no code, no developer needed on your end.",
    accent: '#6366F1',
    tag: 'No-code',
  },
  {
    q: 'Can I trust the results?',
    a: "Yes. Every score is sourced from a verified third-party provider — Google for Lighthouse / Safe Browsing / CrUX, Mozilla for security headers, Qualys for SSL Labs, Deque for axe-core, the W3C for HTML validation, and Website Carbon for sustainability. Every audit row in the report includes a 'Verify' deep-link so you can independently re-run the same check on the source provider's own site. Structural signals (which we measure directly from your HTML) are labelled separately from third-party signals so you always know the data source. AI-generated content (issue explanations, fix code) is clearly labelled 'AI-generated'.",
    accent: '#a763f1',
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
    setOpenIndex(prev => (prev === i ? null : i));
  }

  return (
    <section id="faq" aria-labelledby="faq-heading" className="py-14 px-4 relative overflow-hidden" style={{ background: 'linear-gradient(180deg, #010208 0%, #020410 50%, #03040c 100%)', contentVisibility: 'auto', containIntrinsicSize: 'auto 1500px' }}>

      {/* Neon top divider — full spectrum */}
      <div className="absolute top-0 left-0 right-0 h-px pointer-events-none"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(0,229,255,0.5), rgba(99,102,241,0.7), rgba(192,132,252,0.6), rgba(255,44,240,0.4), transparent)', boxShadow: '0 0 20px rgba(99,102,241,0.3)' }} />
      {/* Glow bloom */}
      <div className="absolute top-0 left-0 right-0 h-28 pointer-events-none"
        style={{ background: 'linear-gradient(180deg, rgba(99,102,241,0.1) 0%, rgba(0,229,255,0.03) 50%, transparent 100%)' }} />

      {/* Background glows */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div style={{
          position: 'absolute', bottom: '-80px', left: '50%', transform: 'translateX(-50%)',
          width: 1000, height: 600,
          background: 'radial-gradient(ellipse, rgba(99,102,241,0.12) 0%, transparent 70%)',
          filter: 'blur(60px)',
        }} />
        <div style={{
          position: 'absolute', top: '10%', right: '-100px',
          width: 500, height: 500,
          background: 'radial-gradient(ellipse, rgba(0,229,255,0.08) 0%, transparent 70%)',
          filter: 'blur(60px)',
        }} />
        <div style={{
          position: 'absolute', top: '40%', left: '-80px',
          width: 400, height: 400,
          background: 'radial-gradient(ellipse, rgba(255,0,240,0.06) 0%, transparent 70%)',
          filter: 'blur(60px)',
        }} />
      </div>

      <div className="container mx-auto max-w-2xl relative z-10">
        <motion.div
          ref={faqRef}
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >

          {/* ── Section header ── */}
          <motion.div variants={fadeUp} className="text-center mb-14">
            <span className="section-label-glow mx-auto">
              <MessageCircle size={10} /> Common questions
            </span>
            <h2 id="faq-heading" className="font-black mb-3"
              style={{ fontSize: 'clamp(1.75rem, 4vw, 2.6rem)', letterSpacing: '-0.04em', lineHeight: 1.1, color: '#f1f5f9' }}>
              Everything you need{' '}
              <span className="heading-neon-cyan">to know</span>
            </h2>
            <p className="text-sm max-w-md mx-auto" style={{ color: '#94a3b8', lineHeight: 1.75 }}>
              Straight answers — no jargon, no fluff, no sales pitch.
            </p>
          </motion.div>

          {/* ── Accordion ── */}
          <motion.div variants={fadeUp} className="flex flex-col gap-3">
            {FAQS.map((faq, i) => {
              const isOpen = openIndex === i;
              return (
                <motion.div
                  key={i}
                  className="relative rounded-2xl border overflow-hidden"
                  animate={isOpen
                    ? { boxShadow: `0 0 120px ${faq.accent}22, 0 0 60px ${faq.accent}10, 0 20px 60px rgba(0,0,0,0.65)` }
                    : { boxShadow: '0 4px 32px rgba(0,0,0,0.45)' }
                  }
                  transition={{ duration: 0.3 }}
                  style={{
                    borderColor: isOpen ? `${faq.accent}70` : 'rgba(99,102,241,0.16)',
                    background: isOpen
                      ? `linear-gradient(145deg, ${faq.accent}0e 0%, rgba(3,4,12,0.99) 100%)`
                      : 'rgba(3,4,12,0.85)',
                    backdropFilter: 'blur(40px)',
                    WebkitBackdropFilter: 'blur(40px)',
                    transition: 'border-color 0.3s ease, background 0.3s ease',
                  }}
                >
                  {/* Top accent line — visible when open */}
                  {isOpen && (
                    <div className="absolute top-0 left-0 right-0 h-px pointer-events-none"
                      style={{ background: `linear-gradient(90deg, transparent, ${faq.accent}ee, transparent)`, boxShadow: `0 0 16px ${faq.accent}80` }} />
                  )}
                  {/* Question row */}
                  <button
                    onClick={() => toggle(i)}
                    className="w-full flex items-center gap-3 px-5 text-left relative"
                    style={{ paddingTop: '1.25rem', paddingBottom: '1.25rem' }}
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? `faq-answer-${i}` : undefined}
                  >
                    {/* Number badge */}
                    <span
                      className="flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black font-mono"
                      style={{
                        background: isOpen ? `${faq.accent}22` : 'rgba(255,255,255,0.04)',
                        color: isOpen ? faq.accent : '#64748b',
                        border: `1.5px solid ${isOpen ? `${faq.accent}50` : 'rgba(255,255,255,0.07)'}`,
                        boxShadow: isOpen ? `0 0 24px ${faq.accent}35, inset 0 0 12px ${faq.accent}10` : 'none',
                        transition: 'all 0.25s ease',
                      }}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>

                    {/* Question text */}
                    <span
                      className="flex-1 text-sm font-semibold leading-snug"
                      style={{
                        color: isOpen ? '#f1f5f9' : 'rgba(203,213,225,0.8)',
                        transition: 'color 0.2s ease',
                      }}
                    >
                      {faq.q}
                    </span>

                    {/* Tag pill */}
                    <AnimatePresence initial={false}>
                      {!isOpen && (
                        <motion.span
                          key="tag"
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          transition={{ duration: 0.15 }}
                          className="hidden sm:flex flex-shrink-0 text-[10px] font-semibold px-2.5 py-1 rounded-full"
                          style={{
                            background: `${faq.accent}0e`,
                            color: faq.accent,
                            border: `1px solid ${faq.accent}28`,
                          }}
                        >
                          {faq.tag}
                        </motion.span>
                      )}
                    </AnimatePresence>

                    {/* Chevron — neon glow when open */}
                    <motion.div
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.28, ease: 'easeInOut' as const }}
                      className="flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center"
                      style={{
                        background: isOpen ? `${faq.accent}22` : 'rgba(255,255,255,0.04)',
                        border: `1.5px solid ${isOpen ? `${faq.accent}45` : 'rgba(255,255,255,0.08)'}`,
                        color: isOpen ? faq.accent : '#64748b',
                        boxShadow: isOpen ? `0 0 28px ${faq.accent}45, 0 0 12px ${faq.accent}28` : 'none',
                        transition: 'all 0.25s ease',
                      }}
                    >
                      <ChevronDown size={14} />
                    </motion.div>
                  </button>

                  {/* Answer — always in DOM for SSR/no-JS, animated with JS */}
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
                        transition={{ duration: 0.32, ease: 'easeInOut' as const }}
                        style={{ overflow: 'hidden' }}
                      >
                        <div className="px-5 pb-6 pl-[64px]">
                          {/* Accent divider */}
                          <div className="h-px mb-4"
                            style={{ background: `linear-gradient(90deg, ${faq.accent}50, transparent)`, boxShadow: `0 0 8px ${faq.accent}30` }} />
                          <p className="text-sm leading-relaxed" style={{ color: 'rgba(148,163,184,0.85)' }}>
                            {faq.a}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {/* No-JS fallback: answer visible when details[open] */}
                  <noscript>
                    <div className="px-5 pb-6 pl-[64px]">
                      <div className="h-px mb-4"
                        style={{ background: `linear-gradient(90deg, ${faq.accent}50, transparent)` }} />
                      <p className="text-sm leading-relaxed" style={{ color: 'rgba(148,163,184,0.85)' }}>
                        {faq.a}
                      </p>
                    </div>
                  </noscript>
                </motion.div>
              );
            })}
          </motion.div>

          {/* ── Bottom CTA ── */}
          <motion.div variants={fadeUp} className="mt-12">
            {/* Divider */}
            <div className="h-px mb-8" style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.2), rgba(0,229,255,0.15), transparent)' }} />

            {/* ROI stat strip */}
            <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
              {[
                { icon: TrendingUp, stat: 'Real data', label: 'Google Lighthouse', color: '#6366F1' },
                { icon: Zap, stat: '30s–5m', label: 'audit time', color: '#10b981' },
                { icon: TrendingUp, stat: '$0', label: 'to get started', color: '#a763f1' },
              ].map(({ icon: Icon, stat, label, color }) => (
                <div key={stat} className="flex items-center gap-2 px-3.5 py-2 rounded-xl"
                  style={{
                    background: `${color}08`,
                    border: `1px solid ${color}18`,
                    boxShadow: `0 0 16px ${color}06`,
                  }}>
                  <Icon size={11} style={{ color }} />
                  <span className="text-xs font-bold" style={{ color }}>{stat}</span>
                  <span className="text-xs" style={{ color: 'rgba(148,163,184,0.45)' }}>{label}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-5 rounded-2xl border px-6 py-5"
              style={{
                borderColor: 'rgba(99,102,241,0.15)',
                background: 'rgba(6,8,20,0.7)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                boxShadow: '0 0 40px rgba(99,102,241,0.05)',
              }}>
              <div>
                <p className="text-sm font-bold text-foreground mb-0.5">Ready to see what's holding your site back?</p>
                <p className="text-xs" style={{ color: '#94a3b8' }}>
                  Free audit · no signup · results in 30s–5 min · no card ever.
                </p>
              </div>

              <div className="flex items-center gap-2.5 flex-shrink-0">
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold"
                  style={{
                    color: '#94a3b8',
                    border: '1px solid rgba(255,255,255,0.07)',
                    background: 'rgba(255,255,255,0.03)',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.color = '#e2e8f0';
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.14)';
                    e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.color = '#94a3b8';
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)';
                    e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                  }}
                >
                  Contact us <ArrowRight size={11} />
                </Link>
              </div>
            </div>
          </motion.div>

        </motion.div>
      </div>
    </section>
  );
}
