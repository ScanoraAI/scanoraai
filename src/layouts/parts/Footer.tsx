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
    'Redo guarantee on eligible managed rebuilds (terms apply)',
  ];

  return (
    <footer className="bx-footer bx-scope relative" style={{ background: '#05070f', borderColor: 'rgba(129,140,248,0.18)' }}>
      {/* ── Pre-footer CTA strip ── */}
      <div className="border-b" style={{ borderColor: 'rgba(129,140,248,0.16)', background: 'radial-gradient(ellipse 70% 90% at 15% 0%, rgba(91,115,255,0.14), transparent 65%), #080d1a' }}>
        <div className="container mx-auto px-4 sm:px-6 max-w-[1440px] py-10 sm:py-12">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 sm:gap-8">
            <div className="min-w-0">
              <h2 className="bx-footer-display text-3xl sm:text-5xl mb-2" style={{ color: '#f8fafc' }}>
                Your competitors are outranking you right now
              </h2>
              <p className="text-sm sm:text-base mb-2" style={{ color: '#c7d2e8' }}>
                Free AI audit in seconds: Lighthouse plus 18 verified signals, ranked fix list, no account, no card.
              </p>
              <p className="text-sm flex items-center gap-2" style={{ color: '#93a3bf' }}>
                <CheckCircle2 size={14} style={{ color: '#22d3ee', flexShrink: 0 }} />
                +30 pt lift, capped at 90, on eligible managed rebuilds or one free second pass — terms apply
              </p>
            </div>
            <a
              href="/#hero-input"
              onClick={(e) => { e.preventDefault(); if (isHome) { scrollToSection('hero-input'); } else { window.location.href = '/#hero-input'; } }}
              className="bx-btn-primary px-7 flex-shrink-0 w-full sm:w-auto"
            >
              <Zap size={15} />
              <span>Audit My Site Free</span>
            </a>
          </div>
        </div>
      </div>

      {/* ── Newsletter subscribe ── */}
      <div className="border-b" style={{ borderColor: 'rgba(129,140,248,0.14)' }}>
        <div className="container mx-auto px-4 sm:px-6 max-w-[1440px] py-10 sm:py-12">
          <div className="max-w-xl">
            <h3 className="bx-footer-display text-2xl sm:text-3xl mb-2" style={{ color: '#f8fafc' }}>
              Audit tips, SEO insights and product updates
            </h3>
            <p className="text-sm mb-5" style={{ color: '#93a3bf' }}>
              No spam. Unsubscribe anytime. One email per week at most.
            </p>

            {subState === 'success' ? (
              <div className="flex items-center gap-2 px-4 py-3 rounded-xl border text-sm"
                style={{ background: 'rgba(16,185,129,0.08)', borderColor: 'rgba(16,185,129,0.38)', color: '#f1f5ff' }}>
                <CheckCircle2 size={15} style={{ color: '#34d399', flexShrink: 0 }} />
                {subMsg}
              </div>
            ) : (
              <form onSubmit={handleSubscribe} method="post" action="/api/newsletter/subscribe" noValidate className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  aria-label="Email address for newsletter"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="bx-footer-input flex-1"
                />
                <button
                  type="submit"
                  disabled={subState === 'loading'}
                  className="bx-btn-primary px-6 flex-shrink-0"
                  style={{ opacity: subState === 'loading' ? 0.7 : 1 }}
                >
                  {subState === 'loading' ? 'Subscribing…' : 'Subscribe'}
                </button>
              </form>
            )}
            {subState === 'error' && (
              <p className="text-xs mt-2" style={{ color: '#f87171' }}>{subMsg}</p>
            )}
          </div>
        </div>
      </div>

      {/* ── Main footer index columns ── */}
      <div className="container mx-auto px-4 sm:px-6 max-w-[1440px] py-12 sm:py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 md:gap-10">

          {/* Brand column */}
          <div className="sm:col-span-2 md:col-span-2">
            <Link to="/" className="inline-block mb-5 transition-opacity hover:opacity-85">
              <Logo size="md" className="text-foreground" />
            </Link>
            <p className="text-sm max-w-sm leading-relaxed mb-6" style={{ color: '#c7d2e8' }}>
              ScanoraAI is a website intelligence platform. Instant Lighthouse audits, ranked fix plans, and optional managed rebuilds without requiring a developer.
            </p>

            <div className="flex flex-col gap-2">
              {trustSignals.map(signal => (
                <span key={signal} className="flex items-center gap-2 text-sm" style={{ color: '#93a3bf' }}>
                  <CheckCircle2 size={13} style={{ color: '#22d3ee', flexShrink: 0 }} />
                  {signal}
                </span>
              ))}
            </div>
          </div>

          {/* Product links */}
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider mb-4" style={{ color: '#f8fafc' }}>
              Product
            </p>
            <nav aria-label="Product links" className="flex flex-col gap-2">
              {productLinks.map(({ label, action, href }) => (
                action ? (
                  <button key={label} type="button" onClick={action}
                    className="text-sm w-fit text-left bg-transparent border-0 p-0 cursor-pointer transition-colors hover:text-[#67e8f9] hover:underline"
                    style={{ color: '#93a3bf' }}
                  >{label}</button>
                ) : (
                  <Link key={label} to={href!}
                    className="text-sm w-fit transition-colors hover:text-[#67e8f9] hover:underline"
                    style={{ color: '#93a3bf' }}
                  >{label}</Link>
                )
              ))}
            </nav>
          </div>

          {/* Company + Legal */}
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider mb-4" style={{ color: '#f8fafc' }}>
              Company
            </p>
            <nav aria-label="Company links" className="flex flex-col gap-2">
              {companyLinks.map(({ label, href }) => (
                <Link key={label} to={href}
                  className="text-sm w-fit transition-colors hover:text-[#67e8f9] hover:underline"
                  style={{ color: '#93a3bf' }}
                >{label}</Link>
              ))}
              <div className="pt-4 mt-2 border-t" style={{ borderColor: 'rgba(129,140,248,0.16)' }}>
                <p className="text-sm font-semibold uppercase tracking-wider mb-3" style={{ color: '#f8fafc' }}>Legal</p>
                <Link to="/privacy" className="block text-sm py-1 w-fit hover:text-[#67e8f9] hover:underline" style={{ color: '#93a3bf' }}>Privacy Policy</Link>
                <Link to="/terms" className="block text-sm py-1 w-fit hover:text-[#67e8f9] hover:underline" style={{ color: '#93a3bf' }}>Terms of Service</Link>
                <Link to="/guarantee" className="block text-sm py-1 w-fit hover:text-[#67e8f9] hover:underline" style={{ color: '#93a3bf' }}>Guarantee</Link>
                <Link to="/transparency" className="block text-sm py-1 w-fit hover:text-[#67e8f9] hover:underline" style={{ color: '#93a3bf' }}>Transparency</Link>
                <Link to="/benchmark" className="block text-sm py-1 w-fit hover:text-[#67e8f9] hover:underline" style={{ color: '#93a3bf' }}>Engine Benchmark</Link>
                <Link to="/reliability" className="block text-sm py-1 w-fit hover:text-[#67e8f9] hover:underline" style={{ color: '#93a3bf' }}>Reliability</Link>
              </div>
            </nav>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t flex flex-col md:flex-row items-start md:items-center justify-between gap-3"
          style={{ borderColor: 'rgba(129,140,248,0.16)' }}>
          <p className="text-sm" style={{ color: '#93a3bf' }}>
            © {currentYear} ScanoraAI. All rights reserved.
          </p>
          <p className="text-sm" style={{ color: '#93a3bf' }}>
            Smarter audits. Faster fixes. Powered by ScanoraAI.
          </p>
        </div>
      </div>
    </footer>
  );
}
