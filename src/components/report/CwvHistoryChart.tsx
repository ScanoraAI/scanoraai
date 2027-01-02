/**
 * CwvHistoryChart — Core Web Vitals trend chart
 *
 * Shows LCP, FCP, CLS, and INP across the last N audit runs as a
 * multi-line SVG chart. Renders only when ≥2 data points exist for
 * at least one metric.
 *
 * Design: dark-glass card, colour-coded lines per metric, threshold
 * bands (Good / Needs Improvement / Poor) drawn as horizontal rules.
 */

import { useRef } from 'react';
import { useInView } from 'motion/react';
import { motion } from 'motion/react';
import type { AuditReport } from '@/lib/ai-engine';

type CwvPoint = NonNullable<NonNullable<AuditReport['history']>['cwvHistory']>[number];

interface Props {
  cwvHistory: CwvPoint[];
  /** Current audit's CWV (appended as the final point) */
  current?: {
    lcpMs?: number | null;
    fcpMs?: number | null;
    clsScore?: number | null;
    inpMs?: number | null;
    /** Which evidence this point is. Undefined on records stored before it existed. */
    source?: 'field' | 'lab';
    scannedAt: string;
  };
}

// ── Metric config ─────────────────────────────────────────────────────────────
const METRICS = [
  {
    key: 'lcpMs' as const,
    label: 'LCP',
    unit: 's',
    color: '#6366f1',
    // Good < 2500ms, Needs Improvement < 4000ms, Poor ≥ 4000ms
    goodThreshold: 2500,
    poorThreshold: 4000,
    format: (v: number) => `${(v / 1000).toFixed(2)}s`,
  },
  {
    key: 'fcpMs' as const,
    label: 'FCP',
    unit: 's',
    color: '#10b981',
    goodThreshold: 1800,
    poorThreshold: 3000,
    format: (v: number) => `${(v / 1000).toFixed(2)}s`,
  },
  {
    key: 'inpMs' as const,
    label: 'INP',
    unit: 'ms',
    color: '#f59e0b',
    goodThreshold: 200,
    poorThreshold: 500,
    format: (v: number) => `${Math.round(v)}ms`,
  },
] as const;

const CLS_METRIC = {
  key: 'clsScore' as const,
  label: 'CLS',
  unit: '',
  color: '#ec4899',
  goodThreshold: 0.1,
  poorThreshold: 0.25,
  format: (v: number) => v.toFixed(3),
};

function shortDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function statusColor(value: number, good: number, poor: number): string {
  if (value <= good) return '#10b981';
  if (value <= poor) return '#f59e0b';
  return '#ef4444';
}

// ── Single metric sparkline ───────────────────────────────────────────────────
function MetricLine({
  points,
  sources,
  metric,
  dates,
}: {
  points: (number | null | undefined)[];
  /** Per-point evidence source, so a lab run cannot be drawn as a field point. */
  sources: Array<'field' | 'lab' | undefined>;
  metric: typeof METRICS[number] | typeof CLS_METRIC;
  dates: string[];
}) {
  const valid = points.filter((v): v is number => v != null);
  if (valid.length < 2) return null;

  const W = 260;
  const H = 60;
  const PAD = { t: 8, b: 20, l: 4, r: 4 };
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;

  const minV = Math.min(...valid) * 0.9;
  const maxV = Math.max(...valid) * 1.1 || 1;
  const range = maxV - minV || 1;

  // Build coordinate arrays — skip null points
  const coords: Array<{ x: number; y: number; v: number; date: string; source?: 'field' | 'lab' } | null> = points.map(
    (v, i) => {
      if (v == null) return null;
      const validIdx = points.slice(0, i + 1).filter((p) => p != null).length - 1;
      const totalValid = valid.length;
      const x = PAD.l + (validIdx / Math.max(totalValid - 1, 1)) * innerW;
      const y = PAD.t + innerH - ((v - minV) / range) * innerH;
      const src = sources[i];
      return { x, y, v, date: dates[i] ?? '', ...(src ? { source: src } : {}) };
    },
  );

  const nonNull = coords.filter((c): c is NonNullable<typeof c> => c !== null);
  const pathD = nonNull
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const latest = nonNull[nonNull.length - 1];
  const latestColor = latest ? statusColor(latest.v, metric.goodThreshold, metric.poorThreshold) : metric.color;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-semibold" style={{ color: metric.color }}>
          {metric.label}
        </span>
        {latest && (
          <span className="text-xs font-mono font-bold" style={{ color: latestColor }}>
            {metric.format(latest.v)}
          </span>
        )}
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        height={H}
        aria-label={`${metric.label} trend`}
        role="img"
      >
        {/* Good threshold line */}
        {(() => {
          const gy = PAD.t + innerH - ((metric.goodThreshold - minV) / range) * innerH;
          if (gy >= PAD.t && gy <= PAD.t + innerH) {
            return (
              <line
                x1={PAD.l} y1={gy} x2={W - PAD.r} y2={gy}
                stroke="#10b981" strokeWidth="0.5" strokeDasharray="3,3" opacity="0.4"
              />
            );
          }
          return null;
        })()}
        {/* Trend line */}
        <path
          d={pathD}
          fill="none"
          stroke={metric.color}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Dots — filled = field (CrUX), hollow = lab (Lighthouse) */}
        {nonNull.map((c, i) => {
          const isLab = c.source === 'lab';
          const dotColor = i === nonNull.length - 1 ? latestColor : metric.color;
          return (
            <circle
              key={i}
              cx={c.x}
              cy={c.y}
              r={i === nonNull.length - 1 ? 3.5 : 2.5}
              fill={isLab ? 'none' : dotColor}
              stroke={isLab ? dotColor : 'none'}
              strokeWidth={isLab ? 1.2 : 0}
              opacity={i === nonNull.length - 1 ? 1 : 0.6}
            />
          );
        })}
        {/* X-axis date labels */}
        {nonNull.map((c, i) => (
          (i === 0 || i === nonNull.length - 1) && (
            <text
              key={`lbl-${i}`}
              x={c.x}
              y={H - 4}
              textAnchor={i === 0 ? 'start' : 'end'}
              fontSize="8"
              fill="rgba(148,163,184,0.7)"
            >
              {shortDate(c.date)}
            </text>
          )
        ))}
      </svg>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function CwvHistoryChart({ cwvHistory, current }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });

  // Merge history + current into a single ordered array
  const allPoints: CwvPoint[] = [
    ...cwvHistory,
    ...(current ? [current] : []),
  ].slice(-8); // keep last 8 runs

  if (allPoints.length < 2) return null;

  const dates = allPoints.map((p) => p.scannedAt);
  const sources = allPoints.map((p) => p.source);
  const lcpPts = allPoints.map((p) => p.lcpMs ?? null);
  const fcpPts = allPoints.map((p) => p.fcpMs ?? null);
  const inpPts = allPoints.map((p) => p.inpMs ?? null);
  const clsPts = allPoints.map((p) => p.clsScore ?? null);
  // Mixed series are the case this chart used to hide: a lab run plotted on
  // the same line as CrUX field points, with nothing saying which was which.
  const hasField = sources.includes('field');
  const hasLab = sources.includes('lab');
  const mixed = hasField && hasLab;

  // Only render if at least one metric has ≥2 valid points
  const hasData = [lcpPts, fcpPts, inpPts, clsPts].some(
    (arr) => arr.filter((v) => v != null).length >= 2,
  );
  if (!hasData) return null;

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 16 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="rounded-2xl border p-5"
      style={{
        borderColor: 'rgba(99,102,241,0.15)',
        background: 'rgba(255,255,255,0.01)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-foreground">Core Web Vitals Trend</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {allPoints.length} audits · dashed line = Good threshold
            {mixed ? ' · filled dots are CrUX field data, hollow dots are Lighthouse lab runs' : ''}
            {!mixed && hasLab ? ' · all points are Lighthouse lab runs' : ''}
            {!mixed && hasField ? ' · all points are CrUX field data' : ''}
          </p>
        </div>
        <div
          className="text-xs px-2 py-0.5 rounded-full font-medium"
          style={{
            background: 'rgba(99,102,241,0.1)',
            border: '1px solid rgba(99,102,241,0.2)',
            color: '#6366f1',
          }}
        >
          CWV History
        </div>
      </div>

      {/* 2×2 grid of metric sparklines */}
      <div className="grid grid-cols-2 gap-4">
        <MetricLine points={lcpPts} sources={sources} metric={METRICS[0]} dates={dates} />
        <MetricLine points={fcpPts} sources={sources} metric={METRICS[1]} dates={dates} />
        <MetricLine points={inpPts} sources={sources} metric={METRICS[2]} dates={dates} />
        <MetricLine points={clsPts} sources={sources} metric={CLS_METRIC} dates={dates} />
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 mt-4 pt-3 border-t" style={{ borderColor: 'rgba(99,102,241,0.1)' }}>
        {[...METRICS, CLS_METRIC].map((m) => (
          <div key={m.key} className="flex items-center gap-1.5">
            <div className="w-3 h-0.5 rounded-full" style={{ background: m.color }} />
            <span className="text-xs text-muted-foreground">{m.label}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5 ml-auto">
          <div className="w-3 h-0.5 rounded-full" style={{ background: '#10b981', opacity: 0.5 }} />
          <span className="text-xs text-muted-foreground">Good threshold</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px]" style={{ color: 'rgba(148,163,184,0.9)' }}>●</span>
          <span className="text-xs text-muted-foreground">CrUX field</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px]" style={{ color: 'rgba(148,163,184,0.9)' }}>○</span>
          <span className="text-xs text-muted-foreground">Lighthouse lab</span>
        </div>
      </div>
    </motion.div>
  );
}
