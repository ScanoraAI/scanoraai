/**
 * "What We Cannot Check" section (Layer 3)
 * Every report must include this — it's the honesty that makes Scanora trustworthy.
 */

import { useState } from 'react';
import { ChevronDown, ChevronUp, EyeOff } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function WhatWeCannotCheck() {
  const [open, setOpen] = useState(false);

  const items = [
    { label: 'Server-side caching configuration', note: 'Requires server access' },
    { label: 'Database query performance', note: 'Requires backend access' },
    { label: 'CDN cache hit rates and traffic volume', note: 'Requires CDN account access (we detect CDN presence, not usage stats)' },
    { label: 'Your actual keyword rankings', note: 'Connect Google Search Console to unlock this' },
    { label: 'Backlink profile quality', note: 'Requires third-party SEO tool' },
    { label: 'Historical ranking trajectory', note: 'Requires Search Console or Analytics' },
    { label: 'Conversion rate by page', note: 'Requires Google Analytics or similar' },
    { label: 'Real user session recordings', note: 'Requires Hotjar, FullStory, or similar' },
    { label: 'A/B test results', note: 'Requires experimentation platform' },
  ];

  return (
    <div className="rounded-xl overflow-hidden" style={{
      background: 'rgba(255,255,255,0.02)',
      border: '1px solid rgba(255,255,255,0.07)',
    }}>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-4 py-3 text-left"
      >
        <div className="flex items-center gap-2">
          <EyeOff size={14} style={{ color: '#64748b' }} />
          <span className="text-xs font-semibold" style={{ color: '#94a3b8' }}>
            Beyond our visibility
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded-full" style={{
            background: 'rgba(100,116,139,0.1)',
            color: '#64748b',
            border: '1px solid rgba(100,116,139,0.2)',
          }}>
            {items.length} factors we cannot check
          </span>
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
            <div className="px-4 pb-4 space-y-3">
              <p className="text-[11px] leading-relaxed" style={{ color: '#64748b' }}>
                These factors affect your rankings but require server or account access we don't have.
                We do not guess at these.
              </p>

              <div className="space-y-1.5">
                {items.map((item, i) => (
                  <div key={i} className="flex items-center justify-between py-1.5" style={{
                    borderBottom: i < items.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                  }}>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px]" style={{ color: '#334155' }}>□</span>
                      <span className="text-[11px]" style={{ color: '#64748b' }}>{item.label}</span>
                    </div>
                    <span className="text-[10px]" style={{ color: '#334155' }}>{item.note}</span>
                  </div>
                ))}
              </div>

              <p className="text-[11px] p-3 rounded-lg leading-relaxed" style={{
                background: 'rgba(99,102,241,0.05)',
                border: '1px solid rgba(99,102,241,0.15)',
                color: '#64748b',
              }}>
                Connecting <strong style={{ color: '#818cf8' }}>Google Search Console</strong> gives us real traffic data
                to prioritize fixes by actual impact — not estimates.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
