import { Link, useLocation } from 'react-router-dom';
import { Zap, CheckCircle2, Mail, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import Logo from '@/components/Logo';

const linkHover = {
  onMouseEnter: (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.color = '#e2e8f0'; },
  onMouseLeave: (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.color = ''; },
};

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const location = useLocation();
  const isHome = location.pathname === '/';

  const [email, setEmail] = useState('');
  const [subState, setSubState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [subMsg, setSubMsg] = useState('');

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubState('loading');
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (res.ok) {
        setSubState('success');
        setSubMsg('You\'re in! We\'ll send you audit tips and product updates.');
        setEmail('');
      } else {
        const data = await res.json() as { error?: string };
        setSubState('error');
        setSubMsg(data.error ?? 'Something went wrong. Please try again.');
      }
    } catch {
      setSubState('error');
      setSubMsg('Something went wrong. Please try again.');
    }
  }

  function openDemo(e: React.MouseEvent) {
    e.preventDefault();
    if (isHome) {
      window.dispatchEvent(new CustomEvent('open-demo'));
    } else {
      window.location.href = '/?demo=1';
    }
  }

  function scrollToSection(id: string) {
    const el = document.getElementById(id);
    if (el) {
      const headerHeight = document.querySelector('header')?.getBoundingClientRect().height ?? 80;
      const top = el.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    } else {
      window.location.href = `/#${id}`;
    }
  }

  const productLinks = [
    { label: 'How It Works',    action: (e: React.MouseEvent) => { e.preventDefault(); scrollToSection('how-it-works'); } },
    { label: 'DNS Propagation', href: '/dns-check' },
    { label: 'SSL & Headers',   href: '/ssl-check' },
    { label: 'Compare Sites',   href: '/audit-compare' },
    { label: 'Methodology',     href: '/methodology' },
    { label: 'Pricing',         href: '/pricing' },
    { label: 'Examples',        href: '/examples' },
    { label: 'Blog',            href: '/blog' },
  ];

  const companyLinks = [
    { label: 'About',   href: '/about' },
    { label: 'Contact', href: '/contact' },
  ];

  const trustSignals = [
    'Real-time Lighthouse analysis',
    'No signup required — ever',
    'Free audit, always',
    'One-time project pricing',
    'Satisfaction guaranteed (managed rebuilds)',
  ];

  return (
    <footer className="border-t relative overflow-hidden" style={{ background: '#020308', borderColor: 'rgba(99,102,241,0.14)' }}>

      {/* Neon top divider */}
      <div className="absolute top-0 left-0 right-0 h-px pointer-events-none"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(0,229,255,0.5), rgba(99,102,241,0.7), rgba(255,0,240,0.45), transparent)' }} />
      <div className="absolute top-0 left-0 right-0 h-24 pointer-events-none"
        style={{ background: 'linear-gradient(180deg, rgba(99,102,241,0.06) 0%, transparent 100%)' }} />

      {/* Background orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="orb orb-indigo absolute w-[500px] h-[500px] -bottom-48 -left-48 opacity-15" style={{ animationDelay: '0s' }} />
        <div className="orb orb-purple absolute w-72 h-72 -bottom-20 right-12 opacity-10" style={{ animationDelay: '3s' }} />
        <div style={{
          position: 'absolute', top: '30%', left: '50%', transform: 'translateX(-50%)',
          width: 900, height: 500,
          background: 'radial-gradient(ellipse, rgba(0,229,255,0.05) 0%, transparent 70%)',
          filter: 'blur(50px)',
        }} />
      </div>

      {/* ── Pre-footer CTA strip ── */}
      <div className="relative border-b" style={{ borderColor: 'rgba(99,102,241,0.1)' }}>
        <div className="container mx-auto px-4 sm:px-6 py-12">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, ease: 'easeOut' as const }}
            className="relative rounded-3xl px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-8 overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, rgba(6,8,22,0.96) 0%, rgba(12,6,28,0.94) 100%)',
              backdropFilter: 'blur(40px)',
              WebkitBackdropFilter: 'blur(40px)',
              border: '1px solid rgba(99,102,241,0.3)',
              boxShadow: '0 0 120px rgba(99,102,241,0.12), 0 32px 100px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.07)',
            }}>
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-px"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(0,229,255,0.8), rgba(99,102,241,0.9), rgba(255,0,240,0.6), transparent)' }} />
            <div className="absolute -left-16 top-1/2 -translate-y-1/2 w-56 h-56 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(0,229,255,0.15) 0%, transparent 70%)', filter: 'blur(28px)' }} />
            <div className="absolute -right-16 top-1/2 -translate-y-1/2 w-56 h-56 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(255,0,240,0.12) 0%, transparent 70%)', filter: 'blur(28px)' }} />

            <div className="relative z-10">
              <p className="text-xl font-black text-foreground mb-2 leading-tight" style={{ letterSpacing: '-0.035em' }}>
                Your competitors are outranking you{' '}
                <span style={{
                  background: 'linear-gradient(135deg, #00e5ff, #6366F1, #ff00f0)',
                  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                }}>right now.</span>
              </p>
              <p className="text-sm mb-3" style={{ color: '#94a3b8' }}>
                Free AI audit in seconds — Lighthouse + 18 verified signals, AI-ranked fix list, no account, no card.
              </p>
              <p className="text-xs flex items-center gap-1.5" style={{ color: '#6ee7b7' }}>
                <CheckCircle2 size={12} style={{ color: '#10b981', filter: 'drop-shadow(0 0 8px rgba(16,185,129,0.9))' }} />
                +30 pt score lift guaranteed or we redo it free · managed rebuild only
              </p>
            </div>
            <motion.a
              href="/#hero-input"
              onClick={(e) => { e.preventDefault(); if (isHome) { scrollToSection('hero-input'); } else { window.location.href = '/#hero-input'; } }}
              whileHover={{ scale: 1.04, boxShadow: '0 0 64px rgba(0,229,255,0.5), 0 0 32px rgba(99,102,241,0.45)' }}
              whileTap={{ scale: 0.97 }}
              className="btn-shimmer-sweep inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl text-sm font-black text-white flex-shrink-0 relative z-10 overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, #00b4d8 0%, #6366F1 50%, #a763f1 100%)',
                boxShadow: '0 0 32px rgba(0,180,216,0.5), 0 0 16px rgba(99,102,241,0.4), inset 0 2px 0 rgba(255,255,255,0.2)',
                letterSpacing: '-0.02em',
              }}
            >
              <Zap size={15} fill="white" className="relative z-10" />
              <span className="relative z-10">Audit My Site Free →</span>
            </motion.a>
          </motion.div>
        </div>
      </div>

      {/* ── Newsletter subscribe ── */}
      <div className="relative border-b" style={{ borderColor: 'rgba(99,102,241,0.08)' }}>
        <div className="container mx-auto px-4 sm:px-6 py-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="max-w-xl mx-auto text-center"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-4"
              style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', color: '#818cf8' }}>
              <Mail size={11} />
              Newsletter
            </div>
            <h3 className="text-xl font-black mb-2" style={{ letterSpacing: '-0.03em' }}>
              Audit tips, SEO insights & product updates
            </h3>
            <p className="text-sm mb-6" style={{ color: '#64748b' }}>
              No spam. Unsubscribe anytime. One email per week, max.
            </p>

            {subState === 'success' ? (
              <div className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold"
                style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', color: '#6ee7b7' }}>
                <CheckCircle2 size={15} style={{ color: '#10b981' }} />
                {subMsg}
              </div>
            ) : (
              <form onSubmit={handleSubscribe} method="post" action="/api/newsletter/subscribe" noValidate className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="flex-1 px-4 py-3 rounded-xl text-sm outline-none"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(99,102,241,0.2)',
                    color: '#e2e8f0',
                    transition: 'border-color 0.15s ease',
                  }}
                  onFocus={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.5)'; }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.2)'; }}
                />
                <motion.button
                  type="submit"
                  disabled={subState === 'loading'}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white flex-shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, #6366F1, #a763f1)',
                    boxShadow: '0 0 20px rgba(99,102,241,0.3)',
                    opacity: subState === 'loading' ? 0.7 : 1,
                  }}
                >
                  {subState === 'loading' ? 'Subscribing…' : (
                    <>Subscribe <ArrowRight size={13} /></>
                  )}
                </motion.button>
              </form>
            )}
            {subState === 'error' && (
              <p className="text-xs mt-2" style={{ color: '#f87171' }}>{subMsg}</p>
            )}
          </motion.div>
        </div>
      </div>

      {/* ── Main footer grid ── */}
      <div className="container mx-auto px-4 sm:px-6 py-14 relative">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">

          {/* Brand column */}
          <div className="md:col-span-2">
            <Link to="/" className="inline-block mb-5"
              style={{ transition: 'transform 0.3s cubic-bezier(0.23,1,0.32,1), filter 0.3s ease' }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'scale(1.04)';
                e.currentTarget.style.filter = 'drop-shadow(0 0 14px rgba(0,229,255,0.35))';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'scale(1)';
                e.currentTarget.style.filter = 'none';
              }}
            >
              <Logo size="md" className="text-foreground" />
            </Link>
            <p className="text-sm max-w-xs leading-relaxed mb-6" style={{ color: '#94a3b8' }}>
              Scanora AI is an AI-powered website intelligence platform. Instant Lighthouse audits, AI-ranked fix plans, and optional managed rebuilds — no developer required.
            </p>

            {/* Trust signals */}
            <div className="flex flex-col gap-2.5 mb-6">
              {trustSignals.map(signal => (
                <span key={signal} className="flex items-center gap-2 text-sm w-fit px-3.5 py-1.5 rounded-full"
                  style={{
                    background: 'rgba(16,185,129,0.06)',
                    border: '1px solid rgba(16,185,129,0.16)',
                    color: '#94a3b8',
                  }}>
                  <CheckCircle2 size={12} style={{ color: '#10b981', flexShrink: 0 }} />
                  {signal}
                </span>
              ))}
            </div>
          </div>

          {/* Product links */}
          <div>
            <p className="text-xs font-bold tracking-widest uppercase mb-5"
              style={{ color: '#00e5ff', letterSpacing: '0.14em', textShadow: '0 0 12px rgba(0,229,255,0.4)' }}>
              Product
            </p>
            <nav aria-label="Product links" className="flex flex-col gap-3">
              {productLinks.map(({ label, action, href }) => (
                action ? (
                  <button key={label} type="button" onClick={action}
                    className="text-sm w-fit text-left bg-transparent border-0 p-0 cursor-pointer"
                    style={{ color: '#94a3b8', transition: 'color 0.15s ease' }}
                    onMouseEnter={e => { e.currentTarget.style.color = '#e2e8f0'; }}
                    onMouseLeave={e => { e.currentTarget.style.color = '#94a3b8'; }}
                  >{label}</button>
                ) : (
                  <Link key={label} to={href!}
                    className="text-sm w-fit"
                    style={{ color: '#94a3b8', transition: 'color 0.15s ease' }}
                    onMouseEnter={e => { e.currentTarget.style.color = '#e2e8f0'; }}
                    onMouseLeave={e => { e.currentTarget.style.color = '#94a3b8'; }}
                  >{label}</Link>
                )
              ))}
            </nav>
          </div>

          {/* Company + Legal */}
          <div>
            <p className="text-xs font-bold tracking-widest uppercase mb-5"
              style={{ color: '#c084fc', letterSpacing: '0.14em', textShadow: '0 0 12px rgba(192,132,252,0.4)' }}>
              Company
            </p>
            <nav aria-label="Company links" className="flex flex-col gap-3">
              {companyLinks.map(({ label, href }) => (
                <Link key={label} to={href}
                  className="text-sm w-fit"
                  style={{ color: '#94a3b8', transition: 'color 0.15s ease' }}
                  onMouseEnter={e => { e.currentTarget.style.color = '#e2e8f0'; }}
                  onMouseLeave={e => { e.currentTarget.style.color = '#94a3b8'; }}
                >{label}</Link>
              ))}
              <div className="pt-4 mt-1 border-t" style={{ borderColor: 'rgba(99,102,241,0.1)' }}>
                <p className="text-xs font-bold tracking-widest uppercase mb-3" style={{ color: '#94a3b8' }}>Legal</p>
                <Link to="/privacy" className="block text-xs py-1.5 w-fit" style={{ color: '#94a3b8', transition: 'color 0.15s ease' }} {...linkHover}>Privacy Policy</Link>
                <Link to="/terms" className="block text-xs py-1.5 w-fit" style={{ color: '#94a3b8', transition: 'color 0.15s ease' }} {...linkHover}>Terms of Service</Link>
                <Link to="/guarantee" className="block text-xs py-1.5 w-fit" style={{ color: '#94a3b8', transition: 'color 0.15s ease' }} {...linkHover}>Guarantee</Link>
                <Link to="/transparency" className="block text-xs py-1.5 w-fit" style={{ color: '#94a3b8', transition: 'color 0.15s ease' }} {...linkHover}>Transparency</Link>
                <Link to="/benchmark" className="block text-xs py-1.5 w-fit" style={{ color: '#94a3b8', transition: 'color 0.15s ease' }} {...linkHover}>Engine Benchmark</Link>
                <Link to="/reliability" className="block text-xs py-1.5 w-fit" style={{ color: '#94a3b8', transition: 'color 0.15s ease' }} {...linkHover}>Reliability</Link>
              </div>
            </nav>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t flex flex-col md:flex-row items-center justify-between gap-3"
          style={{ borderColor: 'rgba(99,102,241,0.08)' }}>
          <p className="text-xs" style={{ color: '#64748b' }}>
            © {currentYear} Scanora AI. All rights reserved.
          </p>
          <div className="flex items-center gap-4 flex-wrap justify-center">
            <div className="flex items-center gap-1.5">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: '#10b981' }} />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5" style={{ background: '#10b981', boxShadow: '0 0 6px rgba(16,185,129,0.8)' }} />
              </span>
              <p className="text-xs" style={{ color: '#94a3b8' }}>AI engine · online · fast audits</p>
            </div>
            <span style={{ color: '#475569', fontSize: 10 }}>·</span>
            <p className="text-xs" style={{ color: '#94a3b8' }}>Smarter Audits. Faster Fixes.</p>
            <span style={{ color: '#475569', fontSize: 10 }}>·</span>
            <p className="text-xs" style={{ color: '#94a3b8' }}>Powered by Scanora AI</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
