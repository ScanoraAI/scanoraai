/**
 * ScanTheater.tsx
 *
 * Premium live-scan theater component.
 * Streams real-time provider status via SSE (/api/audit/stream/:auditId).
 * Each provider reports in with duration, status, and a one-line summary.
 * Watching 17 real providers check in is the most compelling 30 seconds in the product.
 *
 * Usage:
 *   <ScanTheater auditId={id} onComplete={(result) => navigate(`/report/${id}`)} />
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertCircle, Clock, Wifi, WifiOff } from 'lucide-react';

export interface ProviderUpdate {
  provider: string;   // e.g. "SSL Labs"
  status: 'running' | 'done' | 'error' | 'skipped';
  durationMs?: number;
  summary?: string;   // one-line human result e.g. "A+ rating, HSTS enabled"
  score?: number;
}

export interface TheaterEvent {
  type: 'provider_update' | 'progress' | 'complete' | 'error';
  provider?: ProviderUpdate;
  overallProgress?: number;  // 0-100
  result?: unknown;
  message?: string;
}

interface ScanTheaterProps {
  auditId: string;
  targetUrl: string;
  onComplete?: (result: unknown) => void;
  onError?: (message: string) => void;
}

function statusColor(status: ProviderUpdate['status']): string {
  switch (status) {
    case 'done':    return '#22c55e';
    case 'error':   return '#ef4444';
    case 'skipped': return '#64748b';
    default:        return '#6366f1';
  }
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function ProviderRow({ update, index }: { update: ProviderUpdate; index: number }) {
  const color = statusColor(update.status);
  const isRunning = update.status === 'running';

  return (
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.25, delay: index * 0.03, ease: [0.16, 1, 0.3, 1] }}
      className="flex items-center gap-3 py-2 px-3 rounded-lg"
      style={{
        background: isRunning ? 'rgba(99,102,241,0.08)' : 'transparent',
        transition: 'background 200ms ease',
      }}
    >
      {/* Status icon */}
      <div className="flex-shrink-0 w-4 h-4 flex items-center justify-center">
        {update.status === 'done' && <CheckCircle2 size={14} style={{ color: '#22c55e' }} />}
        {update.status === 'error' && <AlertCircle size={14} style={{ color: '#ef4444' }} />}
        {update.status === 'skipped' && <Clock size={14} style={{ color: '#64748b' }} />}
        {isRunning && (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
            className="w-3.5 h-3.5 rounded-full border-2"
            style={{ borderColor: '#6366f1', borderTopColor: 'transparent' }}
          />
        )}
      </div>

      {/* Provider name */}
      <span
        className="text-xs font-medium w-28 flex-shrink-0 truncate"
        style={{ color: isRunning ? '#a5b4fc' : '#94a3b8' }}
      >
        {update.provider}
      </span>

      {/* Summary */}
      <span className="flex-1 text-xs truncate" style={{ color: '#64748b' }}>
        {update.status === 'running' ? 'collecting…' : (update.summary ?? '')}
      </span>

      {/* Duration + score */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {update.durationMs !== undefined && update.status !== 'running' && (
          <span className="text-[10px] font-mono" style={{ color: '#475569' }}>
            {formatDuration(update.durationMs)}
          </span>
        )}
        {update.score !== undefined && (
          <span
            className="text-xs font-bold font-mono"
            style={{ color }}
          >
            {update.score}
          </span>
        )}
        {update.status === 'done' && !update.score && (
          <span className="text-[10px] font-semibold" style={{ color: '#22c55e' }}>✓</span>
        )}
        {update.status === 'error' && (
          <span className="text-[10px]" style={{ color: '#ef4444' }}>failed</span>
        )}
      </div>
    </motion.div>
  );
}

export default function ScanTheater({ auditId, targetUrl, onComplete, onError }: ScanTheaterProps) {
  const [providers, setProviders] = useState<Map<string, ProviderUpdate & { index: number }>>(new Map());
  const [progress, setProgress] = useState(0);
  const [connected, setConnected] = useState(false);
  const [done, setDone] = useState(false);
  const providerIndexRef = useRef(0);
  const esRef = useRef<EventSource | null>(null);

  const handleEvent = useCallback((raw: string) => {
    try {
      const event = JSON.parse(raw) as TheaterEvent;

      if (event.type === 'provider_update' && event.provider) {
        setProviders(prev => {
          const next = new Map(prev);
          const existing = prev.get(event.provider!.provider);
          next.set(event.provider!.provider, {
            ...event.provider!,
            index: existing?.index ?? providerIndexRef.current++,
          });
          return next;
        });
      }

      if (event.type === 'progress' && event.overallProgress !== undefined) {
        setProgress(event.overallProgress);
      }

      if (event.type === 'complete') {
        setProgress(100);
        setDone(true);
        esRef.current?.close();
        setTimeout(() => onComplete?.(event.result), 800);
      }

      if (event.type === 'error') {
        esRef.current?.close();
        onError?.(event.message ?? 'Audit failed');
      }
    } catch {
      // non-JSON lines are ignored
    }
  }, [onComplete, onError]);

  useEffect(() => {
    const es = new EventSource(`/api/audit/stream/${auditId}`);
    esRef.current = es;

    es.onopen = () => setConnected(true);
    es.onmessage = (e) => handleEvent(e.data as string);
    es.onerror = () => {
      setConnected(false);
      // SSE auto-reconnects; only report if it stays broken
    };

    return () => es.close();
  }, [auditId, handleEvent]);

  const sorted = [...providers.values()].sort((a, b) => a.index - b.index);
  const doneCount = sorted.filter(p => p.status === 'done' || p.status === 'error').length;
  const total = sorted.length;

  return (
    <div
      className="rounded-2xl border overflow-hidden"
      style={{ borderColor: 'rgba(99,102,241,0.18)', background: 'rgba(13,15,26,0.7)' }}
    >
      {/* Header */}
      <div className="px-5 py-4 border-b" style={{ borderColor: 'rgba(99,102,241,0.1)' }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="flex items-center gap-2">
              {connected
                ? <Wifi size={13} style={{ color: '#22c55e' }} />
                : <WifiOff size={13} style={{ color: '#64748b' }} />}
              <h3 className="text-sm font-semibold" style={{ color: '#e2e8f0' }}>
                {done ? 'Audit complete' : 'Auditing live…'}
              </h3>
            </div>
            <p className="text-[11px] mt-0.5" style={{ color: '#64748b' }}>
              {targetUrl}
            </p>
          </div>
          <span className="text-xs font-mono" style={{ color: '#6366f1' }}>
            {doneCount}/{total || '?'}
          </span>
        </div>

        {/* Progress bar */}
        <div
          className="h-1 rounded-full overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.06)' }}
        >
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, #6366f1, #a763f1)' }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Provider list */}
      <div className="p-2 space-y-0.5 max-h-96 overflow-y-auto">
        <AnimatePresence initial={false}>
          {sorted.map((p) => (
            <ProviderRow key={p.provider} update={p} index={p.index} />
          ))}
        </AnimatePresence>

        {sorted.length === 0 && (
          <div className="py-8 text-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
              className="w-6 h-6 rounded-full border-2 mx-auto mb-3"
              style={{ borderColor: '#6366f1', borderTopColor: 'transparent' }}
            />
            <p className="text-xs" style={{ color: '#64748b' }}>Connecting to audit engine…</p>
          </div>
        )}
      </div>
    </div>
  );
}
