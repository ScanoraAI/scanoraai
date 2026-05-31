/**
 * ScanoraAI — Brand Logo
 *
 * Renders a crisp inline SVG wordmark — always visible, zero network
 * dependency, no flash-of-fallback. The SVG is the single source of truth
 * for the brand mark across header, footer, OG cards, and loading screens.
 *
 * Usage:
 *   <Logo />              — icon + wordmark (default)
 *   <Logo size="sm" />    — compact variant
 *   <Logo iconOnly />     — icon/glyph only
 */

import { useId } from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  iconOnly?: boolean;
  className?: string;
}

// ── Inline SVG icon (magnifying-glass + bar-chart motif) ─────────────────────
function LogoIcon({ size }: { size: 'sm' | 'md' | 'lg' }) {
  const dim = { sm: 28, md: 36, lg: 46 }[size];
  const rx  = { sm: 7,  md: 9,  lg: 11 }[size];
  // useId produces a unique per-instance ID, preventing duplicate-ID
  // violations when both header and footer render a <Logo> on the same page.
  const uid = useId().replace(/:/g, '') + '-lg-g';

  return (
    <svg
      width={dim}
      height={dim}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ flexShrink: 0, display: 'block' }}
    >
      <defs>
        <linearGradient id={uid} x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%"   stopColor="#6366F1" />
          <stop offset="100%" stopColor="#a763f1" />
        </linearGradient>
      </defs>

      {/* Rounded square background */}
      <rect width="36" height="36" rx={rx} fill={`url(#${uid})`} />

      {/* Magnifying glass */}
      <circle cx="15" cy="15" r="6.5" stroke="white" strokeWidth="2.2" />
      <line x1="19.6" y1="19.6" x2="24" y2="24" stroke="white" strokeWidth="2.4" strokeLinecap="round" />

      {/* Mini bar-chart inside the glass */}
      <rect x="12" y="16" width="2" height="3" rx="0.6" fill="white" opacity="0.9" />
      <rect x="14.5" y="14" width="2" height="5" rx="0.6" fill="white" opacity="0.9" />
      <rect x="17" y="15" width="2" height="4" rx="0.6" fill="white" opacity="0.9" />
    </svg>
  );
}

// ── Wordmark text ─────────────────────────────────────────────────────────────
function Wordmark({ size }: { size: 'sm' | 'md' | 'lg' }) {
  const fs   = { sm: '1.15rem', md: '1.45rem', lg: '1.8rem' }[size];
  const fw   = '800';
  const ls   = '-0.035em';

  return (
    <span
      style={{
        fontSize: fs,
        fontWeight: fw,
        letterSpacing: ls,
        lineHeight: 1,
        color: 'inherit',
        userSelect: 'none',
        whiteSpace: 'nowrap',
      }}
    >
      Scanora
      <span style={{ color: '#a763f1' }}>AI</span>
    </span>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────
export default function Logo({ size = 'md', iconOnly = false, className = '' }: LogoProps) {
  const gap = { sm: '8px', md: '10px', lg: '12px' }[size];

  return (
    <span
      className={`inline-flex items-center select-none ${className}`}
      style={{ gap }}
      aria-label="Scanora AI"
    >
      <LogoIcon size={size} />
      {!iconOnly && <Wordmark size={size} />}
    </span>
  );
}

// Named export for places that need the SVG directly (e.g. loading screens)
export { LogoIcon as LogoFallback };
