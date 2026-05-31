import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, CheckCircle2, ArrowRight, Wrench, Shield, HeartHandshake } from 'lucide-react';
import { Link } from 'react-router-dom';

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  auditScore?: number;
  onRebuild?: () => void;
}

const optimizationFeatures = [
  'Top 10 issues fixed on your existing site',
  'No rebuild — site stays as it is, just better',
  'SEO + performance + mobile fixes',
  'Delivered in 5 business days',
  'One round of revisions',
];

const rebuildFeatures = [
  'Full site rebuild from scratch',
  'Every issue fixed — nothing skipped',
  'Core Web Vitals fully optimised',
  'Accessibility (WCAG 2.1 AA)',
  'Launch assistance + 30-day support',
];

function scoreLabel(score: number) {
  if (score >= 80) return { text: 'Good', color: '#10b981' };
  if (score >= 55) return { text: 'Needs work', color: '#f59e0b' };
  return { text: 'Critical issues', color: '#ef4444' };
}

export default function UpgradeModal({ open, onClose, auditScore, onRebuild: _onRebuild }: UpgradeModalProps) {
  const label = auditScore !== undefined ? scoreLabel(auditScore) : null;

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50"
            style={{ background: 'rgba(0,0,0,0.78)', backdropFilter: 'blur(6px)' }}
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.93, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.93, y: 24 }}
            transition={{ duration: 0.22, ease: 'easeOut' as const }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4 pointer-events-none"
          >
            <div
              className="relative w-full max-w-lg rounded-2xl border pointer-events-auto overflow-hidden"
              style={{ background: '#0d0f1a', borderColor: 'rgba(99,102,241,0.3)' }}
            >
              {/* Ambient glow */}
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-32 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(ellipse, rgba(99,102,241,0.2), transparent)', filter: 'blur(30px)' }} />

              {/* Close */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors z-10"
                aria-label="Close"
              >
                <X size={16} />
              </button>

              <div className="relative z-10 p-7">
                {/* Header */}
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                      style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)' }}>
                      <Wrench size={14} className="text-white" />
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#818cf8' }}>
                      Done For You
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-white mb-1.5">
                    Two Ways We Can Fix It For You
                  </h2>
                  {label && auditScore !== undefined ? (
                    <p className="text-sm text-muted-foreground">
                      Your site scored{' '}
                      <span className="font-semibold" style={{ color: label.color }}>{auditScore}/100 — {label.text}</span>.
                      {' '}Pick the path that fits — optimize what you have, or rebuild from scratch.
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Optimize your existing site, or rebuild it from scratch — you choose. No developer needed.
                    </p>
                  )}
                </div>

                {/* Tier comparison */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                  {/* $499 — Site Optimization */}
                  <div className="rounded-xl border p-4"
                    style={{ borderColor: 'rgba(129,140,248,0.3)', background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(99,102,241,0.02))' }}>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#818cf8' }}>Site Optimization</span>
                      <span className="text-lg font-bold text-white">$499</span>
                    </div>
                    <p className="text-[11px] mb-3 leading-snug" style={{ color: 'rgba(148,163,184,0.85)' }}>
                      We <strong style={{ color: '#e2e8f0' }}>improve your existing site</strong> — top issues fixed, no rebuild.
                    </p>
                    <div className="grid grid-cols-1 gap-1">
                      {optimizationFeatures.map(f => (
                        <div key={f} className="flex items-start gap-1.5">
                          <CheckCircle2 size={11} style={{ color: '#10b981', flexShrink: 0, marginTop: 2 }} />
                          <span className="text-[11px] leading-snug text-foreground">{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* $1,499 — Full Rebuild */}
                  <div className="rounded-xl border p-4 relative"
                    style={{ borderColor: 'rgba(192,132,252,0.4)', background: 'linear-gradient(135deg, rgba(167,99,241,0.12), rgba(192,132,252,0.04))' }}>
                    <div className="absolute -top-2 right-3 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider"
                      style={{ background: 'linear-gradient(135deg, #a763f1, #c084fc)', color: 'white' }}>
                      Best Value
                    </div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#c084fc' }}>Full Rebuild</span>
                      <span className="text-lg font-bold text-white">$1,499</span>
                    </div>
                    <p className="text-[11px] mb-3 leading-snug" style={{ color: 'rgba(148,163,184,0.85)' }}>
                      We <strong style={{ color: '#e2e8f0' }}>rebuild from scratch</strong> — every issue resolved.
                    </p>
                    <div className="grid grid-cols-1 gap-1">
                      {rebuildFeatures.map(f => (
                        <div key={f} className="flex items-start gap-1.5">
                          <CheckCircle2 size={11} style={{ color: '#10b981', flexShrink: 0, marginTop: 2 }} />
                          <span className="text-[11px] leading-snug text-foreground">{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Trust signal */}
                <div className="flex items-center gap-2 mb-4 px-1">
                  <Shield size={12} style={{ color: '#10b981' }} />
                  <span className="text-xs text-muted-foreground">No payment now · See full pricing and get started on the next page</span>
                </div>

                {/* Primary CTA — goes to Pricing page to start the managed rebuild flow */}
                <Link
                  to="/pricing"
                  onClick={onClose}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-bold text-white mb-2 transition-all hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', boxShadow: '0 0 20px rgba(99,102,241,0.3)' }}
                >
                  Compare Both & Get Started <ArrowRight size={14} />
                </Link>

                {/* Secondary: view full pricing */}
                <Link
                  to="/pricing"
                  onClick={onClose}
                  className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold mb-3 transition-all hover:opacity-80"
                  style={{ color: '#818cf8', background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.2)' }}
                >
                  View all plans &amp; pricing
                </Link>

                {/* Ongoing option */}
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-1.5">
                    <HeartHandshake size={12} style={{ color: '#a763f1' }} />
                    <span className="text-xs text-muted-foreground">Need ongoing management?</span>
                  </div>
                  <Link
                    to="/pricing"
                    onClick={onClose}
                    className="text-xs font-semibold transition-colors hover:opacity-80"
                    style={{ color: '#a763f1' }}
                  >
                    Business Growth plan →
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
