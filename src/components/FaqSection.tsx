import { useState } from 'react';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import { ChevronDown, Zap, MessageCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { type RefObject } from 'react';
import { engineConfig } from '@/lib/engine-config';

const FAQS = [
  {
    q: 'Is this a real audit or just an estimate?',
    a: "Completely real. When you enter your URL, ScanoraAI makes a live HTTP request to your website and fans out 18 counted checks against verified data sources — Google Lighthouse (PageSpeed Insights), axe-core (WCAG 2.1 AA), Mozilla Observatory (security headers), SSL Labs (TLS), Google Safe Browsing (malware), W3C Validator (HTML), Website Carbon (sustainability), Wappalyzer tech-stack fingerprinting, DNS health (SPF/DMARC/MX/CAA via Cloudflare/Google DoH), Wayback Machine (domain age + change cadence), plus our in-house content-SEO, schema.org JSON-LD validator, robots.txt + sitemap.xml deep audit, image weight/format audit, internal-link graph + orphan detector, and three counted in-process probes (JS-shell detection, rendered-meta extraction, TLS certificate-chain inspection), plus five supplementary probes (CDN detection, cookie security audit, broken link sampling, exposed file detection, mixed content detection) that report inside those signals without being counted. Every score reflects your site as it exists right now — not a guess or a simulation.",
    accent: '#818cf8',
    tag: 'Authenticity',
  },
  {
    q: 'What data sources does Scanora use?',
    a: "Eighteen counted signals from fifteen verified data sources, run in parallel on every audit. Ten independent third-party APIs: (1) Google Lighthouse via PageSpeed Insights — Performance, SEO, Accessibility, Best Practices; (2) axe-core — the industry-standard WCAG 2.1 AA accessibility engine; (3) Mozilla Observatory — security headers grade (CSP, HSTS, X-Frame-Options, more); (4) SSL Labs — TLS / certificate grade; (5) Google Safe Browsing — live malware and phishing screen; (6) W3C HTML Validator — markup compliance; (7) Website Carbon — sustainability score; (8) Tech-stack detection — 3,000+ technology fingerprints powered by Wappalyzer (open-source, MIT-licensed); (9) DNS health — live DoH lookups (Cloudflare/Google) for SPF, DMARC, MX, CAA, AAAA records; (10) Wayback Machine — archive.org CDX for domain age (first-archive date) and change cadence as a trust signal. Plus five in-house parsers we run on the page bytes we already fetched: (11) Content-SEO — thin content, heading hierarchy, anchor-text quality, multiple-H1 detection; (12) Schema.org validator — JSON-LD extraction with required-property checks for 18 schema types; (13) Robots.txt + Sitemap.xml deep audit — crawl-delay, sitemap freshness, mixed-protocol detection, sitemap-index descent, 10-URL HEAD sample; (14) Image weight/format audit — CLS risk from missing dimensions, lazy-load coverage on positions 4+, modern-format opportunity (WebP/AVIF), fetchpriority misuse; (15) Internal-link graph — link map from audited pages, orphan detection, shallow-link pages, hub-page identification (depth scales with crawl mode: single-page default audits the homepage; multi-page mode crawls up to 10 pages). Plus three counted in-process probes: (16) JS-shell detection — compares raw HTTP response against the post-hydration DOM to flag SPAs that ship empty shells to non-JS crawlers; (17) Rendered-meta extraction — diffs raw vs. rendered <head> to catch react-helmet/next-head titles that Googlebot's initial crawl pass misses; (18) TLS certificate-chain inspection — parses the full DER-encoded chain from Node's TLS handshake to flag intermediate-cert misconfigurations SSL Labs grades but doesn't expose machine-readably. Five further probes also run on every scan and report inside those signals without being counted: (19) CDN detection — identifies CDN presence and provider via headers; (20) Cookie security audit — checks for Secure, HttpOnly, and SameSite flags; (21) Broken link sampling — HEAD-checks top internal sitemap paths for broken links; (22) Exposed file detection — checks for public sensitive files (.env, .git/config, etc.); (23) Mixed content detection — finds insecure HTTP resources loaded on HTTPS pages. Every audit row links back to the source so you can verify it independently.",
    accent: '#22d3ee',
    tag: `${engineConfig.signalCount} sources`,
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
    accent: '#a5b4fc',
    tag: 'What you get',
  },
  {
    q: 'How long does the audit take?',
    a: "It depends on your site's complexity and which mode you pick. Single-page audits (the default) finish in 20–30 seconds for simple sites, 1–2 minutes for standard CMS sites, and up to 5 minutes for large or JavaScript-heavy sites — enterprise homepages, SPAs, sites with many third-party scripts. Site audits (the toggle below the URL field, up to 10 pages crawled) take roughly 5–10 minutes since each page is run sequentially with a politeness delay so we don't hammer your server. All 18 counted signals run in parallel inside a 30-second outer timeout; if any one is unavailable we say so clearly rather than guess. Lighthouse is the slowest of the eighteen (5-run PSI median per device + CrUX field data when available). You'll see live progress the whole time.",
    accent: '#818cf8',
    tag: 'Speed',
  },
  {
    q: 'What happens after I get my results?',
    a: "You'll receive a prioritised list of issues ranked by impact, AI-explained fixes with copy-paste code, and a full metrics breakdown across all 18 counted signals. From there you can work through the fixes yourself using the step-by-step guidance — unlock the Full Fix Plan + PDF for $9 one-time, automate weekly checks for $29/mo, or pick the done-for-you service: $499 Site Optimization (top issues fixed on your existing site) or $1,499 Full Rebuild.",
    accent: '#a5b4fc',
    tag: 'Next steps',
  },
  {
    q: 'Is the audit really free? Any hidden costs?',
    a: "The audit is completely free — no account required, no credit card. You can run a full analysis (all 18 counted signals) and read your top findings at no cost. Optional upgrades start at $9 one-time for the Full Fix Plan + PDF, $29/mo for Weekly Shield, and $499 one-time for done-for-you Site Optimization.",
    accent: '#34d399',
    tag: 'Pricing',
  },
  {
    q: 'Will fixing these issues actually improve my traffic?',
    a: "It should — though I won't promise specific numbers without published cohort data on /transparency. Here's the mechanism: Google publicly uses Core Web Vitals, mobile usability, HTTPS, and accessibility as ranking signals. Fixing the issues surfaced here (slow LCP, layout shift, missing meta, broken schema) addresses those signals directly. Real-world impact varies by niche, content quality, backlink profile, and starting state.",
    accent: '#fbbf24',
    tag: 'ROI',
  },
  {
    q: 'Do I need any coding knowledge?',
    a: "None at all. Every issue is run through AI for a plain-language explanation — what's wrong, why it matters, and the exact code to fix it. If you choose the done-for-you option, it's handled end-to-end — no code or developer needed on your end.",
    accent: '#818cf8',
    tag: 'No-code',
  },
  {
    q: 'Can I trust the results?',
    a: "Yes. Every score is sourced from a verified third-party provider — Google for Lighthouse / Safe Browsing / CrUX, Mozilla for security headers, Qualys for SSL Labs, Deque for axe-core, the W3C for HTML validation, and Website Carbon for sustainability. Every audit row in the report includes a 'Verify' deep-link so you can independently re-run the same check on the source provider's own site. Structural signals (measured directly from your HTML) are labelled separately from third-party signals. AI-generated explanations and fix code are clearly labelled 'AI-generated'.",
    accent: '#22d3ee',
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
    setOpenIndex((prev) => (prev === i ? null : i));
  }

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="bx-section-rule py-20 sm:py-24 px-4 sm:px-6 relative overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #05070f 0%, #070b18 100%)',
        contentVisibility: 'auto',
        containIntrinsicSize: 'auto 1200px',
      }}
    >
      <div
        aria-hidden="true"
        className="bx-mega-ghost"
        style={{
          fontSize: 'clamp(7rem, 22vw, 18rem)',
          top: '0.1em',
          left: '-2%',
        }}
      >
        FAQ
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        <motion.div
          ref={faqRef}
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 'some' }}
          className="grid grid-cols-1 lg:grid-cols-[0.82fr_1.18fr] gap-10 lg:gap-14 items-start"
        >
          {/* Left Sticky Editorial Column */}
          <motion.div variants={fadeUp} className="lg:sticky lg:top-28">
            <span className="bx-eyebrow mb-4">
              <MessageCircle size={12} /> Common Questions
            </span>
            <h2
              id="faq-heading"
              className="bx-display mb-4"
              style={{ fontSize: 'clamp(3rem, 6.2vw, 5.2rem)', color: '#f8fafc' }}
            >
              Everything you{' '}
              <span className="bx-grad-electric">need to know.</span>
            </h2>
            <p className="text-sm sm:text-base leading-relaxed mb-7 max-w-md" style={{ color: '#a5b4cf' }}>
              Straight answers about methodology, pricing, timing, and what ScanoraAI can — and cannot — claim.
            </p>

            <div className="bx-card p-5 space-y-3.5 max-w-md">
              {[
                { icon: ShieldCheck, stat: '83/100', label: 'Published self-audit (30 Dec 2026)', color: '#fbbf24' },
                { icon: Zap, stat: '30s–5m', label: 'Single-page audit runtime', color: '#22d3ee' },
                { icon: MessageCircle, stat: '$0', label: 'To run your first audit', color: '#34d399' },
              ].map(({ icon: Icon, stat, label, color }) => (
                <div key={stat} className="flex items-center gap-3">
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: `${color}18`, border: `1px solid ${color}40`, color }}
                  >
                    <Icon size={16} />
                  </span>
                  <div className="flex items-baseline gap-2 min-w-0">
                    <span className="font-bold tabular-nums text-sm" style={{ color }}>
                      {stat}
                    </span>
                    <span className="text-xs truncate" style={{ color: '#cbd5e1' }}>
                      {label}
                    </span>
                  </div>
                </div>
              ))}
              <div className="pt-3 border-t flex items-center justify-between gap-2" style={{ borderColor: 'rgba(124,140,255,0.16)' }}>
                <span className="text-xs" style={{ color: '#94a3b8' }}>Still have a question?</span>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-1 text-xs font-bold transition-colors hover:text-cyan-300"
                  style={{ color: '#a5b4fc' }}
                >
                  Contact <ArrowRight size={12} />
                </Link>
              </div>
            </div>
          </motion.div>

          {/* Right Accordion Column */}
          <motion.div variants={fadeUp} className="flex flex-col gap-3">
            {FAQS.map((faq, i) => {
              const isOpen = openIndex === i;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl overflow-hidden transition-colors"
                  style={{
                    border: `1px solid ${isOpen ? `${faq.accent}70` : 'rgba(124,140,255,0.18)'}`,
                    background: isOpen
                      ? `linear-gradient(155deg, ${faq.accent}14 0%, rgba(8,12,26,0.98) 100%)`
                      : 'rgba(10,15,30,0.82)',
                    boxShadow: isOpen ? `0 16px 50px rgba(0,0,0,0.42), 0 0 32px ${faq.accent}18` : 'none',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => toggle(i)}
                    className="w-full flex items-center gap-3.5 px-5 py-4 min-h-[60px] text-left cursor-pointer"
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? `faq-answer-${i}` : undefined}
                  >
                    <span
                      className="flex-shrink-0 font-bold tabular-nums w-9 text-center"
                      style={{
                        fontFamily: '"Sofia Sans Extra Condensed", ui-sans-serif, sans-serif',
                        fontSize: '1.65rem',
                        lineHeight: 1,
                        color: isOpen ? faq.accent : '#64748b',
                      }}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>

                    <span
                      className="flex-1 text-sm sm:text-[15px] font-bold leading-snug"
                      style={{ color: isOpen ? '#f8fafc' : '#dbeafe' }}
                    >
                      {faq.q}
                    </span>

                    {!isOpen && (
                      <span
                        className="hidden sm:inline-flex flex-shrink-0 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full"
                        style={{
                          background: `${faq.accent}14`,
                          color: faq.accent,
                          border: `1px solid ${faq.accent}35`,
                        }}
                      >
                        {faq.tag}
                      </span>
                    )}

                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.24 }}
                      className="flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center"
                      style={{
                        background: isOpen ? `${faq.accent}24` : 'rgba(255,255,255,0.06)',
                        color: isOpen ? faq.accent : '#cbd5e1',
                        border: `1px solid ${isOpen ? `${faq.accent}50` : 'rgba(255,255,255,0.12)'}`,
                      }}
                    >
                      <ChevronDown size={16} />
                    </motion.span>
                  </button>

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
                        transition={{ duration: 0.28, ease: 'easeInOut' as const }}
                        style={{ overflow: 'hidden' }}
                      >
                        <div className="px-5 pb-5 pl-[4.25rem]">
                          <div
                            className="h-px mb-3.5"
                            style={{ background: `linear-gradient(90deg, ${faq.accent}66, transparent)` }}
                          />
                          <p className="text-sm leading-relaxed" style={{ color: '#c7d2e8' }}>
                            {faq.a}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <noscript>
                    <div className="px-5 pb-5 pl-[4.25rem]">
                      <p className="text-sm leading-relaxed" style={{ color: '#c7d2e8' }}>
                        {faq.a}
                      </p>
                    </div>
                  </noscript>
                </div>
              );
            })}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
