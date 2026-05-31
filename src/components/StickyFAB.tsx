/**
 * StickyFAB — Floating "Analyze My Site Free" action button
 * 2026 premium cyber-futuristic design:
 *  - Appears after hero input scrolls out of view
 *  - Triple neon pulse rings (cyan / indigo / magenta) — wider, more dramatic
 *  - Cyan-indigo-magenta gradient with shimmer sweep
 *  - Ambient glow blob expands on hover
 *  - Live green dot + "Analyze My Site Free" label
 *  - Hover: expands slightly, deeper glow, scale up
 */
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, ArrowRight } from 'lucide-react';

interface StickyFABProps {
  onAnalyzeClick: () => void;
}

export default function StickyFAB({ onAnalyzeClick }: StickyFABProps) {
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    function onScroll() {
      const heroInput = document.getElementById('hero-input');
      const heroBottom = heroInput
        ? heroInput.getBoundingClientRect().bottom + window.scrollY
        : 600;
      setVisible(window.scrollY > heroBottom + 80);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 72, scale: 0.6 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 44, scale: 0.75 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-7 right-7 z-50"
        >
          {/* ── Triple pulse rings — cyan / indigo / magenta ── */}
          <div className="absolute pointer-events-none"
            style={{
              inset: -6,
              border: '2px solid rgba(0,229,255,0.65)',
              borderRadius: 9999,
              animation: 'pulse-ring 2.2s cubic-bezier(0.2, 0.8, 0.4, 1) infinite',
            }} />
          <div className="absolute pointer-events-none"
            style={{
              inset: -6,
              border: '1.5px solid rgba(99,102,241,0.55)',
              borderRadius: 9999,
              animation: 'pulse-ring 2.2s cubic-bezier(0.2, 0.8, 0.4, 1) 0.75s infinite',
            }} />
          <div className="absolute pointer-events-none"
            style={{
              inset: -6,
              border: '1px solid rgba(255,0,240,0.45)',
              borderRadius: 9999,
              animation: 'pulse-ring 2.2s cubic-bezier(0.2, 0.8, 0.4, 1) 1.5s infinite',
            }} />

          {/* ── Ambient glow blob — expands dramatically on hover ── */}
          <div className="absolute pointer-events-none"
            style={{
              inset: -52,
              borderRadius: 9999,
              background: hovered
                ? 'radial-gradient(circle, rgba(0,229,255,0.18) 0%, rgba(99,102,241,0.16) 28%, rgba(255,0,240,0.07) 52%, transparent 70%)'
                : 'radial-gradient(circle, rgba(0,229,255,0.09) 0%, rgba(99,102,241,0.08) 38%, transparent 66%)',
              filter: 'blur(30px)',
              transition: 'background 0.4s ease',
            }} />

          <motion.button
            whileHover={{
              scale: 1.14,
              y: -5,
              boxShadow: '0 1px 0 rgba(255,255,255,0.18) inset, 0 8px 40px rgba(255,0,255,0.25), 0 0 0 1.5px rgba(0,229,255,0.35), 0 0 50px rgba(192,132,252,0.22), 0 0 20px rgba(0,229,255,0.15)',
            }}
            whileTap={{ scale: 0.91 }}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onClick={onAnalyzeClick}
            aria-label="Analyze my site free"
            className="btn-shimmer-sweep relative flex items-center gap-3 px-7 py-4 rounded-full text-sm font-black text-white overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, #00b4d8 0%, #6366F1 35%, #c084fc 65%, #ff00ff 100%)',
              boxShadow: hovered
                ? '0 1px 0 rgba(255,255,255,0.2) inset, 0 8px 36px rgba(255,0,255,0.25), 0 0 0 1px rgba(0,229,255,0.3), 0 0 44px rgba(192,132,252,0.2)'
                : '0 1px 0 rgba(255,255,255,0.14) inset, 0 4px 24px rgba(192,132,252,0.22), 0 0 0 1px rgba(0,229,255,0.15), 0 0 20px rgba(255,0,255,0.12)',
              transition: 'box-shadow 0.32s ease',
              letterSpacing: '-0.025em',
            }}
          >
            {/* Shimmer sweep overlay */}
            <span className="absolute inset-0 pointer-events-none btn-shimmer-sweep" />

            {/* Zap icon in glowing circle */}
            <span className="relative z-10 flex items-center justify-center w-7 h-7 rounded-full flex-shrink-0"
              style={{
                background: 'rgba(255,255,255,0.24)',
                boxShadow: '0 0 22px rgba(255,255,255,0.35)',
              }}>
              <Zap size={14} fill="white" />
            </span>

            <span className="relative z-10 whitespace-nowrap font-black">
              Analyze My Site Free
            </span>

            <ArrowRight size={15} className="relative z-10 opacity-90" />

            {/* Live green dot */}
            <span className="relative z-10 flex items-center ml-0.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                  style={{ background: '#4ade80' }} />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5"
                  style={{ background: '#4ade80', boxShadow: '0 0 14px #4ade80' }} />
              </span>
            </span>
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
