/**
 * EvidenceLabel — small chip rendering one of the seven canonical
 * evidence categories (measured / field / lab / observed / inferred /
 * ai_explained / unavailable).
 *
 * Used wherever the engine surfaces a number, score, finding, or
 * provider claim. The chip answers "how was this produced?" at a
 * glance.
 *
 * See src/lib/evidence-labels.ts for the full vocabulary.
 */

import type { EvidenceLabel as EvidenceLabelType } from '@/lib/evidence-labels';
import { getEvidenceMeta } from '@/lib/evidence-labels';

interface Props {
  label: EvidenceLabelType;
  /** Optional extra text appended after the label (e.g. provider name). */
  detail?: string;
  size?: 'xs' | 'sm';
  className?: string;
}

export function EvidenceLabel({ label, detail, size = 'xs', className = '' }: Props) {
  const meta = getEvidenceMeta(label);
  const isXs = size === 'xs';

  return (
    <span
      title={meta.description}
      className={`inline-flex items-center gap-1 rounded font-semibold ${
        isXs ? 'text-[10px] px-1.5 py-0.5' : 'text-[11px] px-2 py-0.5'
      } ${className}`}
      style={{
        background: meta.tint,
        color: meta.color,
        border: `1px solid ${meta.color}30`,
      }}
    >
      <span aria-hidden style={{ fontSize: '0.85em', lineHeight: 1 }}>
        {meta.symbol}
      </span>
      <span>{meta.display}</span>
      {detail && (
        <span className="opacity-70 font-normal">· {detail}</span>
      )}
    </span>
  );
}
