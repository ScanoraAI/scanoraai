/**
 * WhatChangedBanner — score delta + current issue snapshot vs previous audit.
 *
 * Shows: score delta, current critical/medium counts (not a real diff —
 * we don't store previous signal lists), and score history.
 * Requires history data with at least 1 previous audit.
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp,
  CheckCircle2, ArrowRight,
} from 'lucide-react';
import type { AuditReport } from '@/lib/ai-engine';

interface Props {
  history: NonNullable<AuditReport['history']>;
  currentScore: number;
  currentSignals: AuditReport['signals'];
}

export default function WhatChangedBanner({ history, currentScore, currentSignals }: Props) {
  const [expanded, setExpanded] = useState(false);

  const delta = history.delta;
  const prev = history.previousScore;
  const prevDate = new Date(history.previousScannedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const improved = delta > 0;
  const unchanged = delta === 0;

  const trendColor = improved ? '#10b981' : unchanged ? '#94a3b8' : '#ef4444';
  const TrendIcon = improved ? TrendingUp : unchanged ? Minus : TrendingDown;

  // Derive new/resolved issues from signal IDs vs previous audit
  const criticalCount = currentSignals.filter(s => s.severity === 'Critical').length;
  const mediumCount = currentSignals.filter(s => s.severity === 'Medium').length;

  // Real signal diff — available when previousSignalIds is stored
  const prevIds = new Set(history.previousSignalIds ?? []);
  const currentIds = new Set(currentSignals.map(s => s.id));
  const newIssues = history.previousSignalIds
    ? currentSignals.filter(s => s.severity !== 'Pass' && !prevIds.has(s.id))
    : [];
  const resolvedIds = history.previousSignalIds
    ? [...prevIds].filter(id => !currentIds.has(id))
    : [];
  const hasDiff = history.previousSignalIds != null;

  // Score history points for mini-bar
  const allScores = history.allScores ?? [];
  const maxScore = Math.max(...allScores.map(s => s.score), currentScore, 1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-2xl border overflow-hidden"
      style={{
        borderColor: `${trendColor}25`,
        background: `${trendColor}06`,
      }}
    >
      {/* Summary row */}
      <button
        onClick={() => setExpanded(o => !o)}
        className="w-full flex items-center gap-4 px-5 py-4 text-left"
        aria-expanded={expanded}
      >
        {/* Trend icon */}
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: `${trendColor}15`, border: `1px solid ${trendColor}30` }}
        >
          <TrendIcon size={18} style={{ color: trendColor }} />
        </div>

        {/* Main text */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-bold text-foreground">
              {improved
                ? `Score improved by ${delta} points`
                : unchanged
                ? 'Score unchanged since last audit'
                : `Score dropped by ${Math.abs(delta)} points`}
            </span>
            <span
              className="text-[10px] font-bold px-2 py-0.5 rounded-full"
              style={{
                background: `${trendColor}12`,
                border: `1px solid ${trendColor}25`,
                color: trendColor,
              }}
            >
              {prev} → {currentScore}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Compared to audit from {prevDate} · {history.auditCount} total audit{history.auditCount !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Score mini-bars */}
        {allScores.length >= 2 && (
          <div className="hidden sm:flex items-end gap-0.5 h-8 flex-shrink-0">
            {allScores.slice(-8).map((s, i) => {
              const h = Math.max(4, (s.score / maxScore) * 32);
              const c = s.score >= 80 ? '#10b981' : s.score >= 60 ? '#f59e0b' : '#ef4444';
              return (
                <div
                  key={i}
                  className="w-2 rounded-sm"
                  style={{ height: h, background: c, opacity: 0.7 }}
                />
              );
            })}
            {/* Current score bar */}
            <div
              className="w-2 rounded-sm"
              style={{
                height: Math.max(4, (currentScore / maxScore) * 32),
                background: trendColor,
              }}
            />
          </div>
        )}

        {expanded ? (
          <ChevronUp size={14} style={{ color: '#64748b', flexShrink: 0 }} />
        ) : (
          <ChevronDown size={14} style={{ color: '#64748b', flexShrink: 0 }} />
        )}
      </button>

      {/* Expanded detail */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div
              className="px-5 pb-5 pt-1 border-t space-y-4"
              style={{ borderColor: `${trendColor}15` }}
            >
              {/* Signal diff — new vs resolved issues */}
              {hasDiff && (newIssues.length > 0 || resolvedIds.length > 0) && (
                <div className="grid grid-cols-2 gap-3">
                  {/* New issues */}
                  <div
                    className="rounded-xl p-3"
                    style={{ background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.15)' }}
                  >
                    <p className="text-[10px] font-bold mb-1.5" style={{ color: '#ef4444' }}>
                      {newIssues.length} new issue{newIssues.length !== 1 ? 's' : ''} found
                    </p>
                    {newIssues.slice(0, 3).map(s => (
                      <p key={s.id} className="text-[10px] text-muted-foreground truncate">
                        + {s.title}
                      </p>
                    ))}
                    {newIssues.length > 3 && (
                      <p className="text-[9px] text-muted-foreground mt-0.5">
                        …and {newIssues.length - 3} more
                      </p>
                    )}
                  </div>
                  {/* Resolved issues */}
                  <div
                    className="rounded-xl p-3"
                    style={{ background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.15)' }}
                  >
                    <p className="text-[10px] font-bold mb-1.5" style={{ color: '#10b981' }}>
                      {resolvedIds.length} issue{resolvedIds.length !== 1 ? 's' : ''} resolved
                    </p>
                    {resolvedIds.slice(0, 3).map(id => (
                      <p key={id} className="text-[10px] text-muted-foreground truncate">
                        ✓ {id.replace(/[:-]/g, ' ')}
                      </p>
                    ))}
                    {resolvedIds.length > 3 && (
                      <p className="text-[9px] text-muted-foreground mt-0.5">
                        …and {resolvedIds.length - 3} more
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Current issue snapshot — clearly labelled as current state, not a diff */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  {
                    label: 'Critical Now',
                    value: criticalCount,
                    color: criticalCount > 0 ? '#ef4444' : '#10b981',
                    note: criticalCount > 0 ? 'Need immediate attention' : 'None found',
                  },
                  {
                    label: 'Medium Now',
                    value: mediumCount,
                    color: mediumCount > 0 ? '#f59e0b' : '#10b981',
                    note: mediumCount > 0 ? 'Should be addressed' : 'None found',
                  },
                  {
                    label: 'Score Change',
                    value: `${delta > 0 ? '+' : ''}${delta}`,
                    color: trendColor,
                    note: `${prev} → ${currentScore}`,
                  },
                ].map(item => (
                  <div
                    key={item.label}
                    className="rounded-xl p-3 text-center"
                    style={{
                      background: `${item.color}08`,
                      border: `1px solid ${item.color}20`,
                    }}
                  >
                    <p
                      className="text-xl font-black font-mono"
                      style={{ color: item.color }}
                    >
                      {item.value}
                    </p>
                    <p className="text-[10px] font-semibold text-foreground mt-0.5">
                      {item.label}
                    </p>
                    <p className="text-[9px] text-muted-foreground mt-0.5">{item.note}</p>
                  </div>
                ))}
              </div>

              {/* Score history list */}
              {allScores.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground mb-2">
                    Score history
                  </p>
                  <div className="space-y-1.5">
                    {[...allScores]
                      .sort((a, b) => new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime())
                      .slice(0, 6)
                      .map((s, i) => {
                        const c = s.score >= 80 ? '#10b981' : s.score >= 60 ? '#f59e0b' : '#ef4444';
                        return (
                          <div key={i} className="flex items-center gap-3">
                            <span
                              className="text-[10px] font-mono w-6 text-right flex-shrink-0"
                              style={{ color: c }}
                            >
                              {s.score}
                            </span>
                            <div
                              className="flex-1 h-1.5 rounded-full overflow-hidden"
                              style={{ background: 'rgba(255,255,255,0.05)' }}
                            >
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${s.score}%`, background: c }}
                              />
                            </div>
                            <span
                              className="text-[9px] text-muted-foreground flex-shrink-0 w-20 text-right"
                            >
                              {new Date(s.scannedAt).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* CTA */}
              {!improved && (
                <div className="flex items-center gap-2 text-xs" style={{ color: '#64748b' }}>
                  <ArrowRight size={11} style={{ color: '#6366F1' }} />
                  <span>
                    Check the <strong style={{ color: '#818cf8' }}>Issues</strong> tab for actionable fixes
                    to recover your score.
                  </span>
                </div>
              )}
              {improved && (
                <div className="flex items-center gap-2 text-xs" style={{ color: '#64748b' }}>
                  <CheckCircle2 size={11} style={{ color: '#10b981' }} />
                  <span>
                    Great progress! Keep fixing remaining issues to push past{' '}
                    <strong style={{ color: '#10b981' }}>
                      {currentScore >= 90 ? '95' : currentScore >= 80 ? '90' : '80'}
                    </strong>.
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
