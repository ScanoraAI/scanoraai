/**
 * ScoreBadgePanel
 * ───────────────
 * Shows a live SVG score badge and copy-paste embed code for the audited URL.
 *
 * The badge is served by GET /api/badge?url=<encoded> — an SVG endpoint that
 * reads the latest audit score from the DB and returns a shields.io-style badge.
 *
 * Three embed formats are provided:
 *   1. Markdown  — for README files
 *   2. HTML      — for websites / email signatures
 *   3. Direct URL — for any context that accepts an image URL
 *
 * The badge auto-refreshes every hour (Cache-Control: max-age=3600 on the
 * server), so it always shows the most recent audit score without any action
 * from the site owner.
 */
import { useState } from 'react';
import { Copy, CheckCheck, Code2, ExternalLink } from 'lucide-react';
import { motion } from 'motion/react';

interface Props {
  auditedUrl: string;
  /** The /report/:id path for the "view report" link in the badge */
  reportId?: string;
}

type Format = 'markdown' | 'html' | 'url';

export default function ScoreBadgePanel({ auditedUrl, reportId }: Props) {
  const [activeFormat, setActiveFormat] = useState<Format>('markdown');
  const [copied, setCopied] = useState(false);

  const origin     = typeof window !== 'undefined' ? window.location.origin : 'https://scanoraai.com';
  const badgeUrl   = `${origin}/api/badge?url=${encodeURIComponent(auditedUrl)}`;
  const reportUrl  = reportId ? `${origin}/report/${reportId}` : origin;

  const snippets: Record<Format, string> = {
    markdown: `[![ScanoraAI Score](${badgeUrl})](${reportUrl})`,
    html:     `<a href="${reportUrl}" target="_blank" rel="noopener noreferrer">\n  <img src="${badgeUrl}" alt="ScanoraAI Score" />\n</a>`,
    url:      badgeUrl,
  };

  const snippet = snippets[activeFormat];

  function handleCopy() {
    const done = () => { setCopied(true); setTimeout(() => setCopied(false), 2500); };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(snippet).then(done).catch(() => legacyCopy(snippet, done));
    } else { legacyCopy(snippet, done); }
  }

  function legacyCopy(text: string, onDone: () => void) {
    try {
      const el = document.createElement('textarea');
      el.value = text;
      el.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      onDone();
    } catch { /* silent */ }
  }

  return (
    <div
      className="rounded-2xl p-5"
      style={{ background: '#0d0f1a', border: '1px solid rgba(99,102,241,0.18)' }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Code2 size={16} style={{ color: '#6366f1' }} />
        <h3 className="text-sm font-bold" style={{ color: '#f1f5f9' }}>
          Embed score badge
        </h3>
        <span className="text-xs px-2 py-0.5 rounded-full ml-auto" style={{ background: 'rgba(99,102,241,0.12)', color: '#818cf8' }}>
          Auto-updates hourly
        </span>
      </div>

      {/* Live badge preview */}
      <div
        className="flex items-center justify-center py-4 mb-4 rounded-xl"
        style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}
      >
        <img
          src={badgeUrl}
          alt="ScanoraAI score badge preview"
          style={{ height: 20 }}
          loading="lazy"
        />
      </div>

      {/* Format tabs */}
      <div className="flex gap-1 mb-3 p-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)' }}>
        {(['markdown', 'html', 'url'] as Format[]).map(fmt => (
          <button
            key={fmt}
            onClick={() => setActiveFormat(fmt)}
            className="flex-1 py-1.5 rounded-md text-xs font-semibold transition-all"
            style={{
              background: activeFormat === fmt ? 'rgba(99,102,241,0.2)' : 'transparent',
              color: activeFormat === fmt ? '#818cf8' : '#64748b',
              border: activeFormat === fmt ? '1px solid rgba(99,102,241,0.3)' : '1px solid transparent',
            }}
          >
            {fmt === 'markdown' ? 'Markdown' : fmt === 'html' ? 'HTML' : 'Direct URL'}
          </button>
        ))}
      </div>

      {/* Code block */}
      <div
        className="relative rounded-xl overflow-hidden"
        style={{ background: 'rgba(0,0,0,0.35)', border: '1px solid rgba(255,255,255,0.06)' }}
      >
        <pre
          className="p-3 text-xs overflow-x-auto"
          style={{ color: '#94a3b8', fontFamily: 'ui-monospace, monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all', margin: 0 }}
        >
          {snippet}
        </pre>
        <motion.button
          onClick={handleCopy}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          className="absolute top-2 right-2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold"
          style={{
            background: copied ? 'rgba(34,197,94,0.15)' : 'rgba(99,102,241,0.15)',
            border: `1px solid ${copied ? 'rgba(34,197,94,0.3)' : 'rgba(99,102,241,0.3)'}`,
            color: copied ? '#86efac' : '#818cf8',
          }}
          aria-label="Copy embed code"
        >
          {copied ? <CheckCheck size={11} /> : <Copy size={11} />}
          {copied ? 'Copied!' : 'Copy'}
        </motion.button>
      </div>

      {/* Footer note */}
      <p className="text-xs mt-3 flex items-center gap-1.5" style={{ color: '#475569' }}>
        <ExternalLink size={10} />
        Badge reflects the most recent audit of{' '}
        <span className="font-mono truncate" style={{ color: '#64748b', maxWidth: 200 }}>
          {auditedUrl.replace(/^https?:\/\//, '')}
        </span>
      </p>
    </div>
  );
}
