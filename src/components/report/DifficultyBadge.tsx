/**
 * DifficultyBadge
 * ───────────────
 * Renders a colour-coded Easy / Medium / Hard pill derived from an
 * effortScore (1–10, lower = easier) with an optional time-estimate
 * shown inline.
 *
 * Thresholds:
 *   1–3  → Easy   (green)
 *   4–6  → Medium (amber)
 *   7–10 → Hard   (red)
 *
 * Usage:
 *   <DifficultyBadge effortScore={signal.effortScore} fixTime={signal.fixTime} />
 *   <DifficultyBadge effortScore={signal.effortScore} />   // no time estimate
 */

import { Timer } from 'lucide-react';

interface Props {
  effortScore: number;
  /** Optional human-readable time estimate, e.g. "5 min", "30 min" */
  fixTime?: string;
  /** Extra Tailwind classes for the wrapper */
  className?: string;
}

type Tier = 'easy' | 'medium' | 'hard';

function getTier(score: number): Tier {
  if (score <= 3) return 'easy';
  if (score <= 6) return 'medium';
  return 'hard';
}

const TIER_CONFIG: Record<Tier, { label: string; color: string; bg: string; border: string }> = {
  easy: {
    label: 'Easy',
    color: '#10b981',
    bg: 'rgba(16,185,129,0.08)',
    border: 'rgba(16,185,129,0.22)',
  },
  medium: {
    label: 'Medium',
    color: '#f59e0b',
    bg: 'rgba(245,158,11,0.08)',
    border: 'rgba(245,158,11,0.22)',
  },
  hard: {
    label: 'Hard',
    color: '#ef4444',
    bg: 'rgba(239,68,68,0.08)',
    border: 'rgba(239,68,68,0.22)',
  },
};

export default function DifficultyBadge({ effortScore, fixTime, className = '' }: Props) {
  const tier = getTier(effortScore);
  const { label, color, bg, border } = TIER_CONFIG[tier];

  return (
    <span
      className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full flex-shrink-0 ${className}`}
      style={{ color, background: bg, border: `1px solid ${border}` }}
      title={`Fix difficulty: ${label} (effort score ${effortScore}/10)${fixTime ? ` · Est. ${fixTime}` : ''}`}
    >
      {label}
      {fixTime && (
        <>
          <span style={{ color, opacity: 0.45 }}>·</span>
          <Timer size={9} style={{ color, opacity: 0.7 }} aria-hidden="true" />
          <span style={{ fontWeight: 600, opacity: 0.85 }}>{fixTime}</span>
        </>
      )}
    </span>
  );
}
