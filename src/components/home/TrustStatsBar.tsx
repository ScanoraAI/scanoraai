import React from 'react';
import { motion } from 'motion/react';
import { HelpCircle, Zap, RefreshCw, TrendingUp } from 'lucide-react';
import { engineConfig } from '@/lib/engine-config';
import { SpotlightCard } from '@/components/ui/motion-primitives';

export function TrustStatsBar() {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.75, ease: 'easeOut' as const }}
      className="grid grid-cols-1 md:grid-cols-[0.6fr_1fr] gap-4 md:gap-6 items-stretch w-full"
    >
      {/* ── LEFT: Why 23? Trust Card ── */}
      <SpotlightCard
        spotlightColor="rgba(99,102,241,0.22)"
        className="p-4 rounded-lg border flex flex-col justify-between"
        style={{
          background: 'rgba(129,197,248,0.04)',
          borderColor: 'rgba(99,102,241,0.25)',
        }}
      >
        <div>
          <div className="flex items-center gap-2 mb-3">
            <HelpCircle size={14} style={{ color: '#6366F1' }} />
            <p className="text-[11px] font-bold uppercase tracking-[0.12em]" style={{ color: '#6366F1' }}>
              Why {engineConfig.verifiedDataSources} Sources?
            </p>
          </div>
          <p className="text-[12px] leading-[1.5] mb-3" style={{ color: 'rgba(148,163,184,0.7)' }}>
            Multi-dimensional audits catch issues single-tool scanning misses. Cross-verified data = higher accuracy.
          </p>
        </div>
        
        <a
          href="/methodology"
          className="text-[11px] font-semibold inline-flex items-center gap-1 transition-opacity hover:opacity-80"
          style={{ color: '#6366F1' }}
        >
          Learn more →
        </a>
      </SpotlightCard>

      {/* ── RIGHT: Speed + Scope Stats ── */}
      <div className="flex flex-col gap-2.5 w-full min-w-0">
        {/* Top row: 23 Sources + 30s + 28 Checks */}
        <div className="grid grid-cols-3 gap-2.5 w-full">
          <SpotlightCard
            spotlightColor="rgba(163,230,53,0.18)"
            className="p-3.5 rounded-lg border flex flex-col items-center justify-center"
            style={{
              background: 'rgba(163,230,53,0.05)',
              borderColor: 'rgba(163,230,53,0.25)',
            }}
          >
            <p className="text-[16px] font-bold" style={{ color: '#a3e635' }}>
              {engineConfig.verifiedDataSources}
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ color: 'rgba(163,230,53,0.7)' }}>
              Sources
            </p>
          </SpotlightCard>
          <SpotlightCard
            spotlightColor="rgba(249,115,22,0.18)"
            className="p-3.5 rounded-lg border flex flex-col items-center justify-center"
            style={{
              background: 'rgba(249,115,22,0.05)',
              borderColor: 'rgba(249,115,22,0.25)',
            }}
          >
            <p className="text-[16px] font-bold" style={{ color: '#f97316' }}>
              30s
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ color: 'rgba(249,115,22,0.7)' }}>
              Typical Scan
            </p>
          </SpotlightCard>
          <SpotlightCard
            spotlightColor="rgba(99,102,241,0.22)"
            className="p-3.5 rounded-lg border flex flex-col items-center justify-center"
            style={{
              background: 'rgba(99,102,241,0.05)',
              borderColor: 'rgba(99,102,241,0.25)',
            }}
          >
            <p className="text-[16px] font-bold" style={{ color: '#6366f1' }}>
              {engineConfig.signalCount}
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em]" style={{ color: 'rgba(99,102,241,0.7)' }}>
              Signals
            </p>
          </SpotlightCard>
        </div>

        {/* Bottom row: Dual differentiators + Real CrUX */}
        <div className="grid grid-cols-3 gap-2.5 w-full">
          <SpotlightCard
            spotlightColor="rgba(52,168,83,0.18)"
            className="p-3 rounded-lg border flex items-center gap-2"
            style={{
              background: 'rgba(52,168,83,0.05)',
              borderColor: 'rgba(52,168,83,0.25)',
            }}
          >
            <RefreshCw size={12} style={{ color: '#34A853', flexShrink: 0 }} />
            <div>
              <p className="text-[10px] font-bold" style={{ color: '#34A853' }}>
                5-Run Median
              </p>
              <p className="text-[9px]" style={{ color: 'rgba(52,168,83,0.6)' }}>
                Stable scoring
              </p>
            </div>
          </SpotlightCard>
          <SpotlightCard
            spotlightColor="rgba(236,72,153,0.18)"
            className="p-3 rounded-lg border flex items-center gap-2"
            style={{
              background: 'rgba(236,72,153,0.05)',
              borderColor: 'rgba(236,72,153,0.25)',
            }}
          >
            <TrendingUp size={12} style={{ color: '#ec4899', flexShrink: 0 }} />
            <div>
              <p className="text-[10px] font-bold" style={{ color: '#ec4899' }}>
                AI-Ranked Fixes
              </p>
              <p className="text-[9px]" style={{ color: 'rgba(236,72,153,0.6)' }}>
                By impact
              </p>
            </div>
          </SpotlightCard>
          <SpotlightCard
            spotlightColor="rgba(251,191,36,0.18)"
            className="p-3 rounded-lg border flex items-center gap-2"
            style={{
              background: 'rgba(251,191,36,0.05)',
              borderColor: 'rgba(251,191,36,0.25)',
            }}
          >
            <Zap size={12} style={{ color: '#fbbf24', flexShrink: 0 }} />
            <div>
              <p className="text-[10px] font-bold" style={{ color: '#fbbf24' }}>
                Real CrUX
              </p>
              <p className="text-[9px]" style={{ color: 'rgba(251,191,36,0.6)' }}>
                Field data
              </p>
            </div>
          </SpotlightCard>
        </div>
      </div>
    </motion.div>
  );
}
