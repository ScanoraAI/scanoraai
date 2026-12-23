/**
 * TrustLogosStrip — recognizable third-party data sources & compliance
 *
 * Builds credibility by naming the real, verifiable services that power the
 * v11.0 audit engine. We run every audit against 10 external providers plus
 * 8 in-house/in-process checks (23 verified signals total) — each external one is
 * independently verifiable on its own site (every row in the audit results
 * panel includes a "Verify" deep-link).
 *
 * Sources group (the "Powered by" half — 10 third-party + 5 in-house + 8 in-process = 23):
 *   Third-party (10):
 *     1.  Google PageSpeed Insights  — Lighthouse runner + CrUX field data
 *     2.  Lighthouse                  — Performance, SEO, A11y, Best Practices
 *     3.  axe-core                    — WCAG 2.1 AA accessibility audit
 *     4.  Mozilla Observatory         — Security headers grade
 *     5.  SSL Labs                    — TLS / certificate grade
 *     6.  Google Safe Browsing        — Malware / phishing screen
 *     7.  W3C Validator               — HTML standards compliance
 *     8.  Website Carbon              — Sustainability / carbon score
 *     9.  Wappalyzer (tech detector)  — CMS / framework / hosting fingerprint
 *     10. Cloudflare + Google DoH     — DNS health (SPF / DMARC / MX / CAA)
 *   In-house (8):
 *     11. Wayback Machine             — domain age & change cadence
 *     12. Schema.org Validator        — JSON-LD / microdata structured data
 *     13. Robots + Sitemap parser     — crawlability / indexing rules
 *     14. Image Audit                 — weight, format, lazy-load, CLS risk
 *     15. Internal Link Graph         — orphan pages & crawl-depth analysis
 *     16. JS-Shell Detection          — SPA hydration / empty-shell detection
 *     17. Rendered Meta Extraction    — post-JS meta/title verification
 *     18. TLS Cert Chain              — chain validity, expiry, OCSP status
 *
 * Compliance group (the "Compliant with" half):
 *   - Consent-first analytics, SSL/TLS, No PII collected, No tracking before consent
 *
 * Design constraint: minimal, monochrome row; no decorative effects beyond
 * a subtle hover lift. Uses inline SVGs (no external assets) so it's safe
 * for SSR and offline builds.
 */

import { motion } from 'motion/react';
import {
  Lock, ShieldCheck, EyeOff, Database,
  Accessibility, ShieldAlert, Wifi, Code2, Leaf,
  Layers, Globe, Clock, FileJson, Map, Image as ImageIcon, Network,
  Terminal, FileCode, KeyRound, Cookie, Link2Off, FileWarning, ShieldX,
} from 'lucide-react';

interface LogoItem {
  name: string;
  detail: string;
  svg: React.ReactNode;
  group: 'source' | 'compliance';
}

const LOGOS: LogoItem[] = [
  // ── Powered-by: 23 verified signals ───────────────────────────────
  {
    name: 'Google PageSpeed',
    detail: 'Lighthouse runner + CrUX',
    group: 'source',
    svg: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="currentColor"/>
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="currentColor" opacity="0.7"/>
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="currentColor" opacity="0.5"/>
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="currentColor" opacity="0.85"/>
      </svg>
    ),
  },
  {
    name: 'Lighthouse',
    detail: 'Perf · SEO · A11y · BP',
    group: 'source',
    svg: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2 L8 6 L8 8 L16 8 L16 6 Z" />
        <path d="M9 8 L9 14 L15 14 L15 8" />
        <path d="M7 14 L17 14 L18 22 L6 22 Z" />
        <line x1="12" y1="2" x2="12" y2="0" opacity="0.6" />
      </svg>
    ),
  },
  {
    name: 'axe-core',
    detail: 'WCAG 2.1 AA accessibility',
    group: 'source',
    svg: <Accessibility size={20} strokeWidth={1.8} />,
  },
  {
    name: 'Mozilla Observatory',
    detail: 'Security headers grade',
    group: 'source',
    svg: <ShieldAlert size={20} strokeWidth={1.8} />,
  },
  {
    name: 'SSL Labs',
    detail: 'TLS / certificate grade',
    group: 'source',
    svg: <Lock size={20} strokeWidth={1.8} />,
  },
  {
    name: 'Safe Browsing',
    detail: 'Malware / phishing screen',
    group: 'source',
    svg: <Wifi size={20} strokeWidth={1.8} />,
  },
  {
    name: 'W3C Validator',
    detail: 'HTML standards compliance',
    group: 'source',
    svg: <Code2 size={20} strokeWidth={1.8} />,
  },
  {
    name: 'Website Carbon',
    detail: 'Sustainability score',
    group: 'source',
    svg: <Leaf size={20} strokeWidth={1.8} />,
  },
  {
    name: 'Wappalyzer',
    detail: 'CMS / framework / hosting',
    group: 'source',
    svg: <Layers size={20} strokeWidth={1.8} />,
  },
  {
    name: 'DNS Health',
    detail: 'SPF · DMARC · MX · CAA',
    group: 'source',
    svg: <Globe size={20} strokeWidth={1.8} />,
  },
  {
    name: 'Wayback Machine',
    detail: 'Domain age & change cadence',
    group: 'source',
    svg: <Clock size={20} strokeWidth={1.8} />,
  },
  {
    name: 'Schema.org Validator',
    detail: 'JSON-LD structured data',
    group: 'source',
    svg: <FileJson size={20} strokeWidth={1.8} />,
  },
  {
    name: 'Robots + Sitemap',
    detail: 'Crawlability & indexing rules',
    group: 'source',
    svg: <Map size={20} strokeWidth={1.8} />,
  },
  {
    name: 'Image Audit',
    detail: 'Weight · format · CLS risk',
    group: 'source',
    svg: <ImageIcon size={20} strokeWidth={1.8} />,
  },
  {
    name: 'Internal Link Graph',
    detail: 'Orphans · crawl depth',
    group: 'source',
    svg: <Network size={20} strokeWidth={1.8} />,
  },
  {
    name: 'JS-Shell Detection',
    detail: 'SPA hydration / empty shell',
    group: 'source',
    svg: <Terminal size={20} strokeWidth={1.8} />,
  },
  {
    name: 'Rendered Meta',
    detail: 'Post-JS meta / title verify',
    group: 'source',
    svg: <FileCode size={20} strokeWidth={1.8} />,
  },
  {
    name: 'TLS Cert Chain',
    detail: 'Chain · expiry · OCSP',
    group: 'source',
    svg: <KeyRound size={20} strokeWidth={1.8} />,
  },
  {
    name: 'CDN Detection',
    detail: 'Provider · cache headers',
    group: 'source',
    svg: <Network size={20} strokeWidth={1.8} />,
  },
  {
    name: 'Cookie Security',
    detail: 'Secure · HttpOnly · SameSite',
    group: 'source',
    svg: <Cookie size={20} strokeWidth={1.8} />,
  },
  {
    name: 'Broken Link Check',
    detail: 'Top 10 internal links sampled',
    group: 'source',
    svg: <Link2Off size={20} strokeWidth={1.8} />,
  },
  {
    name: 'Exposed File Probe',
    detail: '.env · .git/config · phpinfo',
    group: 'source',
    svg: <FileWarning size={20} strokeWidth={1.8} />,
  },
  {
    name: 'Mixed Content',
    detail: 'HTTP resources on HTTPS pages',
    group: 'source',
    svg: <ShieldX size={20} strokeWidth={1.8} />,
  },

  // ── Compliance: privacy / security commitments ─────────────────────────
  {
    name: 'Consent-first analytics',
    detail: 'EU data privacy',
    group: 'compliance',
    svg: <ShieldCheck size={20} strokeWidth={1.8} />,
  },
  {
    name: 'No personal data',
    detail: 'URLs analysed, not stored as PII',
    group: 'compliance',
    svg: <EyeOff size={20} strokeWidth={1.8} />,
  },
  {
    name: 'No tracking before consent',
    detail: 'Optional analytics only after Accept',
    group: 'compliance',
    svg: <Database size={20} strokeWidth={1.8} />,
  },
];

const SOURCE_LOGOS = LOGOS.filter(l => l.group === 'source');
const COMPLIANCE_LOGOS = LOGOS.filter(l => l.group === 'compliance');

function LogoRow({ items }: { items: LogoItem[] }) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.3 }}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.05 } },
      }}
      className="flex flex-wrap items-center justify-center gap-x-7 gap-y-5 sm:gap-x-9"
    >
      {items.map(logo => (
        <motion.div
          key={logo.name}
          variants={{
            hidden: { opacity: 0, y: 8 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
          }}
          whileHover={{ y: -2 }}
          className="flex items-center gap-2.5 group"
          style={{
            color: 'rgba(148,163,184,0.55)',
            transition: 'color 0.2s ease',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.color = 'rgba(226,232,240,0.95)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = 'rgba(148,163,184,0.55)'; }}
        >
          <span className="flex-shrink-0">{logo.svg}</span>
          <div className="flex flex-col leading-tight">
            <span className="text-xs font-bold" style={{ letterSpacing: '-0.01em' }}>
              {logo.name}
            </span>
            <span className="text-[10px]" style={{ color: 'rgba(100,116,139,0.6)' }}>
              {logo.detail}
            </span>
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
}

export default function TrustLogosStrip() {
  return (
    <section
      aria-label="Trusted technologies and compliance"
      className="relative py-10"
      style={{
        background: 'linear-gradient(180deg, #050818 0%, #060920 50%, #050818 100%)',
        borderTop: '1px solid rgba(99,102,241,0.06)',
        borderBottom: '1px solid rgba(99,102,241,0.06)',
      }}
    >
      <div className="container mx-auto px-4 sm:px-6">
        {/* Sources group */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="text-center text-[10px] font-bold uppercase mb-6"
          style={{ color: 'rgba(148,163,184,0.45)', letterSpacing: '0.18em' }}
        >
          Powered by · 23 verified signals
        </motion.p>
        <LogoRow items={SOURCE_LOGOS} />

        {/* Divider */}
        <div className="my-8 h-px max-w-2xl mx-auto"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.18), transparent)' }} />

        {/* Compliance group */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="text-center text-[10px] font-bold uppercase mb-6"
          style={{ color: 'rgba(148,163,184,0.45)', letterSpacing: '0.18em' }}
        >
          Compliant with
        </motion.p>
        <LogoRow items={COMPLIANCE_LOGOS} />
      </div>
    </section>
  );
}
