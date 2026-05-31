/**
 * LCP Element Card (Layer 1)
 * Shows the actual identified LCP element with its src, size, and issues.
 */

import { AlertTriangle, CheckCircle2, Image, Type } from 'lucide-react';

interface LcpElement {
  type: string;
  src?: string;
  text?: string;
  sizeBytes?: number;
  hasWidthHeight?: boolean;
  isLazyLoaded?: boolean;
}

interface Props {
  lcpElement: LcpElement;
  lcpSeconds: string;
}

function formatBytes(bytes: number): string {
  if (bytes > 1_000_000) return `${(bytes / 1_000_000).toFixed(1)}MB`;
  if (bytes > 1_000) return `${Math.round(bytes / 1_000)}KB`;
  return `${bytes}B`;
}

export default function LcpElementCard({ lcpElement, lcpSeconds }: Props) {
  const isImage = lcpElement.type === 'img' || !!lcpElement.src;
  const issues: string[] = [];
  if (lcpElement.isLazyLoaded) issues.push('Has loading="lazy" — LCP images should never be lazy-loaded');
  if (isImage && lcpElement.hasWidthHeight === false) issues.push('Missing width/height attributes — causes layout shift');
  if (lcpElement.sizeBytes && lcpElement.sizeBytes > 200_000) issues.push(`Large file size (${formatBytes(lcpElement.sizeBytes)}) — compress or convert to WebP/AVIF`);

  return (
    <div className="rounded-xl p-4 space-y-3" style={{
      background: 'rgba(99,102,241,0.05)',
      border: '1px solid rgba(99,102,241,0.2)',
    }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isImage ? <Image size={14} style={{ color: '#818cf8' }} /> : <Type size={14} style={{ color: '#818cf8' }} />}
          <span className="text-xs font-semibold" style={{ color: '#818cf8' }}>
            LCP Element Identified 🟢 VERIFIED
          </span>
        </div>
        <span className="text-xs font-mono font-bold" style={{ color: '#e2e8f0' }}>
          {lcpSeconds}s
        </span>
      </div>

      {/* Element details */}
      <div className="rounded-lg p-3 font-mono text-xs overflow-x-auto" style={{
        background: 'rgba(0,0,0,0.3)',
        border: '1px solid rgba(255,255,255,0.06)',
        color: '#94a3b8',
      }}>
        {lcpElement.src ? (
          <span>
            <span style={{ color: '#818cf8' }}>&lt;{lcpElement.type}</span>
            {' '}
            <span style={{ color: '#22c55e' }}>src</span>
            <span style={{ color: '#94a3b8' }}>="</span>
            <span style={{ color: '#fbbf24' }}>{lcpElement.src.length > 60 ? '…' + lcpElement.src.slice(-50) : lcpElement.src}</span>
            <span style={{ color: '#94a3b8' }}>"</span>
            <span style={{ color: '#818cf8' }}>&gt;</span>
          </span>
        ) : (
          <span>
            <span style={{ color: '#818cf8' }}>&lt;{lcpElement.type}&gt;</span>
            {lcpElement.text && <span style={{ color: '#e2e8f0' }}> {lcpElement.text}</span>}
          </span>
        )}
      </div>

      {/* Metadata */}
      <div className="flex flex-wrap gap-2">
        {lcpElement.sizeBytes && (
          <span className="text-[10px] px-2 py-0.5 rounded-full" style={{
            background: lcpElement.sizeBytes > 200_000 ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)',
            color: lcpElement.sizeBytes > 200_000 ? '#ef4444' : '#22c55e',
            border: `1px solid ${lcpElement.sizeBytes > 200_000 ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)'}`,
          }}>
            {formatBytes(lcpElement.sizeBytes)}
          </span>
        )}
        <span className="text-[10px] px-2 py-0.5 rounded-full" style={{
          background: lcpElement.hasWidthHeight ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
          color: lcpElement.hasWidthHeight ? '#22c55e' : '#ef4444',
          border: `1px solid ${lcpElement.hasWidthHeight ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}`,
        }}>
          {lcpElement.hasWidthHeight ? '✓ width/height set' : '✗ no width/height'}
        </span>
        {lcpElement.isLazyLoaded && (
          <span className="text-[10px] px-2 py-0.5 rounded-full" style={{
            background: 'rgba(239,68,68,0.1)',
            color: '#ef4444',
            border: '1px solid rgba(239,68,68,0.2)',
          }}>
            ✗ lazy-loaded (bad for LCP)
          </span>
        )}
      </div>

      {/* Issues */}
      {issues.length > 0 && (
        <div className="space-y-1.5">
          {issues.map((issue, i) => (
            <div key={i} className="flex items-start gap-2 text-[11px]" style={{ color: '#fbbf24' }}>
              <AlertTriangle size={11} className="mt-0.5 flex-shrink-0" />
              {issue}
            </div>
          ))}
        </div>
      )}

      {issues.length === 0 && (
        <div className="flex items-center gap-2 text-[11px]" style={{ color: '#22c55e' }}>
          <CheckCircle2 size={11} />
          LCP element is well-optimized
        </div>
      )}

      <p className="text-[10px]" style={{ color: '#475569' }}>
        Source: Google PageSpeed Insights — largest-contentful-paint-element audit
      </p>
    </div>
  );
}
