/**
 * Third-Party Script Breakdown (Layer 1)
 * Shows each third-party domain with request count, KB, and blocking ms.
 */

import { useState } from 'react';
import { ChevronDown, ChevronUp, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ThirdPartyEntry {
  domain: string;
  requestCount: number;
  transferBytes: number;
  blockingMs: number;
}

interface Props {
  thirdParties: ThirdPartyEntry[];
}

function formatBytes(bytes: number): string {
  if (bytes > 1_000_000) return `${(bytes / 1_000_000).toFixed(1)}MB`;
  if (bytes > 1_000) return `${Math.round(bytes / 1_000)}KB`;
  return `${bytes}B`;
}

function severityColor(blockingMs: number): string {
  if (blockingMs > 500) return '#ef4444';
  if (blockingMs > 150) return '#eab308';
  return '#22c55e';
}

export default function ThirdPartyBreakdown({ thirdParties }: Props) {
  const [open, setOpen] = useState(false);

  const sorted = [...thirdParties].sort((a, b) => b.blockingMs - a.blockingMs);
  const totalBlockingMs = sorted.reduce((sum, t) => sum + t.blockingMs, 0);
  const heaviest = sorted[0];

  return (
    <div className="rounded-xl overflow-hidden" style={{
      background: 'rgba(255,255,255,0.03)',
      border: '1px solid rgba(255,255,255,0.08)',
    }}>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 text-left"
      >
        <div className="flex items-center gap-2">
          <Globe size={14} style={{ color: '#818cf8' }} />
          <span className="text-xs font-semibold" style={{ color: '#94a3b8' }}>
            Third-party scripts — {sorted.length} domains
          </span>
          {totalBlockingMs > 0 && (
            <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold" style={{
              background: `${severityColor(totalBlockingMs)}18`,
              color: severityColor(totalBlockingMs),
              border: `1px solid ${severityColor(totalBlockingMs)}33`,
            }}>
              ~{totalBlockingMs}ms total blocking
            </span>
          )}
        </div>
        {open ? <ChevronUp size={14} style={{ color: '#64748b' }} /> : <ChevronDown size={14} style={{ color: '#64748b' }} />}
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
            <div className="px-4 pb-4 space-y-2">
              {heaviest && heaviest.blockingMs > 100 && (
                <p className="text-[11px] p-2 rounded-lg" style={{
                  background: 'rgba(234,179,8,0.06)',
                  border: '1px solid rgba(234,179,8,0.15)',
                  color: '#ca8a04',
                }}>
                  Your heaviest third-party is <strong>{heaviest.domain}</strong> adding ~{heaviest.blockingMs}ms to Time to Interactive.
                  Consider loading it with <code className="text-xs">defer</code> or <code className="text-xs">async</code>.
                </p>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-[11px]">
                  <thead>
                    <tr style={{ color: '#475569' }}>
                      <th className="text-left pb-2 font-medium">Domain</th>
                      <th className="text-right pb-2 font-medium">Requests</th>
                      <th className="text-right pb-2 font-medium">Size</th>
                      <th className="text-right pb-2 font-medium">Blocking</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sorted.map((t, i) => (
                      <tr key={i} style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                        <td className="py-1.5 pr-3" style={{ color: '#94a3b8' }}>
                          {t.domain}
                        </td>
                        <td className="py-1.5 text-right" style={{ color: '#64748b' }}>
                          {t.requestCount}
                        </td>
                        <td className="py-1.5 text-right" style={{ color: '#64748b' }}>
                          {formatBytes(t.transferBytes)}
                        </td>
                        <td className="py-1.5 text-right font-semibold" style={{ color: severityColor(t.blockingMs) }}>
                          {t.blockingMs > 0 ? `${t.blockingMs}ms` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="text-[10px]" style={{ color: '#475569' }}>
                🟢 VERIFIED — Source: Google PageSpeed Insights third-party-summary audit
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
