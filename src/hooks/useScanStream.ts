/**
 * useScanStream.ts
 *
 * React hook that connects to the audit SSE stream and returns live provider
 * updates, overall progress, and a done/error state.
 *
 * The hook handles:
 *   - SSE connection lifecycle
 *   - Graceful reconnect on transient network errors
 *   - Cleanup on unmount
 *
 * Usage:
 *   const { providers, progress, done, error } = useScanStream(auditId);
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ProviderUpdate, TheaterEvent } from '../components/ScanTheater';

export interface ScanStreamState {
  providers: ProviderUpdate[];
  progress: number;
  done: boolean;
  connected: boolean;
  error: string | null;
  result: unknown | null;
}

export function useScanStream(auditId: string | null): ScanStreamState {
  const [providers, setProviders] = useState<Map<string, ProviderUpdate>>(new Map());
  const [progress, setProgress]   = useState(0);
  const [done, setDone]           = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError]         = useState<string | null>(null);
  const [result, setResult]       = useState<unknown | null>(null);
  const esRef = useRef<EventSource | null>(null);

  const handleMessage = useCallback((raw: string) => {
    try {
      const event = JSON.parse(raw) as TheaterEvent;

      if (event.type === 'provider_update' && event.provider) {
        setProviders(prev => {
          const next = new Map(prev);
          next.set(event.provider!.provider, event.provider!);
          return next;
        });
      }
      if (event.type === 'progress') {
        setProgress(event.overallProgress ?? 0);
      }
      if (event.type === 'complete') {
        setProgress(100);
        setResult(event.result ?? null);
        setDone(true);
        esRef.current?.close();
      }
      if (event.type === 'error') {
        setError(event.message ?? 'Audit failed');
        esRef.current?.close();
      }
    } catch {
      // ignore non-JSON
    }
  }, []);

  useEffect(() => {
    if (!auditId) return;

    const es = new EventSource(`/api/audit/stream/${auditId}`);
    esRef.current = es;

    es.onopen = () => { setConnected(true); setError(null); };
    es.onmessage = (e) => handleMessage(e.data as string);
    es.onerror = () => setConnected(false);

    return () => es.close();
  }, [auditId, handleMessage]);

  return {
    providers: [...providers.values()],
    progress,
    done,
    connected,
    error,
    result,
  };
}
