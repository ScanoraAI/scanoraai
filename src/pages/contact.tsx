import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Helmet } from 'react-helmet-async';
import {
  Mail, MessageSquare, Zap, CheckCircle2,
  ArrowRight, Building2, HelpCircle, Rocket,
  ChevronDown, HeartHandshake, CalendarDays, Phone,
} from 'lucide-react';

const reasons = [
  { icon: HelpCircle,      label: 'General question',   value: 'general' },
  { icon: Building2,       label: 'Agency / Enterprise', value: 'enterprise' },
  { icon: HeartHandshake,  label: 'Growth Partner',      value: 'growth-partner' },
  { icon: Rocket,          label: 'Partnership',         value: 'partnership' },
  { icon: MessageSquare,   label: 'Bug report',          value: 'bug' },
];

const channels = [
  {
    icon: Mail,
    label: 'Email',
    value: 'admin@scanoraai.com',
    note: 'We respond within 24 hours',
    href: 'mailto:admin@scanoraai.com',
  },
  {
    icon: Phone,
    label: 'Phone / WhatsApp',
    value: '+91 94198 50262',
    note: 'WhatsApp preferred',
    href: 'tel:+919419850262',
  },
];

const faqs = [
  {
    q: 'Is the audit really free?',
    a: 'Yes — the full audit is free with no signup required. You get SEO, performance, UX, and design scores instantly.',
  },
  {
    q: 'How does the managed rebuild work?',
    a: 'After your audit, you can request a Managed Rebuild — our team rebuilds your site using the findings, fixing every issue identified. Alternatively, you can use the step-by-step guidance to fix issues yourself.',
  },
  {
    q: 'Can I audit a site I don\'t own?',
    a: 'The audit only reads publicly accessible HTML — the same data any browser would see. It\'s safe to audit any public site.',
  },
];

function InputField({
  label, type = 'text', value, onChange, placeholder, required = false,
}: {
  label: string; type?: string; value: string;
  onChange: (v: string) => void; placeholder: string; required?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <label className="block text-xs font-semibold mb-1.5"
        style={{ color: focused ? '#818cf8' : 'rgba(148,163,184,0.7)', transition: 'color 0.15s' }}>
        {label}{required && <span style={{ color: '#6366F1' }}> *</span>}
      </label>
      <input
        type={type}
        required={required}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="w-full px-4 py-2.5 rounded-xl text-sm text-foreground outline-none"
        style={{
          background: focused ? 'rgba(99,102,241,0.07)' : 'rgba(255,255,255,0.03)',
          border: `1px solid ${focused ? 'rgba(99,102,241,0.55)' : 'rgba(99,102,241,0.18)'}`,
          boxShadow: focused ? '0 0 0 3px rgba(99,102,241,0.12)' : 'none',
          transition: 'background 0.15s, border-color 0.15s, box-shadow 0.15s',
        }}
      />
    </div>
  );
}

function TextareaField({
  label, value, onChange, placeholder, rows = 4,
}: {
  label: string; value: string;
  onChange: (v: string) => void; placeholder: string; rows?: number;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <label className="block text-xs font-semibold mb-1.5"
        style={{ color: focused ? '#818cf8' : 'rgba(148,163,184,0.7)', transition: 'color 0.15s' }}>
        {label} <span style={{ color: '#6366F1' }}>*</span>
      </label>
      <textarea
        required
        rows={rows}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="w-full px-4 py-2.5 rounded-xl text-sm text-foreground outline-none resize-none"
        style={{
          background: focused ? 'rgba(99,102,241,0.07)' : 'rgba(255,255,255,0.03)',
          border: `1px solid ${focused ? 'rgba(99,102,241,0.55)' : 'rgba(99,102,241,0.18)'}`,
          boxShadow: focused ? '0 0 0 3px rgba(99,102,241,0.12)' : 'none',
          transition: 'background 0.15s, border-color 0.15s, box-shadow 0.15s',
        }}
      />
    </div>
  );
}

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b last:border-b-0" style={{ borderColor: 'rgba(99,102,241,0.1)' }}>
      <button
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-3 py-4 text-left text-sm font-semibold text-white hover:text-indigo-300 transition-colors"
      >
        {q}
        <ChevronDown
          size={14}
          className="flex-shrink-0 transition-transform duration-200"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', color: '#818cf8' }}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="answer"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <p className="text-sm text-muted-foreground leading-relaxed pb-4">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ContactPage() {
  const [reason, setReason] = useState('general');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [form, setForm] = useState({ name: '', email: '', website: '', message: '' });

  // Pre-select reason from ?reason= query param (e.g. from pricing page CTA)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const r = params.get('reason');
    if (r && reasons.some(x => x.value === r)) setReason(r);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return;

    setSubmitting(true);
    setSubmitError('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, reason }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(data.error ?? 'Something went wrong. Please try again.');
      }
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to send. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen" style={{ background: '#0d0f1a' }}>
      <Helmet>
        <title>Contact — ScanoraAI | Get in Touch</title>
        <meta name="description" content="Contact the ScanoraAI team. Questions about your audit, partnership enquiries, or bug reports — we respond within 24 hours." />
        {/* Robots: emitted by RootLayout (host-aware). See index.tsx for rationale. */}
        <link rel="canonical" href="https://scanoraai.com/contact" />

        <meta property="og:title" content="Contact — ScanoraAI | Get in Touch" />
        <meta property="og:description" content="Questions about your audit, partnership enquiries, or bug reports — we respond within 24 hours." />
        <meta property="og:url" content="https://scanoraai.com/contact" />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="https://scanoraai.com/og-image.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Contact ScanoraAI — we respond within 24 hours" />
        <meta property="og:site_name" content="ScanoraAI" />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Contact — ScanoraAI" />
        <meta name="twitter:description" content="Questions, partnerships, or bug reports — we respond within 24 hours." />
        <meta name="twitter:image" content="https://scanoraai.com/og-image.png" />
        <meta name="twitter:image:alt" content="Contact ScanoraAI" />

        {/* BreadcrumbList */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://scanoraai.com/" },
            { "@type": "ListItem", "position": 2, "name": "Contact", "item": "https://scanoraai.com/contact" }
          ]
        })}</script>

        {/* ContactPage schema */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ContactPage",
          "name": "Contact — ScanoraAI",
          "url": "https://scanoraai.com/contact",
          "description": "Get in touch with the ScanoraAI team. Questions, partnerships, or bug reports.",
          "publisher": { "@type": "Organization", "name": "ScanoraAI", "url": "https://scanoraai.com" }
        })}</script>
      </Helmet>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden py-14 text-center">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[500px] h-[280px]"
            style={{ background: 'radial-gradient(ellipse, rgba(99,102,241,0.1) 0%, transparent 70%)', filter: 'blur(50px)' }} />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 max-w-xl mx-auto"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold mb-6"
            style={{ borderColor: 'rgba(99,102,241,0.35)', background: 'rgba(99,102,241,0.1)', color: '#818cf8' }}>
            <Mail size={11} /> Contact
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 leading-tight">
            Get in{' '}
            <span style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              touch
            </span>
          </h1>
          <p className="text-base" style={{ color: 'rgba(148,163,184,0.75)' }}>
            Questions, partnerships, or bug reports — use the form below.
          </p>
        </motion.div>
      </section>

      {/* ── Form + sidebar ── */}
      <section className="px-4 pb-16 max-w-7xl mx-auto grid md:grid-cols-2 gap-8">

        {/* Contact form */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          {submitted ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35 }}
              className="rounded-2xl border p-10 flex flex-col items-center justify-center text-center h-full"
              style={{ borderColor: 'rgba(16,185,129,0.25)', background: 'rgba(16,185,129,0.04)' }}
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.1 }}
                className="w-16 h-16 rounded-full flex items-center justify-center mb-5"
                style={{ background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)' }}
              >
                <CheckCircle2 size={28} style={{ color: '#10b981' }} />
              </motion.div>
              <h2 className="text-xl font-bold text-white mb-2">Message received!</h2>
              <p className="text-sm mb-2" style={{ color: 'rgba(148,163,184,0.7)' }}>
                Thanks for reaching out. We read every message personally.
              </p>
              <p className="text-xs font-semibold mb-6 px-3 py-1.5 rounded-full inline-block"
                style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', color: '#34d399' }}>
                Expected reply: within 24 hours
              </p>
              <button
                onClick={() => { setSubmitted(false); setForm({ name: '', email: '', website: '', message: '' }); }}
                className="text-sm font-semibold px-4 py-2 rounded-lg border transition-colors hover:bg-indigo-500/15"
                style={{ color: '#818cf8', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}
              >
                Send another message
              </button>
            </motion.div>
          ) : (
            <div className="rounded-2xl border p-7 shine"
              style={{ borderColor: 'rgba(99,102,241,0.18)', background: 'rgba(255,255,255,0.02)' }}>
              <h2 className="text-lg font-bold text-white mb-1">Send a message</h2>
              <p className="text-xs mb-5" style={{ color: 'rgba(148,163,184,0.45)' }}>We'll respond within 24 hours.</p>

              {/* Reason selector */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-6">
                {reasons.map(r => (
                  <button
                    key={r.value}
                    type="button"
                    aria-pressed={reason === r.value}
                    onClick={() => setReason(r.value)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium border transition-all"
                    style={{
                      borderColor: reason === r.value ? 'rgba(99,102,241,0.5)' : 'rgba(99,102,241,0.12)',
                      background: reason === r.value ? 'rgba(99,102,241,0.12)' : 'rgba(255,255,255,0.02)',
                      color: reason === r.value ? '#818cf8' : '#64748b',
                      boxShadow: reason === r.value ? '0 0 0 1px rgba(99,102,241,0.2)' : 'none',
                    }}
                  >
                    <r.icon size={12} />
                    {r.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <InputField
                    label="Name"
                    value={form.name}
                    onChange={v => setForm(f => ({ ...f, name: v }))}
                    placeholder="Your name"
                    required
                  />
                  <InputField
                    label="Email"
                    type="email"
                    value={form.email}
                    onChange={v => setForm(f => ({ ...f, email: v }))}
                    placeholder="you@example.com"
                    required
                  />
                </div>
                <InputField
                  label="Website (optional)"
                  type="url"
                  value={form.website}
                  onChange={v => setForm(f => ({ ...f, website: v }))}
                  placeholder="https://yoursite.com"
                />
                <TextareaField
                  label="Message"
                  value={form.message}
                  onChange={v => setForm(f => ({ ...f, message: v }))}
                  placeholder={reason === 'bug' ? 'Describe the issue — what happened, what you expected, and your site URL.' : reason === 'growth-partner' ? 'Tell us about your site, your goals, and what you\'d like help with.' : reason === 'enterprise' ? 'Tell us about your agency, number of sites, and what you need.' : 'How can we help? Include your site URL if relevant.'}
                  rows={4}
                />
                <motion.button
                  type="submit"
                  disabled={submitting}
                  whileHover={submitting ? {} : { scale: 1.02, boxShadow: '0 0 28px rgba(99,102,241,0.45)' }}
                  whileTap={submitting ? {} : { scale: 0.98 }}
                  className="btn-shimmer w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', boxShadow: '0 0 16px rgba(99,102,241,0.3)', opacity: submitting ? 0.75 : 1 }}
                >
                  {submitting ? 'Sending…' : <><span>Send Message</span><ArrowRight size={14} /></>}
                </motion.button>
                {submitError && (
                  <p className="text-center text-xs font-medium" style={{ color: '#f87171' }}>{submitError}</p>
                )}
              </form>
            </div>
          )}
        </motion.div>

        {/* Right column */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="flex flex-col gap-5"
        >
          {/* Contact channels */}
          <div className="rounded-2xl border p-6 shine"
            style={{ borderColor: 'rgba(99,102,241,0.15)', background: 'rgba(255,255,255,0.02)' }}>
            <h2 className="text-sm font-bold text-white mb-4">Contact details</h2>
            <div className="flex flex-col gap-4">
              {channels.map(ch => (
                <div key={ch.label} className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
                    <ch.icon size={15} style={{ color: '#818cf8' }} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{ch.label}</p>
                    {ch.href ? (
                      <a href={ch.href} className="text-xs mt-0.5 hover:text-indigo-300 transition-colors"
                        style={{ color: '#94a3b8' }}>{ch.value}</a>
                    ) : (
                      <p className="text-xs mt-0.5" style={{ color: '#94a3b8' }}>{ch.value}</p>
                    )}
                    <p className="text-xs mt-0.5 font-medium" style={{ color: 'rgba(148,163,184,0.45)' }}>{ch.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Growth Partner — book a call */}
          <div className="rounded-2xl border p-6 shine"
            style={{ borderColor: 'rgba(52,211,153,0.25)', background: 'linear-gradient(135deg, rgba(5,150,105,0.10), rgba(4,120,87,0.05))' }}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{ background: 'rgba(52,211,153,0.15)', border: '1px solid rgba(52,211,153,0.3)' }}>
                <CalendarDays size={13} style={{ color: '#34d399' }} />
              </div>
              <span className="text-sm font-bold text-white">Growth Partner enquiry?</span>
            </div>
            <p className="text-xs leading-relaxed mb-4" style={{ color: 'rgba(148,163,184,0.7)' }}>
              Interested in ongoing optimisation, monthly performance reviews, and a dedicated account manager?
              Email us directly to book a strategy call — we'll reply within 24 hours to schedule.
            </p>
            <a
              href="mailto:admin@scanoraai.com?subject=Growth%20Partner%20Strategy%20Call&body=Hi%2C%20I%27m%20interested%20in%20the%20Growth%20Partner%20plan.%20My%20site%20is%3A%20"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all hover:opacity-90"
              style={{ background: 'rgba(52,211,153,0.12)', color: '#34d399', border: '1px solid rgba(52,211,153,0.3)' }}
            >
              <Mail size={12} />
              Book a strategy call
              <ArrowRight size={11} />
            </a>
          </div>

          {/* Airo integration note */}
          <div className="rounded-2xl border p-6 shine"
            style={{ borderColor: 'rgba(99,102,241,0.18)', background: 'linear-gradient(135deg, rgba(99,102,241,0.07), rgba(167,99,241,0.04))' }}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)' }}>
                <Zap size={12} className="text-white" fill="white" />
              </div>
              <span className="text-sm font-bold text-white">ScanoraAI Integration</span>
            </div>
            <p className="text-xs leading-relaxed mb-4" style={{ color: 'rgba(148,163,184,0.7)' }}>
              Questions about the rebuild service? Use the form to ask how ScanoraAI's managed rebuild works and what's included.
            </p>
            <div className="flex flex-col gap-1.5">
              {['No developer required', 'Hosted & deployed via Airo', 'Custom domain support'].map(f => (
                <span key={f} className="flex items-center gap-1.5 text-xs font-medium" style={{ color: '#10b981' }}>
                  <CheckCircle2 size={11} /> {f}
                </span>
              ))}
            </div>
          </div>

          {/* Response time note */}
          <div className="rounded-xl border px-5 py-4 flex items-center gap-3"
            style={{ borderColor: 'rgba(99,102,241,0.15)', background: 'rgba(99,102,241,0.04)' }}>
            <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: '#10b981' }} />
            <p className="text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}>
              We typically respond within 24 hours on business days.
            </p>
          </div>
        </motion.div>
      </section>

      {/* ── FAQ strip ── */}
      <section className="px-4 pb-16 max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-2xl border p-7"
          style={{ borderColor: 'rgba(99,102,241,0.15)', background: 'rgba(255,255,255,0.02)' }}
        >
          <h2 className="text-base font-bold text-white mb-1">Common questions</h2>
          <p className="text-xs text-muted-foreground mb-5">Quick answers before you reach out.</p>
          <div>
            {faqs.map(faq => (
              <FaqItem key={faq.q} q={faq.q} a={faq.a} />
            ))}
          </div>
        </motion.div>
      </section>
    </main>
  );
}
