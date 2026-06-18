import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Zap, BarChart2, DollarSign, Info, Mail, Cpu, ArrowRight, User, Package, LogOut, FileText, LayoutDashboard, ShoppingCart } from 'lucide-react';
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
        className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-semibold rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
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
    { to: null,              label: 'Features',       Icon: Cpu,         desc: 'AI audit capabilities',           anchor: 'features-section' },
    { to: '/pricing',        label: 'Pricing',        Icon: DollarSign,  desc: 'Free audit · rebuilds from $499', anchor: null },
    { to: '/examples',       label: 'Examples',       Icon: BarChart2,   desc: 'Before/after examples',           anchor: null },
    { to: '/about',          label: 'About',          Icon: Info,        desc: 'Our mission and team',            anchor: null },
    { to: '/contact',        label: 'Contact',        Icon: Mail,        desc: 'Get in touch',                    anchor: null },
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

  return (
    <>
      <header
        className="sticky top-0 z-50 border-b"
        style={{
          background: scrolled ? 'rgba(1,2,8,0.99)' : 'rgba(1,2,8,0.55)',
          backdropFilter: 'blur(48px) saturate(240%)',
          WebkitBackdropFilter: 'blur(48px) saturate(240%)',
          borderColor: scrolled ? 'rgba(99,102,241,0.28)' : 'rgba(99,102,241,0.12)',
          boxShadow: scrolled
            ? '0 1px 0 rgba(255,255,255,0.04), 0 0 0 1px rgba(99,102,241,0.08), 0 8px 40px rgba(0,0,0,0.6)'
            : 'none',
          transition: 'background 0.35s ease, border-color 0.35s ease, box-shadow 0.4s ease',
        }}
      >
        {/* Neon top accent line — always visible, brighter when scrolled */}
        <div className="absolute top-0 left-0 right-0 h-px pointer-events-none"
          style={{
            background: scrolled
              ? 'linear-gradient(90deg, transparent 0%, rgba(0,229,255,0.45) 20%, rgba(99,102,241,0.6) 50%, rgba(255,0,240,0.38) 80%, transparent 100%)'
              : 'linear-gradient(90deg, transparent 0%, rgba(0,229,255,0.15) 30%, rgba(99,102,241,0.22) 50%, rgba(192,132,252,0.12) 70%, transparent 100%)',
            boxShadow: scrolled ? '0 0 10px rgba(99,102,241,0.18)' : 'none',
            transition: 'background 0.4s ease, box-shadow 0.4s ease',
          }} />
        {/* Subtle glow bloom under the top line */}
        {scrolled && (
          <div className="absolute top-0 left-0 right-0 h-10 pointer-events-none"
            style={{ background: 'linear-gradient(180deg, rgba(99,102,241,0.09) 0%, transparent 100%)' }} />
        )}

        <div className="container mx-auto px-4 sm:px-6">
          <div className="flex h-[76px] md:h-[88px] items-center justify-between">

            {/* Logo */}
            <Link
              to="/"
              className="flex items-center group"
              aria-label="ScanoraAI — Home"
              style={{ transition: 'transform 0.3s cubic-bezier(0.23,1,0.32,1), filter 0.3s ease' }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'scale(1.04) translateY(-1px)';
                e.currentTarget.style.filter = 'drop-shadow(0 0 16px rgba(0,229,255,0.4))';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'scale(1) translateY(0)';
                e.currentTarget.style.filter = 'none';
              }}
            >
              <Logo size="md" className="text-foreground" />
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-0.5" role="navigation" aria-label="Main navigation">
              {/* Live Demo */}
              <button
                onClick={handleDemoClick}
                className="nav-link flex items-center gap-2 px-4 py-2.5 text-[14px] font-semibold rounded-xl"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: '#10b981' }} />
                  <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: '#10b981', boxShadow: '0 0 8px rgba(16,185,129,0.9)' }} />
                </span>
                Live Demo
              </button>

              {pageLinks.map((item) => {
                const isActive = item.to ? location.pathname === item.to : false;
                if (item.anchor) {
                  return (
                    <button
                      key={item.label}
                      onClick={() => { setIsMobileMenuOpen(false); scrollToSection(item.anchor!); }}
                      className={`nav-link relative px-4 py-2.5 text-[14px] font-semibold rounded-xl`}
                    >
                      {item.label}
                    </button>
                  );
                }
                return (
                  <Link
                    key={item.to}
                    to={item.to!}
                    className={`nav-link relative px-4 py-2.5 text-[14px] font-semibold rounded-xl${isActive ? ' nav-link-active' : ''}`}
                  >
                    {item.label}
                    {isActive && (
                      <motion.span
                        layoutId="nav-active-indicator"
                        className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full"
                        style={{ background: 'linear-gradient(90deg, #00e5ff, #6366F1, #c084fc)' }}
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Desktop CTA */}
            <div className="hidden md:flex items-center gap-3">
              {/* Social proof micro-badge */}
              <motion.div
                whileHover={{ scale: 1.04, y: -1 }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold cursor-default"
                style={{
                  background: 'rgba(16,185,129,0.07)',
                  border: '1px solid rgba(16,185,129,0.25)',
                  color: '#6ee7b7',
                  boxShadow: '0 0 20px rgba(16,185,129,0.08)',
                }}>
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: '#10b981' }} />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5" style={{ background: '#10b981', boxShadow: '0 0 8px rgba(16,185,129,1)' }} />
                </span>
                Free audit · 100% free · 30s–5 min
              </motion.div>
              <motion.a
                href="#hero-input"
                onClick={handleAuditClick}
                whileHover={{ scale: 1.04, boxShadow: '0 0 64px rgba(0,229,255,0.5), 0 0 32px rgba(99,102,241,0.45), 0 8px 40px rgba(0,0,0,0.5)' }}
                whileTap={{ scale: 0.97 }}
                className="btn-shimmer-sweep header-cta inline-flex items-center gap-2 px-5 py-3 text-[14px] font-black rounded-xl text-white relative overflow-hidden"
                style={{
                  background: 'linear-gradient(135deg, #00b4d8 0%, #6366F1 50%, #a763f1 100%)',
                  boxShadow: '0 0 32px rgba(0,180,216,0.5), 0 0 16px rgba(99,102,241,0.4), inset 0 2px 0 rgba(255,255,255,0.2)',
                  letterSpacing: '-0.02em',
                }}
              >
                <motion.span
                  className="absolute inset-0 pointer-events-none"
                  style={{ background: 'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.12) 50%, transparent 70%)', backgroundSize: '200% 100%' }}
                  animate={{ backgroundPosition: ['200% 0%', '-200% 0%'] }}
                  transition={{ duration: 3.5, repeat: Infinity, ease: 'linear' as const, repeatDelay: 2 }} />
                <Zap size={14} fill="white" className="relative z-10" />
                <span className="relative z-10">Analyze My Site Free →</span>
              </motion.a>

              {/* Cart Icon (Desktop) */}
              <Link
                to="/cart"
                className="relative p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
                aria-label={`Cart with ${cartCount} items`}
              >
                <ShoppingCart size={20} />
                <AnimatePresence>
                  {cartCount > 0 && (
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      className="absolute -top-1 -right-1 w-4 h-4 bg-indigo-500 rounded-full flex items-center justify-center text-[10px] font-bold text-white shadow-lg"
                      style={{ boxShadow: '0 0 10px rgba(99,102,241,0.5)' }}
                    >
                      {cartCount}
                    </motion.div>
                  )}
                </AnimatePresence>
              </Link>

              <UserMenu />
            </div>

            {/* Mobile toggle & cart */}
            <div className="md:hidden flex items-center gap-2">
              {/* Cart Icon (Mobile) */}
              <Link
                to="/cart"
                className="relative p-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/[0.04] transition-colors"
                aria-label={`Cart with ${cartCount} items`}
              >
                <ShoppingCart size={20} />
                <AnimatePresence>
                  {cartCount > 0 && (
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      className="absolute top-1 right-1 w-4 h-4 bg-indigo-500 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                    >
                      {cartCount}
                    </motion.div>
                  )}
                </AnimatePresence>
              </Link>

              <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2.5 rounded-xl"
              style={{
                color: isMobileMenuOpen ? '#00e5ff' : '#94a3b8',
                background: isMobileMenuOpen ? 'rgba(0,229,255,0.08)' : 'rgba(255,255,255,0.04)',
                border: '1px solid',
                borderColor: isMobileMenuOpen ? 'rgba(0,229,255,0.3)' : 'rgba(255,255,255,0.07)',
                boxShadow: isMobileMenuOpen ? '0 0 16px rgba(0,229,255,0.2)' : 'none',
                transition: 'all 0.2s ease',
              }}
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
            >
              <AnimatePresence mode="wait" initial={false}>
                {isMobileMenuOpen ? (
                  <motion.span key="close"
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    style={{ display: 'flex' }}
                  >
                    <X size={18} />
                  </motion.span>
                ) : (
                  <motion.span key="open"
                    initial={{ rotate: 90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -90, opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    style={{ display: 'flex' }}
                  >
                    <Menu size={18} />
                  </motion.span>
                )}
              </AnimatePresence>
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
                  <span className="text-xs" style={{ color: '#64748b' }}>AI engine online · 100% free</span>
                </div>
                <a
                  href="#hero-input"
                  onClick={handleAuditClick}
                  className="btn-shimmer shine w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-bold text-white"
                  style={{
                    background: 'linear-gradient(135deg, #6366F1, #a763f1)',
                    boxShadow: '0 0 28px rgba(99,102,241,0.45), inset 0 1px 0 rgba(255,255,255,0.18)',
                  }}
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
