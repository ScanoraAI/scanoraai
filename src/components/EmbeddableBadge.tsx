/**
 * EmbeddableBadge.tsx
 *
 * Renders the embeddable verified score badge.
 * Every embed is a backlink; every site owner who adds this badge is doing
 * organic distribution for ScanoraAI.
 *
 * The badge links to the public report page and shows the live score.
 * A copy-to-clipboard code snippet lets users paste it into their site.
 *
 * Usage (in the report page):
 *   <EmbeddableBadge auditId={id} score={score} url={targetUrl} />
 *
 * The badge image itself is served by /api/badge/:auditId (existing endpoint).
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Copy, Check, ExternalLink } from 'lucide-react';

interface EmbeddableBadgeProps {
  auditId: string;
  score: number;
  targetUrl: string;
  /** Base URL of ScanoraAI, defaults to https://scanoraai.com */
  baseUrl?: string;
}

type EmbedFormat = 'html' | 'markdown' | 'shields';

function scoreColor(s: number) {
  if (s >= 90) return '#22c55e';
  if (s >= 75) return '#6366f1';
  if (s >= 60) return '#f59e0b';
  return '#ef4444';
}

function gradeLabel(s: number) {
  if (s >= 95) return 'A+';
  if (s >= 90) return 'A';
  if (s >= 85) return 'A-';
  if (s >= 80) return 'B+';
  if (s >= 75) return 'B';
  if (s >= 70) return 'B-';
  if (s >= 65) return 'C+';
  if (s >= 60) return 'C';
  return 'D';
}

export default function EmbeddableBadge({
  auditId,
  score,
  targetUrl,
  baseUrl = 'https://scanoraai.com',
}: EmbeddableBadgeProps) {
  const [format, setFormat] = useState<EmbedFormat>('html');
  const [copied, setCopied] = useState(false);

  const badgeUrl   = `${baseUrl}/api/badge/${auditId}`;
  const reportUrl  = `${baseUrl}/report/${auditId}`;
  const color      = scoreColor(score);
  const grade      = gradeLabel(score);

  const snippets: Record<EmbedFormat, string> = {
    html: `<a href="${reportUrl}" target="_blank" rel="noopener noreferrer">
  <img src="${badgeUrl}" alt="ScanoraAI Score: ${score}/100 (${grade})" width="160" height="28" loading="lazy" />
</a>`,
    markdown: `[![ScanoraAI Score: ${score}/100](${badgeUrl})](${reportUrl})`,
    shields: `![ScanoraAI Score](https://img.shields.io/badge/ScanoraAI-${score}%2F100-${score >= 90 ? 'brightgreen' : score >= 75 ? 'blue' : score >= 60 ? 'yellow' : 'red'})`,
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(snippets[format]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="rounded-2xl border p-5"
      style={{ borderColor: 'rgba(99,102,241,0.18)', background: 'rgba(13,15,26,0.6)' }}
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold" style={{ color: '#e2e8f0' }}>
            Verified badge
          </h3>
          <p className="text-[11px] mt-0.5" style={{ color: '#64748b' }}>
            Add to your site — every embed is a live trust signal
          </p>
        </div>
        <a
          href={reportUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-[11px] hover:underline"
          style={{ color: '#6366f1' }}
        >
          <ExternalLink size={11} />
          Public report
        </a>
      </div>

      {/* Live badge preview */}
      <div
        className="flex items-center justify-center py-5 mb-4 rounded-xl"
        style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}
      >
        <a href={reportUrl} target="_blank" rel="noopener noreferrer">
          <img
            src={badgeUrl}
            alt={`ScanoraAI Score: ${score}/100 (${grade})`}
            width={160}
            height={28}
            loading="lazy"
          />
        </a>
      </div>

      {/* Inline score pill as fallback if badge image fails */}
      <div className="flex items-center justify-center gap-2 mb-4">
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold"
          style={{ background: 'rgba(99,102,241,0.12)', border: `1px solid ${color}30` }}
        >
          <span style={{ color: '#94a3b8' }}>ScanoraAI Score</span>
          <span style={{ color }}>{score}/100</span>
          <span
            className="text-[10px] font-bold px-1 rounded"
            style={{ background: color + '22', color }}
          >{grade}</span>
        </div>
      </div>

      {/* Format tabs */}
      <div
        className="flex rounded-lg overflow-hidden mb-3"
        style={{ border: '1px solid rgba(99,102,241,0.2)' }}
      >
        {(['html', 'markdown', 'shields'] as EmbedFormat[]).map((f) => (
          <button
            key={f}
            onClick={() => setFormat(f)}
            className="flex-1 py-1.5 text-xs font-medium transition-colors"
            style={{
              background: format === f ? 'rgba(99,102,241,0.15)' : 'transparent',
              color: format === f ? '#a5b4fc' : '#64748b',
            }}
          >
            {f === 'html' ? 'HTML' : f === 'markdown' ? 'Markdown' : 'Shields.io'}
          </button>
        ))}
      </div>

      {/* Snippet */}
      <div className="relative">
        <pre
          className="text-[10px] leading-relaxed p-3 rounded-lg overflow-x-auto"
          style={{
            background: 'rgba(0,0,0,0.4)',
            color: '#94a3b8',
            border: '1px solid rgba(99,102,241,0.12)',
            fontFamily: 'ui-monospace, SFMono-Regular, monospace',
          }}
        >
          {snippets[format]}
        </pre>
        <button
          onClick={handleCopy}
          className="absolute top-2 right-2 flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all"
          style={{
            background: copied ? 'rgba(34,197,94,0.15)' : 'rgba(99,102,241,0.15)',
            color: copied ? '#22c55e' : '#818cf8',
            border: `1px solid ${copied ? 'rgba(34,197,94,0.2)' : 'rgba(99,102,241,0.2)'}`,
          }}
          aria-label="Copy embed code"
        >
          <AnimatePresence mode="wait">
            {copied
              ? <motion.span key="check" initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="flex items-center gap-1">
                  <Check size={11} /> Copied
                </motion.span>
              : <motion.span key="copy" initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="flex items-center gap-1">
                  <Copy size={11} /> Copy
                </motion.span>
            }
          </AnimatePresence>
        </button>
      </div>
    </div>
  );
}
