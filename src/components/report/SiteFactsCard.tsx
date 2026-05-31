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
