/**
 * History Delta Banner (Layer 4)
 * Shows score change since last audit.
 */

import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface HistoryDelta {
  previousScore: number;
  previousScannedAt: string;
  delta: number;
  improved: boolean;
  auditCount: number;
  allScores: Array<{ score: number; scannedAt: string }>;
}

interface Props {
  history: HistoryDelta;
  currentScore: number;
}

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor(diff / 3_600_000);
  const minutes = Math.floor(diff / 60_000);
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
}

export default function HistoryDeltaBanner({ history, currentScore }: Props) {
  const { delta, improved, previousScore, previousScannedAt, auditCount, allScores } = history;
  const unchanged = delta === 0;

  const color = unchanged ? '#64748b' : improved ? '#22c55e' : '#ef4444';
  const bg = unchanged ? 'rgba(100,116,139,0.08)' : improved ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.08)';
  const border = unchanged ? 'rgba(100,116,139,0.2)' : improved ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)';

  return (
    <div className="rounded-xl p-3 flex items-center justify-between gap-4" style={{ background: bg, border: `1px solid ${border}` }}>
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${color}18` }}>
          {unchanged ? <Minus size={14} style={{ color }} /> : improved ? <TrendingUp size={14} style={{ color }} /> : <TrendingDown size={14} style={{ color }} />}
        </div>
        <div>
          <div className="text-xs font-semibold" style={{ color }}>
            Previously audited {timeAgo(previousScannedAt)}
          </div>
          <div className="text-[11px]" style={{ color: '#64748b' }}>
            Score changed: {previousScore} → {currentScore}
            {' '}
            <span className="font-bold" style={{ color }}>
              ({delta > 0 ? '+' : ''}{delta})
            </span>
            {' · '}
            {auditCount} total audit{auditCount > 1 ? 's' : ''}
          </div>
        </div>
      </div>

      {/* Mini sparkline */}
      {allScores.length >= 2 && (
        <div className="flex items-end gap-0.5 h-6 flex-shrink-0">
          {[...allScores, { score: currentScore, scannedAt: new Date().toISOString() }].slice(-8).map((s, i, arr) => {
            const max = Math.max(...arr.map(x => x.score));
            const min = Math.min(...arr.map(x => x.score));
            const range = max - min || 1;
            const height = Math.max(2, Math.round(((s.score - min) / range) * 20));
            const isLast = i === arr.length - 1;
            return (
              <div
                key={i}
                className="w-1 rounded-sm"
                style={{
                  height: `${height}px`,
                  background: isLast ? color : `${color}55`,
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
