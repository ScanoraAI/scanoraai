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
    <footer className="border-t relative" style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>
      {/* ── Pre-footer CTA strip ── */}
      <div className="border-b" style={{ borderColor: 'var(--color-rule)', background: 'var(--color-paper-2)' }}>
        <div className="container mx-auto px-4 sm:px-6 max-w-[1440px] py-12">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-8">
            <div>
              <h2 className="hm-display text-4xl sm:text-5xl mb-2" style={{ color: 'var(--color-ink)' }}>
                Your competitors are outranking you right now
              </h2>
              <p className="text-base mb-2" style={{ color: 'var(--color-ink-2)' }}>
                Free AI audit in seconds: Lighthouse plus 18 verified signals, ranked fix list, no account, no card.
              </p>
              <p className="text-sm flex items-center gap-2" style={{ color: 'var(--color-muted)' }}>
                <CheckCircle2 size={14} style={{ color: 'var(--color-accent)' }} />
                +30 pt score lift guaranteed on managed rebuilds or we redo it free
              </p>
            </div>
            <a
              href="/#hero-input"
              onClick={(e) => { e.preventDefault(); if (isHome) { scrollToSection('hero-input'); } else { window.location.href = '/#hero-input'; } }}
              className="hm-btn hm-btn-primary px-8 flex-shrink-0"
            >
              <Zap size={15} />
              <span>Audit My Site Free</span>
            </a>
          </div>
        </div>
      </div>

      {/* ── Newsletter subscribe ── */}
      <div className="border-b" style={{ borderColor: 'var(--color-rule)' }}>
        <div className="container mx-auto px-4 sm:px-6 max-w-[1440px] py-12">
          <div className="max-w-xl">
            <h3 className="hm-title text-2xl mb-2" style={{ color: 'var(--color-ink)' }}>
              Audit tips, SEO insights and product updates
            </h3>
            <p className="text-sm mb-5" style={{ color: 'var(--color-muted)' }}>
              No spam. Unsubscribe anytime. One email per week at most.
            </p>

            {subState === 'success' ? (
              <div className="flex items-center gap-2 px-4 py-3 border text-sm"
                style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-accent)', color: 'var(--color-ink)' }}>
                <CheckCircle2 size={15} style={{ color: 'var(--color-accent)' }} />
                {subMsg}
              </div>
            ) : (
              <form onSubmit={handleSubscribe} method="post" action="/api/newsletter/subscribe" noValidate className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="hm-input flex-1"
                />
                <button
                  type="submit"
                  disabled={subState === 'loading'}
                  className="hm-btn hm-btn-primary px-6 flex-shrink-0"
                  style={{ opacity: subState === 'loading' ? 0.7 : 1 }}
                >
                  {subState === 'loading' ? 'Subscribing…' : 'Subscribe'}
                </button>
              </form>
            )}
            {subState === 'error' && (
              <p className="text-xs mt-2" style={{ color: 'var(--color-error)' }}>{subMsg}</p>
            )}
          </div>
        </div>
      </div>

      {/* ── Main footer index columns ── */}
      <div className="container mx-auto px-4 sm:px-6 max-w-[1440px] py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">

          {/* Brand column */}
          <div className="md:col-span-2">
            <Link to="/" className="inline-block mb-5 transition-opacity hover:opacity-85">
              <Logo size="md" className="text-foreground" />
            </Link>
            <p className="text-sm max-w-sm leading-relaxed mb-6" style={{ color: 'var(--color-ink-2)' }}>
              Scanora AI is a website intelligence platform. Instant Lighthouse audits, ranked fix plans, and optional managed rebuilds without requiring a developer.
            </p>

            <div className="flex flex-col gap-2">
              {trustSignals.map(signal => (
                <span key={signal} className="flex items-center gap-2 text-sm" style={{ color: 'var(--color-muted)' }}>
                  <CheckCircle2 size={13} style={{ color: 'var(--color-accent)', flexShrink: 0 }} />
                  {signal}
                </span>
              ))}
            </div>
          </div>

          {/* Product links */}
          <div>
            <p className="text-sm font-semibold mb-4" style={{ color: 'var(--color-ink)' }}>
              Product
            </p>
            <nav aria-label="Product links" className="flex flex-col gap-2.5">
              {productLinks.map(({ label, action, href }) => (
                action ? (
                  <button key={label} type="button" onClick={action}
                    className="text-sm w-fit text-left bg-transparent border-0 p-0 cursor-pointer transition-colors hover:underline"
                    style={{ color: 'var(--color-muted)' }}
                  >{label}</button>
                ) : (
                  <Link key={label} to={href!}
                    className="text-sm w-fit transition-colors hover:underline"
                    style={{ color: 'var(--color-muted)' }}
                  >{label}</Link>
                )
              ))}
            </nav>
          </div>

          {/* Company + Legal */}
          <div>
            <p className="text-sm font-semibold mb-4" style={{ color: 'var(--color-ink)' }}>
              Company
            </p>
            <nav aria-label="Company links" className="flex flex-col gap-2.5">
              {companyLinks.map(({ label, href }) => (
                <Link key={label} to={href}
                  className="text-sm w-fit transition-colors hover:underline"
                  style={{ color: 'var(--color-muted)' }}
                >{label}</Link>
              ))}
              <div className="pt-4 mt-2 border-t" style={{ borderColor: 'var(--color-rule)' }}>
                <p className="text-sm font-semibold mb-3" style={{ color: 'var(--color-ink)' }}>Legal</p>
                <Link to="/privacy" className="block text-sm py-1 w-fit hover:underline" style={{ color: 'var(--color-muted)' }}>Privacy Policy</Link>
                <Link to="/terms" className="block text-sm py-1 w-fit hover:underline" style={{ color: 'var(--color-muted)' }}>Terms of Service</Link>
                <Link to="/guarantee" className="block text-sm py-1 w-fit hover:underline" style={{ color: 'var(--color-muted)' }}>Guarantee</Link>
                <Link to="/transparency" className="block text-sm py-1 w-fit hover:underline" style={{ color: 'var(--color-muted)' }}>Transparency</Link>
                <Link to="/benchmark" className="block text-sm py-1 w-fit hover:underline" style={{ color: 'var(--color-muted)' }}>Engine Benchmark</Link>
                <Link to="/reliability" className="block text-sm py-1 w-fit hover:underline" style={{ color: 'var(--color-muted)' }}>Reliability</Link>
              </div>
            </nav>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t flex flex-col md:flex-row items-start md:items-center justify-between gap-3"
          style={{ borderColor: 'var(--color-rule)' }}>
          <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
            © {currentYear} Scanora AI. All rights reserved.
          </p>
          <p className="text-sm" style={{ color: 'var(--color-muted)' }}>
            Smarter audits. Faster fixes. Powered by Scanora AI.
          </p>
        </div>
      </div>
    </footer>
  );
}
