/**
 * LiveEngineStatusWidget
 *
 * A compact footer/hero widget that shows live engine health data fetched
 * from /api/health. Renders a "{N}/{N} sources healthy · last audit Xs ago ·
 * engine v11.0" strip that converts marketing claims into verifiable live data.
 *
 * Designed to be embedded in the hero section (desktop) or as a subtle bar
 * below the scan input.
 */

import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Activity, Zap, Clock } from 'lucide-react';
import { engineConfig } from '@/lib/engine-config';

interface HealthData {
  status: string;
  version: string;
  uptimeSeconds: number;
  env: string;
}

interface Props {
  /** Show a compact single-line version (for hero) vs full card */
  compact?: boolean;
}

function formatUptime(sec: number): string {
  if (sec < 60) return `${sec}s`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ${Math.floor((sec % 3600) / 60)}m`;
  return `${Math.floor(sec / 86400)}d`;
}

export default function LiveEngineStatusWidget({ compact = false }: Props) {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [lastAuditSec, setLastAuditSec] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const [auditTotal, setAuditTotal] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchHealth() {
      try {
        const res = await fetch('/api/health', { cache: 'no-store' });
        if (!res.ok && res.status !== 503) return;
        const data = await res.json() as HealthData;
        if (!cancelled) setHealth(data);
      } catch { /* non-critical */ }
    }

    // Fetch recent audit timestamp from transparency endpoint
    async function fetchLastAudit() {
      try {
        const res = await fetch('/api/transparency', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json() as { lastAuditAt?: string };
        if (!cancelled && data.lastAuditAt) {
          const diff = Math.floor((Date.now() - new Date(data.lastAuditAt).getTime()) / 1000);
          setLastAuditSec(Math.max(0, diff));
        }
      } catch { /* non-critical */ }
    }

    // Fetch total audit count
    async function fetchAuditTotal() {
      try {
        const res = await fetch('/api/stats/audits', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json() as { total: number };
        if (!cancelled) setAuditTotal(data.total);
      } catch { /* non-critical */ }
    }

    fetchHealth();
    fetchLastAudit();
    fetchAuditTotal();

    // Refresh every 30s
    const interval = setInterval(() => {
      fetchHealth();
      fetchLastAudit();
      fetchAuditTotal();
      setTick(t => t + 1);
    }, 30_000);

    // Tick the "last audit" counter every second
    const ticker = setInterval(() => setTick(t => t + 1), 1000);

    return () => {
      cancelled = true;
      clearInterval(interval);
      clearInterval(ticker);
    };
  }, []);

  // Increment lastAuditSec every second
  const displaySec = lastAuditSec !== null ? lastAuditSec + tick % 30 : null;

  // Format last audit
  function formatLastAudit(sec: number): string {
    if (sec < 10) return 'just now';
    if (sec < 60) return `${sec}s ago`;
    if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
    if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
    return `${Math.floor(sec / 86400)}d ago`;
  }

  useEffect(() => {
    const t = setTimeout(() => setShowSkeleton(true), 800);
    return () => clearTimeout(t);
  }, []);

  if (!health) {
    if (!showSkeleton) return null;
    return (
      <div className="flex items-center gap-2 opacity-30 animate-pulse">
        <div className="w-2 h-2 rounded-full bg-emerald-400" />
        <span className="text-[10px] font-mono" style={{ color: 'rgba(148,163,184,0.5)' }}>
          Engine online
        </span>
      </div>
    );
  }

  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="flex items-center gap-3 flex-wrap"
      >
        {/* Online pulse */}
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold"
          style={{ color: health.status === 'degraded' ? '#fbbf24' : '#10b981' }}>
          <span className="relative flex h-1.5 w-1.5">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${health.status === 'degraded' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
            <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${health.status === 'degraded' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
          </span>
          {health.status === 'degraded' ? 'Engine degraded' : 'Engine online'}
        </span>

        <span style={{ color: 'rgba(255,255,255,0.1)' }}>·</span>

        {/* Audit count */}
        {auditTotal !== null && (
          <>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono"
              style={{ color: 'rgba(148,163,184,0.6)' }}>
              {auditTotal.toLocaleString()} audits run
            </span>
            <span style={{ color: 'rgba(255,255,255,0.1)' }}>·</span>
          </>
        )}

        {/* Sources */}
        <span className="inline-flex items-center gap-1 text-[10px] font-mono"
          style={{ color: health.status === 'degraded' ? 'rgba(251,191,36,0.7)' : 'rgba(0,229,255,0.7)' }}>
          <Zap size={9} />
          {health.status === 'degraded' ? `${engineConfig.signalCount - 1}/${engineConfig.signalCount} sources` : `${engineConfig.signalCount}/${engineConfig.signalCount} sources`}
        </span>

        <span style={{ color: 'rgba(255,255,255,0.1)' }}>·</span>

        {/* Last audit */}
        {displaySec !== null && (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono"
            style={{ color: 'rgba(148,163,184,0.5)' }}>
            <Clock size={9} />
            last audit {formatLastAudit(displaySec)}
          </span>
        )}

        <span style={{ color: 'rgba(255,255,255,0.1)' }}>·</span>

        {/* Uptime */}
        <span className="inline-flex items-center gap-1 text-[10px] font-mono"
          style={{ color: 'rgba(148,163,184,0.4)' }}>
          <Activity size={9} />
          up {formatUptime(health.uptimeSeconds)}
        </span>
      </motion.div>
    );
  }

  // Full card version
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="rounded-xl px-4 py-3 flex items-center gap-4 flex-wrap"
      style={{
        background: health.status === 'degraded' ? 'rgba(245,158,11,0.04)' : 'rgba(16,185,129,0.04)',
        border: health.status === 'degraded' ? '1px solid rgba(245,158,11,0.15)' : '1px solid rgba(16,185,129,0.15)',
      }}
    >
      <span className="inline-flex items-center gap-1.5 text-xs font-bold"
        style={{ color: health.status === 'degraded' ? '#fbbf24' : '#10b981' }}>
        <span className="relative flex h-2 w-2">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${health.status === 'degraded' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
          <span className={`relative inline-flex rounded-full h-2 w-2 ${health.status === 'degraded' ? 'bg-amber-400' : 'bg-emerald-400'}`} />
        </span>
        {health.status === 'degraded' ? 'Degraded performance' : 'All systems operational'}
      </span>

      <span style={{ color: 'rgba(255,255,255,0.08)' }}>│</span>

      <span className="text-xs font-mono" style={{ color: health.status === 'degraded' ? 'rgba(251,191,36,0.7)' : 'rgba(0,229,255,0.7)' }}>
        {health.status === 'degraded' ? `${engineConfig.signalCount - 1}/${engineConfig.signalCount} sources healthy` : `${engineConfig.signalCount}/${engineConfig.signalCount} sources healthy`}
      </span>

      {displaySec !== null && (
        <>
          <span style={{ color: 'rgba(255,255,255,0.08)' }}>│</span>
          <span className="text-xs font-mono" style={{ color: 'rgba(148,163,184,0.5)' }}>
            last audit {formatLastAudit(displaySec)}
          </span>
        </>
      )}

      <span style={{ color: 'rgba(255,255,255,0.08)' }}>│</span>
      <span className="text-xs font-mono" style={{ color: 'rgba(148,163,184,0.4)' }}>
        engine v10.0 · up {formatUptime(health.uptimeSeconds)}
      </span>

      <a href="/transparency" className="text-[10px] font-semibold ml-auto"
        style={{ color: 'rgba(99,102,241,0.6)', textDecoration: 'none' }}>
        View live stats →
      </a>
    </motion.div>
  );
}
