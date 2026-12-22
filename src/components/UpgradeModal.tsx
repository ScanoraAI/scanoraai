import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, CheckCircle2, ArrowRight, FileText, Wrench, Shield, Lock, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/contexts/use-cart';
import { CART_PRODUCTS } from '@/lib/evidence-labels';

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  auditScore?: number;
  reportId?: string;
  onRebuild?: () => void;
}

const fixPlanFeatures = [
  'Unlock every issue identified, with code fixes',
  'White-label client-ready PDF report export',
  'Raw JSON & PageSpeed diagnostic data',
  'Instant unlock — no password required',
];

const optimizationFeatures = [
  'Top 10 issues fixed directly by our team',
  'Speed & Core Web Vitals optimization',
  'SEO on-page fixes & mobile responsiveness',
  'Delivered in 5 business days with guarantee',
];

function scoreLabel(score: number) {
  if (score >= 80) return { text: 'Good', color: '#10b981' };
  if (score >= 55) return { text: 'Needs work', color: '#f59e0b' };
  return { text: 'Critical issues', color: '#ef4444' };
}

export default function UpgradeModal({ open, onClose, auditScore, reportId }: UpgradeModalProps) {
  const navigate = useNavigate();
  const { clearCart, addItem, addToCart } = useCart();
  const label = auditScore !== undefined ? scoreLabel(auditScore) : null;

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  const handleUnlockPdf = () => {
    clearCart();
    const product = CART_PRODUCTS['pro-fix-pdf'];
    (addItem || addToCart)({
      id: product.id,
      name: product.name,
      price: product.price,
      currency: product.currency,
      priceId: product.priceId,
    });
    onClose();
    navigate(`/cart?express=1${reportId ? `&report=${encodeURIComponent(reportId)}` : ''}`);
  };

  const handleHireUs = () => {
    clearCart();
    const product = CART_PRODUCTS['starter-rebuild'];
    (addItem || addToCart)({
      id: product.id,
      name: product.name,
      price: product.price,
      currency: product.currency,
      priceId: product.priceId,
    });
    onClose();
    navigate(`/cart?express=1${reportId ? `&report=${encodeURIComponent(reportId)}` : ''}`);
  };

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
            style={{ background: 'rgba(0,0,0,0.82)', backdropFilter: 'blur(8px)' }}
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
              style={{ background: '#080B11', borderColor: 'rgba(0,229,255,0.35)' }}
            >
              {/* Ambient glow */}
              <div
                className="absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-32 rounded-full pointer-events-none"
                style={{ background: 'radial-gradient(ellipse, rgba(0,229,255,0.2), transparent)', filter: 'blur(30px)' }}
              />

              {/* Close */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors z-10"
                aria-label="Close"
              >
                <X size={16} />
              </button>

              <div className="relative z-10 p-7">
                {/* Header */}
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center"
                      style={{ background: 'linear-gradient(135deg, #00F2FE, #6366F1, #A855F7)' }}
                    >
                      <Lock size={14} className="text-white" />
                    </div>
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#00e5ff' }}>
                      Unlock Report &amp; Fixes
                    </span>
                  </div>
                  <h2 className="text-xl font-bold text-white mb-1.5">
                    Unlock All Fixes + White-Label PDF Export
                  </h2>
                  {label && auditScore !== undefined ? (
                    <p className="text-xs text-gray-400">
                      Your site scored{' '}
                      <span className="font-semibold" style={{ color: label.color }}>{auditScore}/100 — {label.text}</span>.
                      {' '}Unlock the full action plan with copy-paste code snippets, or hire us to fix it for you.
                    </p>
                  ) : (
                    <p className="text-xs text-gray-400">
                      Unlock every issue identified and PDF export for $9, or let our engineering team optimize your site.
                    </p>
                  )}
                </div>

                {/* Tier comparison cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                  {/* $9 — Full Fix Plan + PDF */}
                  <div
                    className="rounded-xl border p-4 relative"
                    style={{
                      borderColor: 'rgba(0,229,255,0.45)',
                      background: 'linear-gradient(135deg, rgba(0,229,255,0.1), rgba(99,102,241,0.06))',
                    }}
                  >
                    <div
                      className="absolute -top-2 right-3 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider text-white"
                      style={{ background: 'linear-gradient(135deg, #00F2FE, #A855F7)' }}
                    >
                      POPULAR
                    </div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#00e5ff' }}>
                        Self-Serve
                      </span>
                      <span className="text-lg font-black text-white">$9</span>
                    </div>
                    <p className="text-[11px] mb-2 leading-snug" style={{ color: '#94a3b8' }}>
                      Full Fix Plan + White-Label PDF Export (₹699).
                    </p>
                    <div className="space-y-1">
                      {fixPlanFeatures.map(f => (
                        <div key={f} className="flex items-start gap-1.5">
                          <CheckCircle2 size={11} style={{ color: '#00e5ff', flexShrink: 0, marginTop: 2 }} />
                          <span className="text-[11px] leading-snug text-gray-300">{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* $499 — Site Optimization */}
                  <div
                    className="rounded-xl border p-4"
                    style={{
                      borderColor: 'rgba(16,185,129,0.3)',
                      background: 'linear-gradient(135deg, rgba(16,185,129,0.08), rgba(5,150,105,0.03))',
                    }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#6ee7b7' }}>
                        Done For You
                      </span>
                      <span className="text-lg font-black text-white">$499</span>
                    </div>
                    <p className="text-[11px] mb-2 leading-snug" style={{ color: '#94a3b8' }}>
                      We fix top 10 issues on your existing site.
                    </p>
                    <div className="space-y-1">
                      {optimizationFeatures.map(f => (
                        <div key={f} className="flex items-start gap-1.5">
                          <CheckCircle2 size={11} style={{ color: '#10b981', flexShrink: 0, marginTop: 2 }} />
                          <span className="text-[11px] leading-snug text-gray-300">{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Primary CTA: Unlock $9 */}
                <button
                  onClick={handleUnlockPdf}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-black text-white mb-2.5 transition-all"
                  style={{
                    background: 'linear-gradient(135deg, #00F2FE 0%, #6366F1 50%, #A855F7 100%)',
                    boxShadow: '0 0 25px rgba(0,242,254,0.35)',
                  }}
                >
                  <FileText size={14} /> Unlock All Fixes + PDF ($9) →
                </button>

                {/* Secondary CTA: Hire Us $499 */}
                <button
                  onClick={handleHireUs}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-all text-gray-300 hover:text-white"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)' }}
                >
                  <Wrench size={13} style={{ color: '#6ee7b7' }} /> Or Hire Us to Fix Everything ($499) →
                </button>

                {/* Trust signal */}
                <div className="flex items-center justify-center gap-2 mt-4 text-[11px] text-gray-500">
                  <Shield size={12} style={{ color: '#10b981' }} />
                  <span>Instant Razorpay checkout · No password required</span>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
