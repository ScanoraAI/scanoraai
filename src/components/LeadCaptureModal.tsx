import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ArrowRight, Mail, AlertTriangle, ShieldCheck } from 'lucide-react';
import { z } from 'zod';

interface LeadCaptureModalProps {
  open: boolean;
  onClose: () => void;
  url: string;
  source?: string;
  onSuccess?: () => void;
}

const formSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  url: z.string(),
  // Honeypot field - must be empty
  website: z.string().max(0, 'Spam detected'),
});

export default function LeadCaptureModal({ open, onClose, url, source = 'audit-report', onSuccess }: LeadCaptureModalProps) {
  const [email, setEmail] = useState('');
  const [optInTips, setOptInTips] = useState(true);
  const [honeypot, setHoneypot] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const result = formSchema.safeParse({ email, url, website: honeypot });
    if (!result.success) {
      if (honeypot) {
        // Silently drop bots
        setSubmitted(true);
        if (onSuccess) setTimeout(onSuccess, 1000);
        return;
      }
      setError(result.error.errors[0].message);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), url, optInTips, source }),
      });
      
      if (!res.ok) throw new Error('Network response was not ok');

      setSubmitted(true);
      if (onSuccess) {
        setTimeout(onSuccess, 1500);
      }
    } catch (err) {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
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
              className="relative w-full max-w-md rounded-2xl border pointer-events-auto overflow-hidden shadow-2xl"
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
                {!submitted ? (
                  <>
                    <div className="mb-6 text-center">
                      <div className="mx-auto w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
                        style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.1), rgba(167,99,241,0.1))', border: '1px solid rgba(99,102,241,0.2)' }}>
                        <Mail size={24} className="text-indigo-400" />
                      </div>
                      <h2 className="text-xl font-bold text-white mb-2">
                        Get the Fix Guide
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        Enter your email to see exactly how to fix the issues on <strong className="text-slate-200">{url.replace(/^https?:\/\//, '')}</strong> or to have our experts do it for you.
                      </p>
                    </div>

                    {error && (
                      <div className="flex items-center gap-2 p-3 rounded-lg mb-4 text-sm"
                        style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#fca5a5' }}>
                        <AlertTriangle size={14} className="flex-shrink-0" />
                        <span>{error}</span>
                      </div>
                    )}

                    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
                      {/* Honeypot field (hidden from users) */}
                      <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
                        <label htmlFor="website-url">Leave this field empty</label>
                        <input
                          id="website-url"
                          name="website-url"
                          type="text"
                          tabIndex={-1}
                          value={honeypot}
                          onChange={(e) => setHoneypot(e.target.value)}
                        />
                      </div>

                      <div>
                        <label htmlFor="email" className="block text-xs font-semibold text-slate-300 mb-1.5 ml-1">
                          Work Email
                        </label>
                        <input
                          id="email"
                          type="email"
                          placeholder="you@company.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          disabled={loading}
                          required
                          className="w-full h-11 px-4 rounded-xl text-sm outline-none transition-all disabled:opacity-50"
                          style={{
                            background: 'rgba(255,255,255,0.03)',
                            border: '1px solid rgba(255,255,255,0.1)',
                            color: '#f1f5f9',
                          }}
                        />
                      </div>

                      <label className="flex items-start gap-2 mt-2 cursor-pointer">
                        <div className="pt-0.5">
                          <input 
                            type="checkbox" 
                            checked={optInTips}
                            onChange={(e) => setOptInTips(e.target.checked)}
                            className="w-4 h-4 rounded border-slate-700 bg-slate-900/50 text-indigo-500 focus:ring-indigo-500/50"
                          />
                        </div>
                        <span className="text-xs text-slate-400 leading-tight">
                          Send me weekly optimization tips and exclusive offers (you can unsubscribe at any time).
                        </span>
                      </label>

                      <button
                        type="submit"
                        disabled={loading || !email}
                        className="w-full flex items-center justify-center gap-2 h-11 mt-2 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                        style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', boxShadow: '0 0 20px rgba(99,102,241,0.25)' }}
                      >
                        {loading ? 'Processing...' : (
                          <>Continue to Solutions <ArrowRight size={14} /></>
                        )}
                      </button>
                    </form>
                    
                    <p className="text-[10px] text-center text-slate-500 mt-4 px-4 leading-relaxed">
                      By continuing, you agree to our Terms of Service and Privacy Policy. We will never share your data.
                    </p>
                  </>
                ) : (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-center py-6"
                  >
                    <div className="mx-auto w-14 h-14 rounded-full flex items-center justify-center mb-5"
                      style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                      <ShieldCheck size={28} style={{ color: '#10b981' }} />
                    </div>
                    <h2 className="text-xl font-bold text-white mb-2">Access Granted</h2>
                    <p className="text-sm text-slate-400 mb-6">Redirecting to your solutions...</p>
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
