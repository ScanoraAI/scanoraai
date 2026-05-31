/**
 * PageWeightDonut — SVG donut chart showing page weight composition.
 *
 * Segments: HTML, CSS (external stylesheets), JS (external scripts),
 * Images (estimated from image count × avg size), Other.
 *
 * All data comes from siteFacts + metrics — no external charting library.
 */

import { useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';
import type { AuditReport } from '@/lib/ai-engine';

interface Props {
  siteFacts: NonNullable<AuditReport['siteFacts']>;
  metrics: AuditReport['metrics'];
}

interface Segment {
  label: string;
  bytes: number;
  color: string;
}

function fmtBytes(b: number): string {
  if (b >= 1_048_576) return `${(b / 1_048_576).toFixed(1)} MB`;
  if (b >= 1024) return `${(b / 1024).toFixed(0)} KB`;
  return `${b} B`;
}

// Build arc path for a donut segment
function arcPath(
  cx: number,
  cy: number,
  r: number,
  innerR: number,
  startAngle: number,
  endAngle: number,
): string {
  const toRad = (deg: number) => (deg - 90) * (Math.PI / 180);
  const s = toRad(startAngle);
  const e = toRad(endAngle);
  const x1 = cx + r * Math.cos(s);
  const y1 = cy + r * Math.sin(s);
  const x2 = cx + r * Math.cos(e);
  const y2 = cy + r * Math.sin(e);
  const ix1 = cx + innerR * Math.cos(e);
  const iy1 = cy + innerR * Math.sin(e);
  const ix2 = cx + innerR * Math.cos(s);
  const iy2 = cy + innerR * Math.sin(s);
  const large = endAngle - startAngle > 180 ? 1 : 0;
  return [
    `M ${x1} ${y1}`,
    `A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`,
    `L ${ix1} ${iy1}`,
    `A ${innerR} ${innerR} 0 ${large} 0 ${ix2} ${iy2}`,
    'Z',
  ].join(' ');
}

export default function PageWeightDonut({ siteFacts, metrics }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const [hovered, setHovered] = useState<string | null>(null);

  // Estimate bytes per resource type
  const htmlBytes = siteFacts.htmlBytes ?? 0;
  // Estimate CSS: each external stylesheet ≈ 30 KB avg
  const cssBytes = (siteFacts.externalResources?.stylesheets ?? 0) * 30_000;
  // Estimate JS: each external script ≈ 60 KB avg
  const jsBytes = (siteFacts.externalResources?.scripts ?? 0) * 60_000;
  // Estimate images: count × 80 KB avg (rough)
  const imgCount = (siteFacts.imageFormats
    ? Object.values(siteFacts.imageFormats).reduce((a, b) => a + b, 0)
    : 0);
  const imgBytes = imgCount * 80_000;
  // Inline scripts
  const inlineBytes = siteFacts.inlineScripts?.bytes ?? 0;

  const segments: Segment[] = [
    { label: 'HTML', bytes: htmlBytes, color: '#6366F1' },
    { label: 'CSS', bytes: cssBytes, color: '#a763f1' },
    { label: 'JavaScript', bytes: jsBytes + inlineBytes, color: '#f59e0b' },
    { label: 'Images', bytes: imgBytes, color: '#10b981' },
  ].filter(s => s.bytes > 0);

  const total = segments.reduce((a, s) => a + s.bytes, 0);
  if (total === 0) return null;

  // Also check if we have a real page size from metrics
  const _parsedPageSize = metrics.pageSize
    ? parseFloat(metrics.pageSize) * (metrics.pageSize.includes('MB') ? 1_048_576 : 1024)
    : NaN;
  const realPageSize = Number.isFinite(_parsedPageSize) ? _parsedPageSize : null;

  const SIZE = 160;
  const cx = SIZE / 2;
  const cy = SIZE / 2;
  const R = 62;
  const IR = 40;

  let cursor = 0;
  const arcs = segments.map(seg => {
    const pct = seg.bytes / total;
    const start = cursor;
    const end = cursor + pct * 360;
    cursor = end;
    return { ...seg, start, end, pct };
  });

  return (
    <div
      className="rounded-2xl border p-5"
      style={{
        borderColor: 'rgba(99,102,241,0.15)',
        background: 'rgba(255,255,255,0.01)',
      }}
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-foreground">Page Weight Breakdown</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {realPageSize ? `Actual: ${fmtBytes(realPageSize)} · ` : ''}
            Estimated composition
          </p>
          <p className="text-[10px] mt-0.5" style={{ color: 'rgba(148,163,184,0.5)' }}>
            Estimates may differ for CDN-served sites
          </p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold font-mono text-foreground">{fmtBytes(total)}</p>
          <p className="text-[10px] text-muted-foreground">estimated total</p>
        </div>
      </div>

      <div className="flex items-center gap-6">
        {/* Donut */}
        <div className="flex-shrink-0 relative" style={{ width: SIZE, height: SIZE }}>
          <svg
            ref={ref}
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            width={SIZE}
            height={SIZE}
            aria-label={`Page weight composition: estimated total ${fmtBytes(total)}${realPageSize ? `, actual ${fmtBytes(realPageSize)}` : ''}`}
            role="img"
          >
            {arcs.map((arc, i) => {
              const isHovered = hovered === arc.label;
              return (
                <motion.path
                  key={arc.label}
                  d={arcPath(cx, cy, isHovered ? R + 4 : R, IR, arc.start, arc.end)}
                  fill={arc.color}
                  opacity={hovered && !isHovered ? 0.35 : 1}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{
                    opacity: inView ? (hovered && !isHovered ? 0.35 : 1) : 0,
                    scale: inView ? 1 : 0.6,
                  }}
                  transition={{ duration: 0.5, delay: inView ? i * 0.08 : 0, ease: 'easeOut' as const }}
                  style={{ transformOrigin: `${cx}px ${cy}px`, cursor: 'pointer' }}
                  onMouseEnter={() => setHovered(arc.label)}
                  onMouseLeave={() => setHovered(null)}
                />
              );
            })}
            {/* Centre label */}
            <text
              x={cx}
              y={cy - 6}
              textAnchor="middle"
              fontSize={11}
              fill="#94a3b8"
              fontFamily="monospace"
            >
              {hovered
                ? arcs.find(a => a.label === hovered)
                  ? `${Math.round((arcs.find(a => a.label === hovered)!.pct) * 100)}%`
                  : ''
                : 'Total'}
            </text>
            <text
              x={cx}
              y={cy + 10}
              textAnchor="middle"
              fontSize={10}
              fill={hovered ? arcs.find(a => a.label === hovered)?.color ?? '#e2e8f0' : '#e2e8f0'}
              fontFamily="monospace"
              fontWeight={700}
            >
              {hovered
                ? fmtBytes(arcs.find(a => a.label === hovered)?.bytes ?? 0)
                : fmtBytes(total)}
            </text>
          </svg>
        </div>

        {/* Legend */}
        <div className="flex-1 space-y-2.5">
          {arcs.map(arc => (
            <div
              key={arc.label}
              className="flex items-center gap-2.5 cursor-pointer"
              onMouseEnter={() => setHovered(arc.label)}
              onMouseLeave={() => setHovered(null)}
              style={{ opacity: hovered && hovered !== arc.label ? 0.4 : 1, transition: 'opacity 0.15s' }}
            >
              <div
                className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                style={{ background: arc.color }}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground">{arc.label}</span>
                  <span className="text-xs font-mono text-muted-foreground">{fmtBytes(arc.bytes)}</span>
                </div>
                <div className="h-1 rounded-full mt-1" style={{ background: 'rgba(255,255,255,0.06)' }}>
                  <motion.div
                    className="h-full rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: inView ? `${arc.pct * 100}%` : 0 }}
                    transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' as const }}
                    style={{ background: arc.color }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Threshold note */}
      {total > 3_000_000 && (
        <div
          className="mt-4 px-3 py-2 rounded-lg text-xs flex items-center gap-2"
          style={{
            background: 'rgba(239,68,68,0.06)',
            border: '1px solid rgba(239,68,68,0.18)',
            color: '#fca5a5',
          }}
        >
          <span style={{ color: '#ef4444' }}>⚠</span>
          Page weight exceeds 3 MB — Google recommends under 1.6 MB for mobile.
        </div>
      )}
    </div>
  );
}
