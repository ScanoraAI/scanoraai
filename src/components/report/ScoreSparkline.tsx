/**
 * ScoreSparkline — tiny SVG line chart of historical overall scores.
 *
 * Renders inline with no external charting library. Shows up to 10 data
 * points. The current score is highlighted with a pulsing dot.
 */

import { useRef } from 'react';
import { motion, useInView } from 'motion/react';
import type { AuditReport } from '@/lib/ai-engine';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface Props {
  history: NonNullable<AuditReport['history']>;
  currentScore: number;
}

function scoreColor(s: number) {
  if (s >= 80) return '#10b981';
  if (s >= 60) return '#f59e0b';
  return '#ef4444';
}

export default function ScoreSparkline({ history, currentScore }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });

  // Build ordered data points: oldest → newest → current
  const raw = [...(history.allScores ?? [])].sort(
    (a, b) => new Date(a.scannedAt).getTime() - new Date(b.scannedAt).getTime(),
  );
  // Append current score as the final point using the audit's own timestamp
  const currentTs = history.previousScannedAt
    ? new Date(Date.now()).toISOString() // current run = now
    : new Date().toISOString();
  const points: Array<{ score: number; scannedAt: string }> = [
    ...raw,
    { score: currentScore, scannedAt: currentTs },
  ].slice(-10); // keep last 10

  // Need at least 2 points to draw a line (1 historical + current)
  if (points.length < 2) return null;

  const W = 280;
  const H = 72;
  const PAD = 8;
  const innerW = W - PAD * 2;
  const innerH = H - PAD * 2;

  const scores = points.map(p => p.score);
  const minS = Math.max(0, Math.min(...scores) - 5);
  const maxS = Math.min(100, Math.max(...scores) + 5);
  const range = maxS - minS || 1;

  const toX = (i: number) => PAD + (i / (points.length - 1)) * innerW;
  const toY = (s: number) => PAD + innerH - ((s - minS) / range) * innerH;

  const pathD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.score).toFixed(1)}`)
    .join(' ');

  // Area fill path
  const areaD =
    pathD +
    ` L ${toX(points.length - 1).toFixed(1)} ${(PAD + innerH).toFixed(1)}` +
    ` L ${PAD.toFixed(1)} ${(PAD + innerH).toFixed(1)} Z`;

  const delta = history.delta;
  const TrendIcon = delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus;
  const trendColor = delta > 0 ? '#10b981' : delta < 0 ? '#ef4444' : '#94a3b8';
  const currentColor = scoreColor(currentScore);

  return (
    <div
      className="rounded-2xl border p-5"
      style={{
        borderColor: 'rgba(99,102,241,0.15)',
        background: 'rgba(255,255,255,0.01)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-foreground">Score History</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {points.length} audits · last {history.auditCount} recorded
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold"
            style={{
              background: `${trendColor}12`,
              border: `1px solid ${trendColor}30`,
              color: trendColor,
            }}
          >
            <TrendIcon size={11} />
            {delta > 0 ? '+' : ''}{delta} pts
          </div>
          <div
            className="text-2xl font-black font-mono"
            style={{ color: currentColor }}
          >
            {currentScore}
          </div>
        </div>
      </div>

      {/* SVG sparkline */}
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        height={H}
        aria-label={`Score trend: ${scores.join(', ')}`}
        role="img"
        style={{ overflow: 'visible' }}
      >
        {/* Horizontal grid lines */}
        {[25, 50, 75].map(g => (
          <line
            key={g}
            x1={PAD}
            y1={toY(g)}
            x2={W - PAD}
            y2={toY(g)}
            stroke="rgba(255,255,255,0.04)"
            strokeWidth={1}
          />
        ))}

        {/* Area fill */}
        <defs>
          <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366F1" stopOpacity={0.18} />
            <stop offset="100%" stopColor="#6366F1" stopOpacity={0} />
          </linearGradient>
          <clipPath id="sparkClip">
            <motion.rect
              x={0}
              y={0}
              width={inView ? W : 0}
              height={H}
              initial={{ width: 0 }}
              animate={{ width: inView ? W : 0 }}
              transition={{ duration: 1.2, ease: 'easeOut' as const }}
            />
          </clipPath>
        </defs>

        <path d={areaD} fill="url(#sparkGrad)" clipPath="url(#sparkClip)" />

        {/* Line */}
        <motion.path
          d={pathD}
          fill="none"
          stroke="#6366F1"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: inView ? 1 : 0, opacity: inView ? 1 : 0 }}
          transition={{ duration: 1.2, ease: 'easeOut' as const }}
        />

        {/* Data point dots */}
        {points.map((p, i) => {
          const isLast = i === points.length - 1;
          const cx = toX(i);
          const cy = toY(p.score);
          const dotColor = scoreColor(p.score);
          return (
            <g key={i}>
              {isLast ? (
                <>
                  {/* Pulsing ring on current score */}
                  <motion.circle
                    cx={cx}
                    cy={cy}
                    r={8}
                    fill="none"
                    stroke={dotColor}
                    strokeWidth={1.5}
                    initial={{ opacity: 0.6, scale: 0.8 }}
                    animate={{ opacity: [0.6, 0, 0.6], scale: [0.8, 1.6, 0.8] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' as const }}
                    style={{ transformOrigin: `${cx}px ${cy}px` }}
                  />
                  <circle cx={cx} cy={cy} r={4} fill={dotColor} />
                </>
              ) : (
                <motion.circle
                  cx={cx}
                  cy={cy}
                  r={3}
                  fill={dotColor}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: inView ? 1 : 0, scale: inView ? 1 : 0 }}
                  transition={{ duration: 0.3, delay: 0.8 + i * 0.06 }}
                  style={{ transformOrigin: `${cx}px ${cy}px` }}
                />
              )}
              {/* Score label above dot */}
              <motion.text
                x={cx}
                y={cy - 8}
                textAnchor="middle"
                fontSize={9}
                fill={isLast ? dotColor : 'rgba(148,163,184,0.6)'}
                fontFamily="monospace"
                fontWeight={isLast ? 700 : 400}
                initial={{ opacity: 0 }}
                animate={{ opacity: inView ? 1 : 0 }}
                transition={{ duration: 0.3, delay: 1 + i * 0.06 }}
              >
                {p.score}
              </motion.text>
            </g>
          );
        })}
      </svg>

      {/* Date axis */}
      <div className="flex justify-between mt-1 px-2">
        {[points[0], points[points.length - 1]].filter((p): p is NonNullable<typeof p> => p != null).map((p, i) => (
          <span key={i} className="text-[9px] font-mono" style={{ color: 'rgba(148,163,184,0.4)' }}>
            {new Date(p.scannedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
        ))}
      </div>
    </div>
  );
}
