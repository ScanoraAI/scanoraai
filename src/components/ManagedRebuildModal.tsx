import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Zap, CheckCircle2, ArrowRight, Loader2, Sparkles, Mail, Building2 } from 'lucide-react';
import { siteClaims } from '@/lib/site-claims';

interface Props {
  open: boolean;
  onClose: () => void;
  plan: { name: string; price: string; features: string[] } | null;
}

type Step = 'overview' | 'form' | 'success';

export default function ManagedRebuildModal({ open, onClose, plan }: Props) {
  const [step, setStep] = useState<Step>('overview');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [form, setForm] = useState({ name: '', email: '', website: '', company: '', message: '' });

  function handleClose() {
    onClose();
    setTimeout(() => { setStep('overview'); setForm({ name: '', email: '', website: '', company: '', message: '' }); setSubmitError(''); }, 300);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await fetch('/api/rebuild-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          plan: plan ? `${plan.name} · ${plan.price}` : undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(data.error ?? 'Something went wrong. Please try again.');
      }
      setStep('success');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to submit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!plan) return null;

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
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50"
            style={{ background: 'rgba(4,5,12,0.82)', backdropFilter: 'blur(6px)' }}
            onClick={handleClose}
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.95, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div
              className="relative w-full max-w-lg rounded-2xl border pointer-events-auto overflow-hidden"
              style={{
                background: 'linear-gradient(145deg, #0f1120 0%, #0d0f1a 100%)',
                borderColor: 'rgba(99,102,241,0.3)',
                boxShadow: '0 0 80px rgba(99,102,241,0.18), 0 32px 80px rgba(0,0,0,0.6)',
              }}
              onClick={e => e.stopPropagation()}
            >
              {/* Top gradient bar */}
              <div className="h-0.5 w-full" style={{ background: 'linear-gradient(90deg, #6366F1, #a763f1, #6366F1)' }} />

              {/* Close */}
              <button
                onClick={handleClose}
                className="absolute top-4 right-4 p-1.5 rounded-lg z-10 transition-colors"
                style={{ color: '#94a3b8', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
                onMouseEnter={e => { e.currentTarget.style.color = '#e2e8f0'; }}
                onMouseLeave={e => { e.currentTarget.style.color = '#94a3b8'; }}
                aria-label="Close"
              >
                <X size={15} />
              </button>

              <div className="p-7">
                <AnimatePresence mode="wait">

                  {/* ── Step 1: Overview ── */}
                  {step === 'overview' && (
                    <motion.div
                      key="overview"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.22 }}
                    >
                      {/* Header */}
                      <div className="flex items-start gap-4 mb-6">
                        <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                          style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', boxShadow: '0 0 20px rgba(99,102,241,0.35)' }}>
                          <Sparkles size={18} color="white" />
                        </div>
                        <div>
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold mb-1.5"
                            style={{ background: 'rgba(99,102,241,0.12)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.22)' }}>
                            MANAGED SERVICE · {plan.name.toUpperCase()}
                          </div>
                          <h2 className="text-xl font-bold text-white leading-tight">Start Your Managed Rebuild</h2>
                          <p className="text-sm mt-1" style={{ color: 'rgba(148,163,184,0.75)' }}>
                            We handle everything — audit, rebuild, optimize, and launch.
                          </p>
                        </div>
                      </div>

                      {/* Plan summary */}
                      <div className="rounded-xl border p-4 mb-5"
                        style={{ borderColor: 'rgba(99,102,241,0.18)', background: 'rgba(99,102,241,0.05)' }}>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-sm font-bold text-white">{plan.name} Plan</span>
                          <span className="text-lg font-bold" style={{ color: '#818cf8' }}>{plan.price}</span>
                        </div>
                        <ul className="flex flex-col gap-1.5">
                          {plan.features.slice(0, 5).map(f => (
                            <li key={f} className="flex items-center gap-2 text-xs" style={{ color: 'rgba(203,213,225,0.75)' }}>
                              <CheckCircle2 size={11} style={{ color: '#10b981', flexShrink: 0 }} />
                              {f}
                            </li>
                          ))}
                          {plan.features.length > 5 && (
                            <li className="text-xs" style={{ color: '#94a3b8' }}>
                              +{plan.features.length - 5} more included
                            </li>
                          )}
                        </ul>
                      </div>

                      {/* What happens next */}
                      <div className="mb-5">
                        <p className="text-xs font-semibold mb-2.5 uppercase tracking-wider" style={{ color: '#94a3b8' }}>What happens next</p>
                        <div className="flex flex-col gap-2">
                          {[
                            { n: '1', text: 'We review your site and audit findings' },
                            { n: '2', text: 'Your site is rebuilt with AI-optimized code' },
                            { n: '3', text: 'We optimize SEO, performance, and UX' },
                            { n: '4', text: 'You review, approve, and we launch' },
                          ].map(s => (
                            <div key={s.n} className="flex items-center gap-3">
                              <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold"
                                style={{ background: 'rgba(99,102,241,0.18)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.28)' }}>
                                {s.n}
                              </div>
                              <span className="text-xs" style={{ color: 'rgba(148,163,184,0.7)' }}>{s.text}</span>
                            </div>
                          ))}
                        </div>
                        {/* Delivery timeline */}
                        <div className="mt-3 flex items-center gap-2 px-3 py-2 rounded-lg"
                          style={{ background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.15)' }}>
                          <span className="text-xs font-semibold flex-shrink-0" style={{ color: '#10b981' }}>⏱</span>
                          <p className="text-xs" style={{ color: 'rgba(148,163,184,0.75)' }}>
                            Typical rebuild turnaround: <strong style={{ color: '#10b981' }}>{siteClaims.speed.deliveryWindowOptimization}</strong> · Delivered by our expert team.
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => setStep('form')}
                        className="btn-shimmer w-full py-3.5 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2"
                        style={{
                          background: 'linear-gradient(135deg, #6366F1, #a763f1)',
                          boxShadow: '0 0 22px rgba(99,102,241,0.35)',
                        }}
                      >
                        <Zap size={13} fill="white" />
                        Continue — Tell Us About Your Site
                        <ArrowRight size={13} />
                      </button>
                    </motion.div>
                  )}

                  {/* ── Step 2: Form ── */}
                  {step === 'form' && (
                    <motion.div
                      key="form"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.22 }}
                    >
                      <div className="mb-5">
                        <h2 className="text-xl font-bold text-white mb-1">Request Your Managed Rebuild</h2>
                        <p className="text-sm" style={{ color: '#94a3b8' }}>
                          Fill in your details and we&apos;ll aim to reach out within one business day to get started.
                        </p>
                      </div>

                      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold mb-1.5" style={{ color: 'rgba(148,163,184,0.7)' }}>
                              Your Name *
                            </label>
                            <input
                              required
                              value={form.name}
                              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                              placeholder="Jane Smith"
                              className="w-full px-3 py-2.5 rounded-lg text-sm text-white placeholder:text-slate-600 outline-none transition-all"
                              style={{
                                background: 'rgba(255,255,255,0.04)',
                                border: '1px solid rgba(99,102,241,0.2)',
                              }}
                              onFocus={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.5)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.08)'; }}
                              onBlur={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.2)'; e.currentTarget.style.boxShadow = 'none'; }}
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold mb-1.5" style={{ color: 'rgba(148,163,184,0.7)' }}>
                              Company
                            </label>
                            <input
                              value={form.company}
                              onChange={e => setForm(f => ({ ...f, company: e.target.value }))}
                              placeholder="Acme Inc."
                              className="w-full px-3 py-2.5 rounded-lg text-sm text-white placeholder:text-slate-600 outline-none transition-all"
                              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(99,102,241,0.2)' }}
                              onFocus={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.5)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.08)'; }}
                              onBlur={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.2)'; e.currentTarget.style.boxShadow = 'none'; }}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold mb-1.5" style={{ color: 'rgba(148,163,184,0.7)' }}>
                            <Mail size={10} className="inline mr-1" />Email Address *
                          </label>
                          <input
                            required
                            type="email"
                            value={form.email}
                            onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                            placeholder="jane@company.com"
                            className="w-full px-3 py-2.5 rounded-lg text-sm text-white placeholder:text-slate-600 outline-none transition-all"
                            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(99,102,241,0.2)' }}
                            onFocus={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.5)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.08)'; }}
                            onBlur={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.2)'; e.currentTarget.style.boxShadow = 'none'; }}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold mb-1.5" style={{ color: 'rgba(148,163,184,0.7)' }}>
                            <Building2 size={10} className="inline mr-1" />Website URL *
                          </label>
                          <input
                            required
                            type="url"
                            value={form.website}
                            onChange={e => setForm(f => ({ ...f, website: e.target.value }))}
                            placeholder="https://yoursite.com"
                            className="w-full px-3 py-2.5 rounded-lg text-sm text-white placeholder:text-slate-600 outline-none transition-all"
                            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(99,102,241,0.2)' }}
                            onFocus={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.5)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.08)'; }}
                            onBlur={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.2)'; e.currentTarget.style.boxShadow = 'none'; }}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold mb-1.5" style={{ color: 'rgba(148,163,184,0.7)' }}>
                            Anything else we should know?
                          </label>
                          <textarea
                            rows={3}
                            value={form.message}
                            onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                            placeholder="Goals, timeline, specific concerns..."
                            className="w-full px-3 py-2.5 rounded-lg text-sm text-white placeholder:text-slate-600 outline-none resize-none transition-all"
                            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(99,102,241,0.2)' }}
                            onFocus={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.5)'; e.currentTarget.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.08)'; }}
                            onBlur={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.2)'; e.currentTarget.style.boxShadow = 'none'; }}
                          />
                        </div>

                        {/* Plan reminder */}
                        <div className="flex items-center justify-between px-3 py-2 rounded-lg"
                          style={{ background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.15)' }}>
                          <span className="text-xs" style={{ color: '#94a3b8' }}>Selected plan</span>
                          <span className="text-xs font-bold" style={{ color: '#818cf8' }}>{plan.name} · {plan.price}</span>
                        </div>

                        <button
                          type="submit"
                          disabled={submitting}
                          className="btn-shimmer w-full py-3.5 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 mt-1"
                          style={{
                            background: 'linear-gradient(135deg, #6366F1, #a763f1)',
                            boxShadow: '0 0 22px rgba(99,102,241,0.35)',
                            opacity: submitting ? 0.8 : 1,
                          }}
                        >
                          {submitting ? (
                            <><Loader2 size={14} className="animate-spin" /> Submitting request…</>
                          ) : (
                            <><Zap size={13} fill="white" /> Request Managed Rebuild</>
                          )}
                        </button>
                        {submitError && (
                          <p className="text-center text-xs font-medium" style={{ color: '#f87171' }}>{submitError}</p>
                        )}
                      </form>
                    </motion.div>
                  )}

                  {/* ── Step 3: Success ── */}
                  {step === 'success' && (
                    <motion.div
                      key="success"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.3 }}
                      className="text-center py-6"
                    >
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.1 }}
                        className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5"
                        style={{ background: 'rgba(16,185,129,0.12)', border: '2px solid rgba(16,185,129,0.3)' }}
                      >
                        <CheckCircle2 size={28} style={{ color: '#10b981' }} />
                      </motion.div>
                      <h2 className="text-2xl font-bold text-white mb-2">Request Received!</h2>
                      <p className="text-sm mb-6" style={{ color: 'rgba(148,163,184,0.75)' }}>
                        Thanks, <strong className="text-white">{form.name || 'there'}</strong>. Your site will be reviewed and we will reach out to <strong className="text-white">{form.email}</strong> within one business day to confirm scope and pricing ($499 optimization or $1,499 full rebuild).
                      </p>
                      <div className="rounded-xl border p-4 mb-6 text-left"
                        style={{ borderColor: 'rgba(16,185,129,0.2)', background: 'rgba(16,185,129,0.04)' }}>
                        <p className="text-xs font-semibold mb-2" style={{ color: '#10b981' }}>What to expect</p>
                        {['Intro call to align on goals, scope, and tier', 'Full audit review', 'Optimization or full rebuild — your choice', 'Post-launch support included'].map(s => (
                          <div key={s} className="flex items-center gap-2 mt-1.5">
                            <CheckCircle2 size={11} style={{ color: '#10b981' }} />
                            <span className="text-xs" style={{ color: '#94a3b8' }}>{s}</span>
                          </div>
                        ))}
                      </div>
                      <button
                        onClick={handleClose}
                        className="w-full py-3 rounded-xl text-sm font-semibold transition-all"
                        style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.22)' }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(99,102,241,0.18)'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'rgba(99,102,241,0.1)'; }}
                      >
                        Close
                      </button>
                    </motion.div>
                  )}

                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
