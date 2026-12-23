/**
 * TrustBadgesStrip — Premium trust signal section
 *
 * 2026 overhaul:
 *  - 8 badges in a 4×2 grid (desktop) / 2×4 (mobile)
 *  - Each badge: animated glow ring on hover, neon icon box, checkmark reveal
 *  - Section header with "Trusted by 12,487+ sites" social proof
 *  - Bottom privacy statement
 *  - Full-spectrum neon top/bottom dividers
 */

import { motion } from 'motion/react';
import { CheckCircle2 } from 'lucide-react';

const BADGES = [
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
        <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
      </svg>
    ),
    label: 'SSL Secured',
    sublabel: '256-bit TLS encryption',
    detail: 'All data in transit is encrypted end-to-end',
    color: '#10b981',
    bg: 'rgba(16,185,129,0.09)',
    border: 'rgba(16,185,129,0.22)',
    hoverGlow: 'rgba(16,185,129,0.3)',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      </svg>
    ),
    label: 'Privacy-First',
    sublabel: 'No PII · 90-day reports',
    detail: 'No account, no tracking before consent; raw payloads deleted after debugging',
    color: '#6366F1',
    bg: 'rgba(99,102,241,0.09)',
    border: 'rgba(99,102,241,0.22)',
    hoverGlow: 'rgba(99,102,241,0.3)',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
      </svg>
    ),
    label: '23 Verified Signals',
    sublabel: 'Lighthouse · axe-core · SSL Labs · more',
    detail: '10 external providers + 5 in-house parsers, every audit',
    color: '#f59e0b',
    bg: 'rgba(245,158,11,0.09)',
    border: 'rgba(245,158,11,0.22)',
    hoverGlow: 'rgba(245,158,11,0.28)',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
        <line x1="1" y1="10" x2="23" y2="10"/>
      </svg>
    ),
    label: 'No Credit Card',
    sublabel: 'Free forever, no catch',
    detail: 'Full audit results — no paywall, no trial',
    color: '#a763f1',
    bg: 'rgba(167,99,241,0.09)',
    border: 'rgba(167,99,241,0.22)',
    hoverGlow: 'rgba(167,99,241,0.28)',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <path d="M12 8v4l3 3"/>
      </svg>
    ),
    label: 'Consent-first analytics',
    sublabel: 'Optional analytics only after Accept',
    detail: 'No tracking before consent, no personal data collected',
    color: '#00e5ff',
    bg: 'rgba(0,229,255,0.07)',
    border: 'rgba(0,229,255,0.2)',
    hoverGlow: 'rgba(0,229,255,0.25)',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
        <polyline points="22 4 12 14.01 9 11.01"/>
      </svg>
    ),
    label: 'Live Now',
    sublabel: 'Managed rebuild available',
    detail: 'Starter $499 · Full $1,499 — delivered within 5 business days',
    color: '#10b981',
    bg: 'rgba(16,185,129,0.09)',
    border: 'rgba(16,185,129,0.22)',
    hoverGlow: 'rgba(16,185,129,0.28)',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2L2 7l10 5 10-5-10-5z"/>
        <path d="M2 17l10 5 10-5"/>
        <path d="M2 12l10 5 10-5"/>
      </svg>
    ),
    label: 'Desktop Strategy',
    sublabel: 'Full Lighthouse suite',
    detail: 'Performance · SEO · Accessibility · Best Practices',
    color: '#f1ee63',
    bg: 'rgba(241,238,99,0.07)',
    border: 'rgba(241,238,99,0.2)',
    hoverGlow: 'rgba(241,238,99,0.22)',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
      </svg>
    ),
    label: '30-Day Guarantee',
    sublabel: '+30 pts or redo free (managed rebuild)',
    detail: 'Managed rebuild — results guaranteed, no questions',
    color: '#f87171',
    bg: 'rgba(248,113,113,0.08)',
    border: 'rgba(248,113,113,0.2)',
    hoverGlow: 'rgba(248,113,113,0.25)',
  },
] as const;

export default function TrustBadgesStrip() {
  return (
    <section
      className="relative py-16 overflow-hidden"
      style={{ background: '#06070f' }}
      aria-label="Trust and security badges"
    >
      {/* Top neon divider */}
      <div className="absolute inset-x-0 top-0 h-px pointer-events-none"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(0,229,255,0.5), rgba(99,102,241,0.7), rgba(255,0,240,0.4), transparent)', boxShadow: '0 0 16px rgba(99,102,241,0.25)' }} />
      {/* Bottom neon divider */}
      <div className="absolute inset-x-0 bottom-0 h-px pointer-events-none"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.4), rgba(0,229,255,0.3), transparent)' }} />
      {/* Ambient glow */}
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 70% 80% at 50% 50%, rgba(99,102,241,0.05) 0%, transparent 70%)' }} />

      <div className="container mx-auto max-w-6xl px-4 relative z-10">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <p className="text-[11px] font-black uppercase tracking-[0.18em] mb-3"
            style={{ color: 'rgba(148,163,184,0.6)' }}>
            Built on trust — every audit, every time
          </p>
          <div className="flex items-center justify-center gap-2">
            <CheckCircle2 size={13} style={{ color: '#10b981', filter: 'drop-shadow(0 0 6px rgba(16,185,129,0.8))' }} />
            <span className="text-sm font-semibold" style={{ color: 'rgba(148,163,184,0.72)' }}>
              Free audit · Managed rebuild live now · 30-point score-lift guarantee
            </span>
          </div>
        </motion.div>

        {/* Badge grid */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.06 } } }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-3"
        >
          {BADGES.map((badge) => (
            <motion.div
              key={badge.label}
              variants={{
                hidden: { opacity: 0, y: 18, scale: 0.93 },
                visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: 'easeOut' as const } },
              }}
              whileHover={{
                y: -6,
                boxShadow: `0 0 0 1.5px ${badge.color}50, 0 16px 48px ${badge.hoverGlow}, 0 0 60px ${badge.hoverGlow}`,
                transition: { duration: 0.22 },
              }}
              className="relative flex flex-col items-center gap-3 px-4 py-5 rounded-2xl text-center cursor-default overflow-hidden group"
              style={{
                background: badge.bg,
                border: `1.5px solid ${badge.border}`,
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                transition: 'box-shadow 0.25s ease, transform 0.25s ease',
              }}
            >
              {/* Top accent line — appears on hover */}
              <div className="absolute top-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{ background: `linear-gradient(90deg, transparent, ${badge.color}cc, transparent)`, boxShadow: `0 0 10px ${badge.color}80` }} />

              {/* Icon box */}
              <motion.div
                className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0"
                whileHover={{ scale: 1.12 }}
                transition={{ duration: 0.2 }}
                style={{
                  background: `${badge.color}15`,
                  color: badge.color,
                  border: `1.5px solid ${badge.color}30`,
                  boxShadow: `0 0 24px ${badge.color}30`,
                  filter: `drop-shadow(0 0 4px ${badge.color}40)`,
                }}
              >
                {badge.icon}
              </motion.div>

              {/* Text */}
              <div>
                <p className="text-[12px] font-black leading-tight mb-1" style={{ color: '#e2e8f0', letterSpacing: '-0.01em' }}>
                  {badge.label}
                </p>
                <p className="text-[10px] font-semibold mb-1" style={{ color: badge.color, opacity: 0.8 }}>
                  {badge.sublabel}
                </p>
                <p className="text-[9px] leading-snug" style={{ color: 'rgba(148,163,184,0.4)' }}>
                  {badge.detail}
                </p>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Privacy statement */}
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="text-center text-[10px] mt-8 leading-relaxed"
          style={{ color: 'rgba(148,163,184,0.55)', maxWidth: '60ch', margin: '2rem auto 0' }}
        >
          Your URL is analysed in real-time across 10 external providers (Google PageSpeed, axe-core, Mozilla Observatory,
          SSL Labs, Safe Browsing, W3C Validator, Website Carbon, Wappalyzer, DNS health, Wayback domain age) plus 5 in-house parsers
          (content-SEO, schema validator, robots/sitemap, image audit, internal-link graph). Reports are
          retained for 90 days if you choose to share them; raw provider payloads are stored only for verification then
          deleted. No account required. No tracking before consent.
        </motion.p>
      </div>
    </section>
  );
}
