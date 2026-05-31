/**
 * Score Stability Panel (Layer 4)
 * Shows median, range, and variance across 5 Lighthouse runs.
 * Flags high variance with a warning.
 */

import { useState } from 'react';
import { ChevronDown, ChevronUp, AlertTriangle, CheckCircle2, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  stability: {
    runCount: number;
    allScores: number[];
    median: number;
    min: number;
    max: number;
    variance: number;
    highVariance: boolean;
  };
  /** The URL being audited — used to generate a "verify on PageSpeed" link */
  auditedUrl?: string;
}

export default function ScoreStabilityPanel({ stability, auditedUrl }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{
        background: 'rgba(255,255,255,0.03)',
        border: `1px solid ${stability.highVariance ? 'rgba(234,179,8,0.3)' : 'rgba(255,255,255,0.08)'}`,
      }}
    >
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 text-left"
      >
        <div className="flex items-center gap-2">
          {stability.highVariance ? (
            <AlertTriangle size={14} style={{ color: '#eab308' }} />
          ) : (
            <CheckCircle2 size={14} style={{ color: '#22c55e' }} />
          )}
          <span className="text-xs font-semibold" style={{ color: '#94a3b8' }}>
            Score stability — {stability.runCount} Lighthouse runs
          </span>
          <span
            className="text-xs font-bold px-2 py-0.5 rounded-full"
            style={{
              background: stability.highVariance ? 'rgba(234,179,8,0.15)' : 'rgba(34,197,94,0.12)',
              color: stability.highVariance ? '#eab308' : '#22c55e',
              border: `1px solid ${stability.highVariance ? 'rgba(234,179,8,0.3)' : 'rgba(34,197,94,0.25)'}`,
            }}
          >
            {stability.highVariance ? `⚠ High variance (±${stability.variance} pts)` : `Stable (±${stability.variance} pts)`}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs" style={{ color: '#64748b' }}>
            Range: {stability.min}–{stability.max}
          </span>
          {open ? <ChevronUp size={14} style={{ color: '#64748b' }} /> : <ChevronDown size={14} style={{ color: '#64748b' }} />}
        </div>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-3">
              {/* Score bars */}
              <div className="space-y-1.5">
                {stability.allScores.map((score, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="text-[10px] w-12 text-right" style={{ color: '#64748b' }}>
                      Run {i + 1}
                    </span>
                    <div className="flex-1 h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${score}%`,
                          background: score === stability.median
                            ? 'linear-gradient(90deg, #6366F1, #a763f1)'
                            : 'rgba(99,102,241,0.4)',
                        }}
                      />
                    </div>
                    <span
                      className="text-[10px] w-8 font-mono"
                      style={{ color: score === stability.median ? '#818cf8' : '#64748b' }}
                    >
                      {score}
                      {score === stability.median && <span className="ml-0.5 text-[8px]">med</span>}
                    </span>
                  </div>
                ))}
              </div>

              {stability.highVariance && (
                <p className="text-[11px] leading-relaxed p-3 rounded-lg" style={{
                  background: 'rgba(234,179,8,0.06)',
                  border: '1px solid rgba(234,179,8,0.2)',
                  color: '#ca8a04',
                }}>
                  ⚠ High variance detected (±{stability.variance} pts). Your score fluctuates significantly across runs.
                  This often means render-blocking third-party scripts or inconsistent server response times.
                  We show the <strong>median</strong> score ({stability.median}) as your primary score.
                </p>
              )}

              <p className="text-[10px]" style={{ color: '#475569' }}>
                Scores shown are medians across {stability.runCount} independent PageSpeed Insights runs.
                Source: Google PageSpeed Insights API.
              </p>

              {/* Verify link */}
              {auditedUrl && (
                <a
                  href={`https://pagespeed.web.dev/analysis?url=${encodeURIComponent(auditedUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[10px] font-semibold px-3 py-1.5 rounded-lg"
                  style={{
                    background: 'rgba(16,185,129,0.07)',
                    border: '1px solid rgba(16,185,129,0.2)',
                    color: '#10b981',
                    textDecoration: 'none',
                  }}
                >
                  <ExternalLink size={10} />
                  Verify on pagespeed.web.dev ↗
                </a>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
