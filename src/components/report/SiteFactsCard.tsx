/**
 * SiteFactsCard — Engine v5
 *
 * "Interesting facts about this site" panel. Surfaces hard signals captured
 * by the live HTTP probe (server, compression, cache, PWA hints, render-
 * blocking resources, image format mix, inline JS weight, …) in a premium,
 * scannable layout.
 *
 * NOT used for scoring. Pure information density — the bit that makes a
 * report feel rich and worth screenshotting.
 *
 * Design language matches the rest of the report (dark glass card, indigo
 * accents, inline icons). All hex/rgba per the project rule for dark-bg
 * components — no CSS variables here.
 */

import { useState } from 'react';
import {
  ChevronDown, ChevronUp, Server, Zap, ImageIcon, Database,
  FileCode, Languages, Smartphone, Link2, Hash,
  Shield, ShieldAlert, ShieldCheck, Wifi, WifiOff,
  Cookie, Eye, Phone, FileWarning, Globe,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { AuditReport } from '@/lib/ai-engine';

interface Props {
  facts: NonNullable<AuditReport['siteFacts']>;
}

function fmtBytes(bytes: number): string {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${(bytes / 1_000).toFixed(1)} KB`;
  return `${bytes} B`;
}

interface FactRowProps {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  /** Optional tone — colors the value. */
  tone?: 'good' | 'warn' | 'bad' | 'neutral' | undefined;
  /** Optional tooltip-style hint shown under the row. */
  hint?: string | undefined;
}

function FactRow({ icon, label, value, tone = 'neutral', hint }: FactRowProps) {
  const toneColor =
    tone === 'good' ? '#34d399' :
    tone === 'warn' ? '#fbbf24' :
    tone === 'bad' ? '#f87171' :
    '#e2e8f0';
  return (
    <div className="flex items-start justify-between gap-3 py-2.5 px-3 rounded-lg"
      style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
      <div className="flex items-center gap-2 min-w-0">
        <div className="shrink-0" style={{ color: '#818cf8' }}>{icon}</div>
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-wide font-semibold" style={{ color: 'rgba(203,213,225,0.7)' }}>
            {label}
          </div>
          {hint && (
            <div className="text-[10.5px] mt-0.5" style={{ color: 'rgba(148,163,184,0.65)' }}>
              {hint}
            </div>
          )}
        </div>
      </div>
      <div className="text-xs font-mono font-semibold text-right break-all" style={{ color: toneColor, maxWidth: '60%' }}>
        {value}
      </div>
    </div>
  );
}

export default function SiteFactsCard({ facts }: Props) {
  const [open, setOpen] = useState(true);

  // Compute a few derived "headline" facts we always want to show even when collapsed.
  const totalImages = facts.imageFormats
    ? Object.values(facts.imageFormats).reduce((a, b) => a + b, 0)
    : 0;
  const modernImages = facts.imageFormats
    ? facts.imageFormats.webp + facts.imageFormats.avif + facts.imageFormats.svg
    : 0;
  const modernPct = totalImages > 0 ? Math.round((modernImages / totalImages) * 100) : null;

  const renderBlockingTotal = facts.renderBlocking
    ? facts.renderBlocking.stylesheets + facts.renderBlocking.blockingScripts
    : 0;

  // Build list of fact rows to render (skip rows we don't have data for).
  const rows: React.ReactNode[] = [];

  if (facts.server || facts.poweredBy) {
    rows.push(
      <FactRow
        key="stack"
        icon={<Server size={13} />}
        label="Tech stack"
        value={[facts.server, facts.poweredBy].filter(Boolean).join(' · ') || '—'}
        hint="Detected from response headers."
      />
    );
  }

  if (facts.compressed !== undefined) {
    rows.push(
      <FactRow
        key="compression"
        icon={<Zap size={13} />}
        label="Compression"
        value={facts.compressed ? (facts.compression ?? 'enabled') : 'none'}
        tone={facts.compressed ? 'good' : 'bad'}
        hint={facts.compressed ? 'Response is compressed — saves bandwidth.' : 'No compression — wasted bandwidth on every request.'}
      />
    );
  }

  if (facts.htmlBytes !== undefined) {
    rows.push(
      <FactRow
        key="htmlBytes"
        icon={<FileCode size={13} />}
        label="HTML payload"
        value={fmtBytes(facts.htmlBytes)}
        tone={facts.htmlBytes > 250_000 ? 'warn' : 'neutral'}
        hint={facts.htmlBytes > 250_000 ? 'Heavier than typical — worth trimming for faster TTFB.' : undefined}
      />
    );
  }

  if (facts.cacheControl !== undefined || facts.cacheValidator !== undefined) {
    const hasCache = !!(facts.cacheControl || facts.cacheValidator);
    rows.push(
      <FactRow
        key="cache"
        icon={<Database size={13} />}
        label="Caching"
        value={
          facts.cacheControl
            ? facts.cacheControl
            : facts.cacheValidator ? 'ETag/Last-Modified' : 'none'
        }
        tone={hasCache ? 'good' : 'warn'}
      />
    );
  }

  if (facts.htmlLang) {
    rows.push(
      <FactRow
        key="lang"
        icon={<Languages size={13} />}
        label="Language"
        value={facts.htmlLang}
        hint="Declared in <html lang>. Affects accessibility + i18n."
      />
    );
  }

  if (facts.pwa) {
    const passes = [
      facts.pwa.favicon && 'favicon',
      facts.pwa.themeColor && 'theme-color',
      facts.pwa.manifest && 'manifest',
    ].filter(Boolean);
    rows.push(
      <FactRow
        key="pwa"
        icon={<Smartphone size={13} />}
        label="App-readiness"
        value={passes.length > 0 ? passes.join(' · ') : 'none'}
        tone={facts.pwa.manifest && facts.pwa.themeColor ? 'good' : facts.pwa.favicon ? 'neutral' : 'warn'}
        hint={facts.pwa.manifest ? 'Installable PWA signals present.' : 'Add a web app manifest to make the site installable on mobile.'}
      />
    );
  }

  if (facts.renderBlocking && renderBlockingTotal > 0) {
    rows.push(
      <FactRow
        key="blocking"
        icon={<Hash size={13} />}
        label="Render-blocking"
        value={`${facts.renderBlocking.stylesheets} CSS · ${facts.renderBlocking.blockingScripts} JS`}
        tone={renderBlockingTotal > 5 ? 'bad' : renderBlockingTotal > 2 ? 'warn' : 'good'}
        hint="Resources in <head> that delay first paint. Lower is better."
      />
    );
  }

  if (facts.hints && (facts.hints.preconnect > 0 || facts.hints.preload > 0)) {
    rows.push(
      <FactRow
        key="hints"
        icon={<Link2 size={13} />}
        label="Resource hints"
        value={`${facts.hints.preconnect} preconnect · ${facts.hints.preload} preload`}
        tone="good"
        hint="Browser hints that warm critical connections early."
      />
    );
  }

  if (facts.inlineScripts && facts.inlineScripts.count > 0) {
    rows.push(
      <FactRow
        key="inlineJs"
        icon={<FileCode size={13} />}
        label="Inline JavaScript"
        value={`${facts.inlineScripts.count} blocks · ${fmtBytes(facts.inlineScripts.bytes)}`}
        tone={facts.inlineScripts.bytes > 50_000 ? 'warn' : 'neutral'}
      />
    );
  }

  if (facts.externalResources && (facts.externalResources.stylesheets > 0 || facts.externalResources.scripts > 0)) {
    rows.push(
      <FactRow
        key="external"
        icon={<Hash size={13} />}
        label="External resources"
        value={`${facts.externalResources.stylesheets} CSS · ${facts.externalResources.scripts} JS`}
      />
    );
  }

  if (facts.imageFormats && totalImages > 0) {
    const fmt = facts.imageFormats;
    const parts: string[] = [];
    if (fmt.avif) parts.push(`${fmt.avif} avif`);
    if (fmt.webp) parts.push(`${fmt.webp} webp`);
    if (fmt.jpg) parts.push(`${fmt.jpg} jpg`);
    if (fmt.png) parts.push(`${fmt.png} png`);
    if (fmt.svg) parts.push(`${fmt.svg} svg`);
    if (fmt.gif) parts.push(`${fmt.gif} gif`);
    rows.push(
      <FactRow
        key="images"
        icon={<ImageIcon size={13} />}
        label={`Image formats${modernPct !== null ? ` (${modernPct}% modern)` : ''}`}
        value={parts.join(' · ') || `${totalImages} images`}
        tone={modernPct !== null ? (modernPct >= 70 ? 'good' : modernPct >= 30 ? 'warn' : 'bad') : 'neutral'}
        hint={modernPct !== null && modernPct < 70 ? 'Convert legacy jpg/png to webp/avif to cut image weight ~30%.' : undefined}
      />
    );
  }

  if (facts.wwwFallbackUsed || facts.httpFallbackUsed) {
    const notes: string[] = [];
    if (facts.wwwFallbackUsed) notes.push('only responded on www.<host>');
    if (facts.httpFallbackUsed) notes.push('only responded on http:// (no HTTPS)');
    rows.push(
      <FactRow
        key="fallback"
        icon={<Zap size={13} />}
        label="Liveness note"
        value={notes.join(' · ')}
        tone="warn"
        hint="The audit had to fall back to reach your site. Consider adding redirects from the canonical URL."
      />
    );
  }

  // ── v9: CDN detection ──
  if (facts.hasCdn !== undefined) {
    rows.push(
      <FactRow
        key="cdn"
        icon={facts.hasCdn ? <Wifi size={13} /> : <WifiOff size={13} />}
        label="CDN"
        value={facts.hasCdn ? (facts.cdnProvider ?? 'Detected') : 'None detected'}
        tone={facts.hasCdn ? 'good' : 'warn'}
        hint={facts.hasCdn
          ? `Served via ${facts.cdnProvider ?? 'a CDN'} — global latency is reduced.`
          : 'No CDN detected. A CDN reduces latency by 40–60% for global visitors. Cloudflare has a free tier.'}
      />
    );
  }

  // ── v9: Mixed content ──
  if (facts.hasMixedContent !== undefined) {
    rows.push(
      <FactRow
        key="mixedContent"
        icon={<ShieldAlert size={13} />}
        label="Mixed content"
        value={facts.hasMixedContent
          ? `${facts.mixedContentCount ?? 1} HTTP resource${(facts.mixedContentCount ?? 1) !== 1 ? 's' : ''} on HTTPS page`
          : 'None detected'}
        tone={facts.hasMixedContent ? 'bad' : 'good'}
        hint={facts.hasMixedContent
          ? 'HTTP resources on an HTTPS page break the secure connection and trigger browser warnings.'
          : undefined}
      />
    );
  }

  // ── v9: Third-party scripts ──
  if (facts.thirdPartyScriptCount !== undefined) {
    const count = facts.thirdPartyScriptCount;
    rows.push(
      <FactRow
        key="thirdPartyScripts"
        icon={<Globe size={13} />}
        label="3rd-party script domains"
        value={`${count} domain${count !== 1 ? 's' : ''}`}
        tone={count > 10 ? 'bad' : count > 5 ? 'warn' : 'good'}
        hint={count > 5
          ? `${count} external script domains adds significant DNS lookup time and latency. Audit and remove unused third-party scripts.`
          : count > 0 ? `${count} external script domain${count !== 1 ? 's' : ''} — within acceptable range.` : undefined}
      />
    );
  }

  // ── v9: Image lazy loading ──
  if (facts.imagesWithoutLazyLoad !== undefined && (facts.imageFormats ? Object.values(facts.imageFormats).reduce((a, b) => a + b, 0) : 0) > 0) {
    const missing = facts.imagesWithoutLazyLoad;
    rows.push(
      <FactRow
        key="lazyLoad"
        icon={<ImageIcon size={13} />}
        label="Lazy loading"
        value={missing === 0 ? 'All images lazy-loaded' : `${missing} image${missing !== 1 ? 's' : ''} missing lazy load`}
        tone={missing === 0 ? 'good' : missing > 3 ? 'bad' : 'warn'}
        hint={missing > 0 ? 'Add loading="lazy" to off-screen images to defer their download and improve LCP.' : undefined}
      />
    );
  }

  // ── v9: Cookie security ──
  if (facts.hasInsecureCookies !== undefined) {
    rows.push(
      <FactRow
        key="cookieSecurity"
        icon={<Cookie size={13} />}
        label="Cookie security"
        value={facts.hasInsecureCookies ? 'Missing security flags' : 'Secure'}
        tone={facts.hasInsecureCookies ? 'bad' : 'good'}
        hint={facts.hasInsecureCookies
          ? 'Cookies are missing Secure, HttpOnly, or SameSite flags — an OWASP Top 10 vulnerability.'
          : 'Cookies include Secure, HttpOnly, and SameSite flags.'}
      />
    );
  }

  // ── v9: Server version disclosure ──
  if (facts.serverVersionDisclosed !== undefined) {
    rows.push(
      <FactRow
        key="serverDisclosure"
        icon={facts.serverVersionDisclosed ? <Eye size={13} /> : <ShieldCheck size={13} />}
        label="Server version"
        value={facts.serverVersionDisclosed ? 'Version exposed in headers' : 'Not disclosed'}
        tone={facts.serverVersionDisclosed ? 'warn' : 'good'}
        hint={facts.serverVersionDisclosed
          ? 'Server or X-Powered-By header reveals software version — gives attackers a precise CVE target.'
          : undefined}
      />
    );
  }

  // ── v9: Contact info ──
  if (facts.hasContactInfo !== undefined) {
    rows.push(
      <FactRow
        key="contactInfo"
        icon={<Phone size={13} />}
        label="Contact information"
        value={facts.hasContactInfo ? 'Detected' : 'Not found'}
        tone={facts.hasContactInfo ? 'good' : 'warn'}
        hint={facts.hasContactInfo
          ? 'Phone, email, or address found — good for trust and local SEO.'
          : 'No contact info detected. This weakens E-E-A-T trust signals and local SEO.'}
      />
    );
  }

  // ── v9: Privacy policy ──
  if (facts.hasPrivacyPolicy !== undefined) {
    rows.push(
      <FactRow
        key="privacyPolicy"
        icon={<Shield size={13} />}
        label="Privacy policy"
        value={facts.hasPrivacyPolicy ? 'Detected' : 'Not found'}
        tone={facts.hasPrivacyPolicy ? 'good' : 'warn'}
        hint={facts.hasPrivacyPolicy
          ? 'Privacy policy link found — required in most jurisdictions.'
          : 'No privacy policy detected. Required by GDPR, CCPA, and PIPEDA if you collect any user data.'}
      />
    );
  }

  // ── v9: Font display ──
  if (facts.hasFontDisplayIssue !== undefined) {
    rows.push(
      <FactRow
        key="fontDisplay"
        icon={<FileCode size={13} />}
        label="Font display"
        value={facts.hasFontDisplayIssue ? 'font-display missing' : 'Configured'}
        tone={facts.hasFontDisplayIssue ? 'warn' : 'good'}
        hint={facts.hasFontDisplayIssue
          ? 'Custom fonts lack font-display: swap — causes invisible text (FOIT) during load.'
          : undefined}
      />
    );
  }

  // ── v9: Lang attribute (when missing — present case already handled above via htmlLang) ──
  if (!facts.htmlLang && facts.hasLangAttribute === false) {
    rows.push(
      <FactRow
        key="langAttr"
        icon={<Languages size={13} />}
        label="Language"
        value="lang attribute missing"
        tone="warn"
        hint='Add lang="en" (or the correct language code) to the <html> element for accessibility and SEO.'
      />
    );
  }

  // ── v9: Exposed sensitive files ──
  if (facts.hasExposedFiles && facts.exposedFiles && facts.exposedFiles.length > 0) {
    rows.push(
      <FactRow
        key="exposedFiles"
        icon={<FileWarning size={13} />}
        label="Exposed files"
        value={`CRITICAL: ${facts.exposedFiles.length} file${facts.exposedFiles.length !== 1 ? 's' : ''} publicly accessible`}
        tone="bad"
        hint={`Publicly accessible: ${facts.exposedFiles.join(', ')}. Block these immediately via server config or .htaccess.`}
      />
    );
  }

  // ── v10: Broken links ──
  if (facts.hasBrokenLinks !== undefined) {
    rows.push(
      <FactRow
        key="brokenLinks"
        icon={<Link2 size={13} />}
        label="Broken internal links"
        value={facts.hasBrokenLinks ? `${facts.brokenLinkCount ?? 0} broken link${(facts.brokenLinkCount ?? 0) !== 1 ? 's' : ''}` : 'None detected'}
        tone={facts.hasBrokenLinks ? 'bad' : 'good'}
        hint={facts.hasBrokenLinks
          ? `Broken: ${(facts.brokenLinks ?? []).map(l => l.path).join(', ')}. Broken links damage search indexing and UX.`
          : 'All checked internal links are healthy.'}
      />
    );
  }

  // ── v10: Redirect chains ──
  if (facts.hasRedirectChains !== undefined) {
    rows.push(
      <FactRow
        key="redirectChains"
        icon={<Zap size={13} />}
        label="Internal link redirects"
        value={facts.hasRedirectChains ? `${facts.redirectedLinkCount ?? 0} links redirect` : 'Direct links'}
        tone={facts.hasRedirectChains ? 'warn' : 'good'}
        hint={facts.hasRedirectChains
          ? `${facts.redirectedLinkCount ?? 0} links point to redirecting URLs instead of direct final destinations.`
          : 'Internal links point directly to their final destination.'}
      />
    );
  }

  if (rows.length === 0) return null;

  return (
    <div className="rounded-xl overflow-hidden" style={{
      background: 'rgba(255,255,255,0.03)',
      border: '1px solid rgba(255,255,255,0.08)',
    }}>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 text-left transition-colors hover:bg-white/[0.02]"
        aria-expanded={open}
      >
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(167,99,241,0.15))',
              border: '1px solid rgba(99,102,241,0.3)',
            }}
          >
            <Server size={13} style={{ color: '#a5b4fc' }} />
          </div>
          <div>
            <div className="text-sm font-semibold" style={{ color: '#e2e8f0' }}>
              Site Facts
            </div>
            <div className="text-[11px]" style={{ color: 'rgba(148,163,184,0.7)' }}>
              {rows.length} signal{rows.length === 1 ? '' : 's'} captured from the live probe
            </div>
          </div>
        </div>
        {open ? <ChevronUp size={14} style={{ color: '#94a3b8' }} /> : <ChevronDown size={14} style={{ color: '#94a3b8' }} />}
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' as const }}
            style={{ overflow: 'hidden' }}
          >
            <div className="px-3 pb-3 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {rows}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
