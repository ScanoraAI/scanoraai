import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Zap, BarChart2, DollarSign, Mail, Cpu, ArrowRight, User, Package, LogOut, FileText, LayoutDashboard, ShoppingCart, Globe, Shield, Layers } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import Logo from '@/components/Logo';
import { useSession, signOut } from '@/lib/auth/auth-client';
import { useCart } from '@/contexts/use-cart';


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

const drawerVariants: Variants = {
  hidden: { x: '100%', opacity: 0 },
  visible: {
    x: 0,
    opacity: 1,
    transition: { type: 'spring', stiffness: 320, damping: 32, mass: 0.9 },
  },
  exit: {
    x: '100%',
    opacity: 0,
    transition: { duration: 0.22, ease: 'easeIn' as const },
  },
};

const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.22 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, x: 24 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: 0.06 + i * 0.055, duration: 0.28, ease: 'easeOut' as const },
  }),
};

/**
 * UserMenu — header avatar dropdown.
 * Shows "Sign in" link when logged out, an avatar/email dropdown when logged in
 * with links to /my-orders (and /admin/orders when isAdmin) plus sign out.
 */
function UserMenu() {
  const { user, isAuthenticated, isPending } = useSession();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [open]);

  // While auth status is resolving, render nothing (avoids a ghost-circle
  // skeleton in the nav for unauthenticated visitors — which is the vast
  // majority of landing-page traffic). Once resolved we render either the
  // Sign-in link or the user menu below.
  if (isPending) {
    return null;
  }

  if (!isAuthenticated || !user) {
    return (
      <Link
        to="/login"
        className="hidden md:inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-2 text-[13px] font-semibold rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
      >
        <User className="w-4 h-4" />
        Sign in
      </Link>
    );
  }

  const initial = (user.name || user.email || '?').trim().charAt(0).toUpperCase();
  const isAdmin = (user as { isAdmin?: boolean }).isAdmin === true;

  async function handleSignOut() {
    try { await signOut(); } catch { /* noop */ }
    window.location.href = '/';
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(v => !v)}
        className="w-9 h-9 rounded-full flex items-center justify-center text-white font-semibold text-sm hover:scale-105 transition-transform"
        style={{
          background: 'linear-gradient(135deg, #6366F1 0%, #a763f1 100%)',
          boxShadow: '0 0 0 1px rgba(255,255,255,0.08), 0 0 20px rgba(99,102,241,0.35)',
        }}
        aria-label="Account menu"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls="user-dropdown-menu"
      >
        {initial}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id="user-dropdown-menu"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-64 rounded-xl overflow-hidden z-50"
            style={{
              background: 'rgba(10,12,28,0.98)',
              backdropFilter: 'blur(24px)',
              border: '1px solid rgba(99,102,241,0.22)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(99,102,241,0.08)',
            }}
            role="menu"
          >
            <Link
              to="/profile"
              onClick={() => setOpen(false)}
              className="block px-4 py-3 border-b border-white/[0.06] hover:bg-white/[0.03] transition-colors"
            >
              <div className="text-white text-sm font-semibold truncate">{user.name || 'Account'}</div>
              <div className="text-slate-400 text-xs truncate">{user.email}</div>
            </Link>
            <div className="py-1">
              <Link
                to="/profile"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-200 hover:bg-white/[0.04] hover:text-white transition-colors"
                role="menuitem"
              >
                <User className="w-4 h-4 text-indigo-400" />
                Profile
              </Link>
              <Link
                to="/dashboard"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-200 hover:bg-white/[0.04] hover:text-white transition-colors"
                role="menuitem"
              >
                <LayoutDashboard className="w-4 h-4 text-indigo-400" />
                Dashboard
              </Link>
              <Link
                to="/my-orders"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-200 hover:bg-white/[0.04] hover:text-white transition-colors"
                role="menuitem"
              >
                <Package className="w-4 h-4 text-indigo-400" />
                My Orders
              </Link>
              {isAdmin && (
                <Link
                  to="/admin/orders"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-200 hover:bg-white/[0.04] hover:text-white transition-colors"
                  role="menuitem"
                >
                  <BarChart2 className="w-4 h-4 text-fuchsia-400" />
                  Admin Panel
                </Link>
              )}
            </div>
            <div className="py-1 border-t border-white/[0.06]">
              <button
                onClick={() => { setOpen(false); void handleSignOut(); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-200 hover:bg-white/[0.04] hover:text-white transition-colors"
                role="menuitem"
              >
                <LogOut className="w-4 h-4 text-slate-400" />
                Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * MobileAccountSection — account links inside the mobile drawer.
 */
function MobileAccountSection({ onNavigate }: { onNavigate: () => void }) {
  const { user, isAuthenticated } = useSession();
  const isAdmin = (user as { isAdmin?: boolean } | null)?.isAdmin === true;

  if (!isAuthenticated || !user) {
    return (
      <div className="px-4 py-4 border-t" style={{ borderColor: 'rgba(99,102,241,0.12)' }}>
        <Link
          to="/login"
          onClick={onNavigate}
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-300 hover:bg-white/[0.04] transition-colors"
        >
          <User className="w-4 h-4 text-indigo-400" />
          <span className="text-sm font-medium">Sign in</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="px-4 py-4 border-t" style={{ borderColor: 'rgba(99,102,241,0.12)' }}>
      <div className="px-4 mb-2">
        <div className="text-white text-sm font-semibold truncate">{user.name || 'Account'}</div>
        <div className="text-slate-500 text-xs truncate">{user.email}</div>
      </div>
      <Link
        to="/profile"
        onClick={onNavigate}
        className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-200 hover:bg-white/[0.04] transition-colors"
      >
        <User className="w-4 h-4 text-indigo-400" />
        <span className="text-sm font-medium">Profile</span>
      </Link>
      <Link
        to="/dashboard"
        onClick={onNavigate}
        className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-200 hover:bg-white/[0.04] transition-colors"
      >
        <LayoutDashboard className="w-4 h-4 text-indigo-400" />
        <span className="text-sm font-medium">Dashboard</span>
      </Link>
      <Link
        to="/my-orders"
        onClick={onNavigate}
        className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-200 hover:bg-white/[0.04] transition-colors"
      >
        <Package className="w-4 h-4 text-indigo-400" />
        <span className="text-sm font-medium">My Orders</span>
      </Link>
      {isAdmin && (
        <Link
          to="/admin/orders"
          onClick={onNavigate}
          className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-200 hover:bg-white/[0.04] transition-colors"
        >
          <BarChart2 className="w-4 h-4 text-fuchsia-400" />
          <span className="text-sm font-medium">Admin Panel</span>
        </Link>
      )}
      <button
        onClick={async () => {
          onNavigate();
          try { await signOut(); } catch { /* noop */ }
          window.location.href = '/';
        }}
        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-200 hover:bg-white/[0.04] transition-colors"
      >
        <LogOut className="w-4 h-4 text-slate-400" />
        <span className="text-sm font-medium">Sign out</span>
      </button>
    </div>
  );
}

export default function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';
  const { cartCount } = useCart();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isMobileMenuOpen]);

  const pageLinks = [
    { to: null,              label: 'How It Works',   Icon: Cpu,         desc: '18-signal audit engine',          anchor: 'how-it-works' },
    { to: '/site-audit',     label: 'Site Audit',     Icon: Layers,      desc: 'Multi-page site crawler',         anchor: null },
    { to: '/dns-check',      label: 'DNS Check',      Icon: Globe,       desc: 'Propagation, SPF/DKIM & history', anchor: null },
    { to: '/ssl-check',      label: 'SSL Check',      Icon: Shield,      desc: 'TLS cert & security headers',     anchor: null },
    { to: '/pricing',        label: 'Pricing',        Icon: DollarSign,  desc: 'Plans from $9 · DFY $499',        anchor: null },
    { to: '/examples',       label: 'Examples',       Icon: BarChart2,   desc: 'Before/after examples',           anchor: null },
    { to: '/blog',           label: 'Blog',           Icon: FileText,    desc: 'SEO & performance guides',        anchor: null },
  ];

  function handleDemoClick(e: React.MouseEvent) {
    e.preventDefault();
    setIsMobileMenuOpen(false);
    if (isHome) {
      window.dispatchEvent(new CustomEvent('open-demo'));
    } else {
      window.location.href = '/?demo=1';
    }
  }

  function handleAuditClick(e: React.MouseEvent) {
    e.preventDefault();
    setIsMobileMenuOpen(false);
    if (isHome) {
      scrollToSection('hero-input');
    } else {
      window.location.href = '/#hero-input';
    }
  }

  const progressRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = progressRef.current;
      if (!el) return;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      el.style.setProperty('--sc-progress', p.toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [location.pathname]);

  return (
    <>
      <header
        className={`bx-header sticky top-0 z-50 transition-colors duration-200${scrolled ? ' bx-header-scrolled' : ''}`}
      >
        <div ref={progressRef} className="sc-progress-bar" aria-hidden="true" />
        <div className="container mx-auto px-4 sm:px-6 max-w-[1440px]">
          <div className="bx-header-inner flex h-[76px] md:h-[84px] items-center justify-between gap-2">

            {/* Logo */}
            <Link
              to="/"
              className="flex items-center group transition-opacity hover:opacity-85"
              aria-label="ScanoraAI — Home"
            >
              <Logo size="md" className="text-foreground" />
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-1 shrink-0" role="navigation" aria-label="Main navigation">
              {/* Live Demo */}
              <button
                onClick={handleDemoClick}
                className="whitespace-nowrap px-2.5 xl:px-3.5 py-2 text-[13px] xl:text-[14px] font-medium rounded-lg transition-colors text-[#c7d2e8] hover:text-white hover:bg-indigo-500/10"
              >
                Live Demo
              </button>

              {pageLinks.map((item) => {
                const isActive = item.to ? location.pathname === item.to : false;
                if (item.anchor) {
                  return (
                    <button
                      key={item.label}
                      onClick={() => { setIsMobileMenuOpen(false); scrollToSection(item.anchor!); }}
                      className="relative whitespace-nowrap px-2.5 xl:px-3.5 py-2 text-[13px] xl:text-[14px] font-medium rounded-lg transition-colors text-[#c7d2e8] hover:text-white hover:bg-indigo-500/10"
                    >
                      {item.label}
                    </button>
                  );
                }
                return (
                  <Link
                    key={item.to}
                    to={item.to!}
                    className={`relative whitespace-nowrap px-2.5 xl:px-3.5 py-2 text-[13px] xl:text-[14px] font-medium rounded-lg transition-colors hover:text-white hover:bg-indigo-500/10 ${
                      isActive ? 'text-white' : 'text-[#c7d2e8]'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <motion.span
                        layoutId="header-active-nav"
                        className="absolute bottom-0 left-2.5 right-2.5 xl:left-3.5 xl:right-3.5 h-[2px] rounded-full"
                        style={{ background: 'linear-gradient(90deg, #5b73ff, #22d3ee)' }}
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Desktop CTA */}
            <div className="hidden md:flex items-center gap-3">
              <a
                href="#hero-input"
                onClick={handleAuditClick}
                className="bx-header-cta whitespace-nowrap"
              >
                <Zap size={14} />
                <span>Analyze My Site Free</span>
              </a>

              {/* Cart Icon (Desktop) */}
              <Link
                to="/cart"
                className="relative p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-indigo-400/25 bg-[#0b1020]/70 text-[#c7d2e8] hover:text-white hover:border-cyan-400/50 transition-colors"
                aria-label={`Cart with ${cartCount} items`}
              >
                <ShoppingCart size={18} />
                {cartCount > 0 && (
                  <span
                    className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center text-[10px] font-bold text-[#05070f]"
                    style={{ background: '#22d3ee' }}
                  >
                    {cartCount}
                  </span>
                )}
              </Link>

              <UserMenu />
            </div>

            {/* Mobile toggle & cart */}
            <div className="md:hidden flex items-center gap-2 shrink-0">
              {/* Cart Icon (Mobile) */}
              <Link
                to="/cart"
                className="relative p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-indigo-400/25 bg-[#0b1020]/80 text-[#c7d2e8] hover:text-white hover:border-cyan-400/50 transition-colors"
                aria-label={`Cart with ${cartCount} items`}
              >
                <ShoppingCart size={18} />
                {cartCount > 0 && (
                  <span
                    className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center text-[10px] font-bold text-[#05070f]"
                    style={{ background: '#22d3ee' }}
                  >
                    {cartCount}
                  </span>
                )}
              </Link>

              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="md:hidden p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border transition-colors"
                style={{
                  color: isMobileMenuOpen ? '#22d3ee' : '#c7d2e8',
                  background: isMobileMenuOpen ? 'rgba(34,211,238,0.1)' : 'rgba(11,16,32,0.85)',
                  borderColor: isMobileMenuOpen ? 'rgba(34,211,238,0.55)' : 'rgba(129,140,248,0.25)',
                }}
                aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={isMobileMenuOpen}
              >
                {isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ── Mobile drawer ── */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              key="backdrop"
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 z-40 md:hidden"
              style={{ background: 'rgba(4,5,12,0.8)', backdropFilter: 'blur(6px)' }}
              onClick={() => setIsMobileMenuOpen(false)}
            />

            {/* Drawer panel — glass */}
            <motion.div
              key="drawer"
              variants={drawerVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed top-0 right-0 bottom-0 z-50 md:hidden flex flex-col"
              style={{
                width: 'min(320px, 88vw)',
                background: 'rgba(10,12,24,0.95)',
                backdropFilter: 'blur(28px) saturate(180%)',
                WebkitBackdropFilter: 'blur(28px) saturate(180%)',
                borderLeft: '1px solid rgba(99,102,241,0.22)',
                boxShadow: '-20px 0 80px rgba(0,0,0,0.7), inset 1px 0 0 rgba(255,255,255,0.03)',
              }}
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
            >
              {/* Drawer header */}
              <div className="flex items-center justify-between px-5 py-4 border-b"
                style={{ borderColor: 'rgba(99,102,241,0.14)' }}>
                <Link to="/" onClick={() => setIsMobileMenuOpen(false)}>
                  <Logo size="sm" className="text-foreground" />
                </Link>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg"
                  style={{ color: '#64748b', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.07)' }}
                  aria-label="Close menu"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Nav items */}
              <nav className="flex-1 overflow-y-auto px-4 py-5 flex flex-col gap-1.5"
                role="navigation" aria-label="Mobile navigation">

                {/* Live Demo pill */}
                <motion.button
                  custom={0}
                  variants={itemVariants}
                  initial="hidden"
                  animate="visible"
                  onClick={handleDemoClick}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left shine"
                  style={{
                    background: 'rgba(99,102,241,0.08)',
                    border: '1px solid rgba(99,102,241,0.2)',
                    boxShadow: '0 0 20px rgba(99,102,241,0.06)',
                    transition: 'background 0.15s ease, box-shadow 0.2s ease',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = 'rgba(99,102,241,0.14)';
                    e.currentTarget.style.boxShadow = '0 0 24px rgba(99,102,241,0.15)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = 'rgba(99,102,241,0.08)';
                    e.currentTarget.style.boxShadow = '0 0 20px rgba(99,102,241,0.06)';
                  }}
                >
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(99,102,241,0.15)', boxShadow: '0 0 10px rgba(99,102,241,0.2)' }}>
                    <BarChart2 size={14} style={{ color: '#818cf8' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold" style={{ color: '#818cf8' }}>Live Demo</span>
                      <span className="w-1.5 h-1.5 rounded-full animate-pulse flex-shrink-0"
                        style={{ background: '#10b981', boxShadow: '0 0 6px rgba(16,185,129,0.7)' }} />
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>See a live audit in action</p>
                  </div>
                  <ArrowRight size={14} style={{ color: '#94a3b8', flexShrink: 0 }} />
                </motion.button>

                {/* Divider */}
                <div className="h-px my-1" style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.15), transparent)' }} />

                {/* Page links */}
                {pageLinks.map((item, i) => {
                  const isActive = item.to ? location.pathname === item.to : false;
                  const inner = (
                    <>
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{
                          background: isActive ? 'rgba(99,102,241,0.2)' : 'rgba(255,255,255,0.04)',
                          boxShadow: isActive ? '0 0 10px rgba(99,102,241,0.25)' : 'none',
                        }}>
                        <item.Icon size={14} style={{ color: isActive ? '#818cf8' : '#94a3b8' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium" style={{ color: isActive ? '#e2e8f0' : '#94a3b8' }}>
                          {item.label}
                        </p>
                        <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>
                          {item.desc}
                        </p>
                      </div>
                      {isActive && (
                        <div className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                          style={{ background: '#6366F1', boxShadow: '0 0 6px rgba(99,102,241,0.8)' }} />
                      )}
                    </>
                  );
                  const sharedStyle = {
                    background: isActive ? 'rgba(99,102,241,0.12)' : 'transparent',
                    border: `1px solid ${isActive ? 'rgba(99,102,241,0.25)' : 'transparent'}`,
                    boxShadow: isActive ? '0 0 16px rgba(99,102,241,0.1)' : 'none',
                    transition: 'background 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease',
                  };
                  return (
                    <motion.div
                      key={item.label}
                      custom={i + 1}
                      variants={itemVariants}
                      initial="hidden"
                      animate="visible"
                    >
                      {item.anchor ? (
                        <button
                          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl shine text-left"
                          style={sharedStyle}
                          onClick={() => { setIsMobileMenuOpen(false); scrollToSection(item.anchor!); }}
                        >
                          {inner}
                        </button>
                      ) : (
                        <Link
                          to={item.to!}
                          className="flex items-center gap-3 px-4 py-3 rounded-xl shine"
                          style={sharedStyle}
                        >
                          {inner}
                        </Link>
                      )}
                    </motion.div>
                  );
                })}
              </nav>

              {/* Account quick links (mobile) */}
              <MobileAccountSection onNavigate={() => setIsMobileMenuOpen(false)} />

              {/* Bottom CTA strip */}
              <motion.div
                custom={pageLinks.length + 1}
                variants={itemVariants}
                initial="hidden"
                animate="visible"
                className="px-4 py-5 border-t"
                style={{ borderColor: 'rgba(99,102,241,0.12)' }}
              >
                {/* Status badge */}
                <div className="flex items-center justify-center gap-2 mb-4">
                  <span className="w-1.5 h-1.5 rounded-full animate-pulse"
                    style={{ background: '#10b981', boxShadow: '0 0 6px rgba(16,185,129,0.7)' }} />
                  <span className="text-xs" style={{ color: '#64748b' }}>AI engine online · Free audit, forever</span>
                </div>
                <a
                  href="#hero-input"
                  onClick={handleAuditClick}
                  className="bx-btn-primary w-full flex items-center justify-center gap-2 py-3.5 rounded-full text-sm font-bold text-white"
                >
                  <Zap size={13} fill="white" />
                  Get My Free AI Audit
                </a>
                <p className="text-center text-[10px] mt-2.5" style={{ color: '#64748b' }}>
                  No signup · No credit card · Instant results
                </p>
                {/* Language switcher removed — GT caused hydration crashes */}
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </>
  );
}
