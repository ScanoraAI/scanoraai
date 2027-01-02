/**
 * HeroComponents — self-contained sub-components used by the homepage.
 *
 * Extracted from index.tsx to reduce its parse budget. Contains:
 *  - TESTIMONIALS data + TestimonialCard
 *  - Avatar
 *  - FixCard + FixCardData
 *  - AuditPreviewPanel (animated before/after demo)
 *  - ScoreRing
 */

import { useState, useRef, useEffect } from 'react';
import { motion, useInView, AnimatePresence } from 'motion/react';
import { Clock, TrendingUp, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { engineConfig } from '@/lib/engine-config';

import { TESTIMONIALS } from './testimonialsData';
export { TESTIMONIALS };

// ─── Avatar ───────────────────────────────────────────────────────────────────
const AVATAR_COLORS: Record<string, { from: string; to: string }> = {
  MT: { from: '#6366F1', to: '#818cf8' },
  PS: { from: '#a763f1', to: '#c084fc' },
  JO: { from: '#f59e0b', to: '#fbbf24' },
  SR: { from: '#0ea5e9', to: '#67e8f9' },
  DK: { from: '#10b981', to: '#34d399' },
  AM: { from: '#c084fc', to: '#e879f9' },
};

export function Avatar({ initials, avatarBg, accent }: { initials: string; avatarBg: string; accent: string }) {
  const colors = AVATAR_COLORS[initials];
  const patternSeed = initials.charCodeAt(0) + initials.charCodeAt(1);
  const angle = (patternSeed * 37) % 360;
  return (
    <div
      className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold text-white relative overflow-hidden"
      style={{
        background: colors ? `linear-gradient(${angle}deg, ${colors.from}, ${colors.to})` : avatarBg,
        boxShadow: `0 0 0 2px rgba(255,255,255,0.08), 0 0 16px ${accent}40`,
      }}
    >
      <div className="absolute inset-0 rounded-full" style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, transparent 60%)' }} />
      <div className="absolute inset-0 rounded-full" style={{ border: '1.5px solid rgba(255,255,255,0.22)' }} />
      <span className="relative z-10 tracking-wide">{initials}</span>
    </div>
  );
}

// ─── TestimonialCard ──────────────────────────────────────────────────────────
export function TestimonialCard({ t }: { t: typeof TESTIMONIALS[number] }) {
  const [hovered, setHovered] = useState(false);
  const scoreBarRef = useRef<HTMLDivElement>(null);
  const scoreInView = useInView(scoreBarRef, { once: true });

  return (
    <div
      className="rounded-3xl border flex flex-col gap-0 relative h-full overflow-hidden cursor-default"
      style={{
        background: `linear-gradient(145deg, ${t.accentBg} 0%, rgba(3,4,12,0.99) 100%)`,
        borderColor: hovered ? t.accent + '55' : t.accentBorder,
        boxShadow: hovered
          ? `0 0 120px ${t.accent}22, 0 0 60px ${t.accent}12, 0 28px 80px rgba(0,0,0,0.7)`
          : `0 8px 40px rgba(0,0,0,0.5)`,
        transform: hovered ? 'translateY(-8px)' : 'translateY(0)',
        transition: 'transform 0.28s cubic-bezier(0.22,1,0.36,1), box-shadow 0.28s ease, border-color 0.28s ease',
        backdropFilter: 'blur(32px)',
        WebkitBackdropFilter: 'blur(32px)',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="h-0.5 w-full" style={{ background: `linear-gradient(90deg, ${t.accent}cc, ${t.accent}60, transparent)`, boxShadow: hovered ? `0 0 16px ${t.accent}80` : 'none', transition: 'box-shadow 0.3s ease' }} />
      <div className="p-5 flex flex-col gap-4 flex-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-0.5">
            {Array.from({ length: t.stars }).map((_, s) => (
              <svg key={s} width="12" height="12" viewBox="0 0 24 24" fill={t.accent} style={{ filter: `drop-shadow(0 0 2px ${t.accent}40)` }}>
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full" style={{ background: `${t.platformColor}18`, color: t.platformColor === '#000000' ? '#94a3b8' : t.platformColor, border: `1px solid ${t.platformColor === '#000000' ? 'rgba(255,255,255,0.1)' : t.platformColor + '35'}` }}>
              {t.platform}
            </span>
          </div>
        </div>

        <div ref={scoreBarRef} className="rounded-2xl p-3 relative overflow-hidden" style={{ background: 'rgba(0,0,0,0.4)', border: `1px solid ${t.accent}20` }}>
          <div className="flex items-center gap-2 mb-2.5">
            <div className="flex flex-col items-center gap-0.5 flex-shrink-0 w-8">
              <span className="text-[13px] font-black tabular-nums leading-none" style={{ color: '#f87171', textShadow: '0 0 6px rgba(248,113,113,0.3)' }}>{t.beforeScore}</span>
              <span className="text-[8px] font-semibold uppercase tracking-wider" style={{ color: 'rgba(248,113,113,0.5)' }}>before</span>
            </div>
            <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
              <motion.div initial={{ width: 0 }} animate={scoreInView ? { width: `${t.beforeScore}%` } : { width: 0 }} transition={{ duration: 0.9, ease: 'easeOut' as const, delay: 0.1 }} className="h-full rounded-full" style={{ background: 'linear-gradient(90deg, rgba(248,113,113,0.7), rgba(248,113,113,0.4))' }} />
            </div>
            <svg width="14" height="10" viewBox="0 0 14 10" fill="none" className="flex-shrink-0">
              <path d="M1 5h12M8 1l4 4-4 4" stroke={t.accent} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
              <motion.div initial={{ width: 0 }} animate={scoreInView ? { width: `${t.afterScore}%` } : { width: 0 }} transition={{ duration: 1.1, ease: 'easeOut' as const, delay: 0.4 }} className="h-full rounded-full" style={{ background: `linear-gradient(90deg, ${t.accent}, ${t.accent}80)`, boxShadow: `0 0 4px ${t.accent}30` }} />
            </div>
            <div className="flex flex-col items-center gap-0.5 flex-shrink-0 w-8">
              <span className="text-[13px] font-black tabular-nums leading-none" style={{ color: t.accent, textShadow: `0 0 6px ${t.accent}40` }}>{t.afterScore}</span>
              <span className="text-[8px] font-semibold uppercase tracking-wider" style={{ color: `${t.accent}60` }}>after</span>
            </div>
          </div>
          <div className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl" style={{ background: `${t.resultColor}10`, border: `1px solid ${t.resultColor}25` }}>
            <span className="text-[10px]">{t.metricIcon}</span>
            <span className="text-[11px] font-black" style={{ color: t.resultColor, textShadow: `0 0 6px ${t.resultColor}30` }}>{t.result}</span>
          </div>
        </div>

        <div className="absolute top-16 right-4 text-6xl leading-none select-none pointer-events-none" style={{ color: t.accent, opacity: 0.06, fontFamily: 'Georgia, serif', lineHeight: 1 }}>&ldquo;</div>

        <p className="text-sm leading-relaxed flex-1" style={{ color: 'rgba(203,213,225,0.82)' }}>
          {t.quote.split(t.highlight).map((part: string, idx: number, arr: string[]) =>
            idx < arr.length - 1 ? (
              <span key={idx}>{part}<span className="font-bold" style={{ color: t.accent, textShadow: `0 0 5px ${t.accent}28` }}>{t.highlight}</span></span>
            ) : (
              <span key={idx}>{part}</span>
            )
          )}
        </p>

        <div className="flex items-center gap-3 pt-3 border-t" style={{ borderColor: `${t.accent}18` }}>
          <Avatar initials={t.initials} avatarBg={t.avatarBg} accent={t.accent} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-black text-foreground leading-tight" style={{ letterSpacing: '-0.01em' }}>{t.name}</p>
            </div>
            <p className="text-[11px] leading-tight" style={{ color: '#94a3b8' }}>{t.role}</p>
            <p className="text-[10px] italic" style={{ color: 'rgba(148,163,184,0.45)' }}>{t.company}</p>
          </div>
          {/* Illustrative badge — always visible, honest disclosure */}
          <div className="flex-shrink-0 px-2 py-1 rounded-lg text-[8px] font-black uppercase tracking-wider"
            style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.25)', color: 'rgba(251,191,36,0.7)' }}>
            Illustrative
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── FixCard ──────────────────────────────────────────────────────────────────
export interface FixCardData {
  category: string;
  title: string;
  time: string;
  gain: string;
  difficulty: string;
  accent: string;
  code: string;
  instruction: string;
  impact: string;
}

export function FixCard({ fix }: { fix: FixCardData }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(fix.code).then(() => {
      setCopied(true);
      toast.success('Code copied to clipboard!', {
        description: `${fix.title} — paste it into your HTML`,
        duration: 2500,
        icon: '⎘',
      });
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {
      toast.error('Copy failed — please select and copy manually.');
    });
  }

  return (
    <div
      className="bx-card bx-card-topline flex flex-col h-full cursor-default"
      style={{
        '--bx-line-color': `${fix.accent}cc`,
        borderColor: expanded ? `${fix.accent}70` : undefined,
      } as React.CSSProperties}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--bx-mx', `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty('--bx-my', `${e.clientY - r.top}px`);
      }}
    >
      <div
        className="absolute -top-10 -right-10 w-32 h-32 rounded-full pointer-events-none"
        style={{ background: `radial-gradient(circle, ${fix.accent}24 0%, transparent 70%)` }}
      />
      <div className="p-5 flex flex-col gap-3.5 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-[10px] font-extrabold uppercase tracking-[0.14em] px-2.5 py-1 rounded-full"
            style={{
              background: `${fix.accent}18`,
              color: fix.accent,
              border: `1px solid ${fix.accent}45`,
            }}
          >
            {fix.category}
          </span>
          <span
            className="text-[10px] font-semibold uppercase tracking-[0.08em] px-2.5 py-1 rounded-full"
            style={{
              background: 'rgba(255,255,255,0.05)',
              color: '#cbd5e1',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            {fix.difficulty}
          </span>
        </div>

        <h3
          className="bx-display-tight text-[1.85rem] leading-[0.95]"
          style={{ color: '#f8fafc' }}
        >
          {fix.title}
        </h3>

        <p className="text-sm leading-relaxed flex-1" style={{ color: '#a5b4cf' }}>
          {fix.instruction}
        </p>

        <div className="flex items-center gap-2 flex-wrap">
          <span
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
            style={{
              background: 'rgba(255,255,255,0.05)',
              color: '#cbd5e1',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <Clock size={11} /> {fix.time}
          </span>
          <span
            className="inline-flex items-center gap-1.5 text-xs font-extrabold px-2.5 py-1 rounded-full tabular-nums"
            style={{
              background: `${fix.accent}1a`,
              color: fix.accent,
              border: `1px solid ${fix.accent}48`,
              boxShadow: `0 0 14px ${fix.accent}22`,
            }}
          >
            <TrendingUp size={11} /> {fix.gain}
          </span>
        </div>

        <p className="text-xs font-semibold" style={{ color: '#cbd5e1' }}>
          <span style={{ color: fix.accent }}>→</span> {fix.impact}
        </p>

        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          className="min-h-[44px] w-full flex items-center justify-center gap-2 rounded-full text-xs font-bold uppercase tracking-[0.08em] transition-colors mt-1 cursor-pointer"
          style={{
            color: expanded ? '#05070f' : '#e2e8f0',
            background: expanded ? fix.accent : 'rgba(255,255,255,0.05)',
            border: `1px solid ${expanded ? fix.accent : 'rgba(148,163,184,0.22)'}`,
          }}
        >
          {expanded ? 'Hide Code Snippet' : 'View Copy-Paste Code'}
        </button>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' as const }}
              className="overflow-hidden"
            >
              <div
                className="relative rounded-2xl overflow-hidden mt-1"
                style={{ background: '#03050c', border: `1px solid ${fix.accent}35` }}
              >
                <div
                  className="flex items-center justify-between px-3 py-2 border-b"
                  style={{ borderColor: `${fix.accent}22`, background: 'rgba(255,255,255,0.03)' }}
                >
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider" style={{ color: fix.accent }}>
                    {fix.category === 'UX' ? 'CSS' : 'HTML'}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 text-xs font-bold px-3 min-h-[34px] rounded-full transition-colors cursor-pointer"
                    style={{
                      background: copied ? `${fix.accent}28` : 'rgba(255,255,255,0.08)',
                      color: copied ? fix.accent : '#e2e8f0',
                      border: `1px solid ${copied ? fix.accent + '66' : 'rgba(255,255,255,0.16)'}`,
                    }}
                  >
                    {copied ? <><Check size={12} /> Copied!</> : <><Copy size={12} /> Copy</>}
                  </button>
                </div>
                <pre
                  className="p-3.5 text-[11px] font-mono leading-relaxed overflow-x-auto"
                  style={{ color: '#dbeafe', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
                >
                  {fix.code}
                </pre>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── AuditPreviewPanel ────────────────────────────────────────────────────────
const AUDIT_PHASES = [
  { id: 'before', label: 'Before Scanora', duration: 2800 },
  { id: 'scanning', label: 'AI Scanning…', duration: 2400 },
  { id: 'after', label: 'After Scanora', duration: 3200 },
] as const;

type AuditPhase = typeof AUDIT_PHASES[number]['id'];

const ISSUES = [
  { label: 'No meta description', sev: 'HIGH', color: '#f87171' },
  { label: 'LCP 6.2 s — render blocked', sev: 'HIGH', color: '#fb923c' },
  { label: 'Images uncompressed', sev: 'MED', color: '#fbbf24' },
  { label: 'Missing schema markup', sev: 'LOW', color: '#facc15' },
  { label: 'Missing alt text (8)', sev: 'MED', color: '#fb923c' },
];

const FIXES = [
  { label: 'Meta description injected', tag: 'SEO', color: '#34d399' },
  { label: 'Images compressed 74%', tag: 'PERF', color: '#22d3ee' },
  { label: 'Schema JSON-LD added', tag: 'SEO', color: '#818cf8' },
  { label: 'LCP optimised → 1.4 s', tag: 'CWV', color: '#34d399' },
  { label: 'Alt text generated (8)', tag: 'A11Y', color: '#22d3ee' },
];

function ScoreRing({ score, color, label }: { score: number; color: string; label: string }) {
  const r = 24;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative w-[64px] h-[64px]">
        <svg width="64" height="64" viewBox="0 0 64 64" className="block">
          <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(148,163,184,0.14)" strokeWidth="5" />
          <circle
            cx="32"
            cy="32"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="5"
            strokeDasharray={`${dash} ${circ}`}
            strokeLinecap="round"
            transform="rotate(-90 32 32)"
            style={{ transition: 'stroke-dasharray 0.9s cubic-bezier(0.22,1,0.36,1)', filter: `drop-shadow(0 0 6px ${color}88)` }}
          />
        </svg>
        <span
          className="absolute inset-0 flex items-center justify-center font-bold tabular-nums"
          style={{
            fontFamily: '"Sofia Sans Extra Condensed", ui-sans-serif, sans-serif',
            fontSize: '1.55rem',
            lineHeight: 1,
            color: '#f8fafc',
          }}
        >
          {score}
        </span>
      </div>
      <span style={{ fontSize: 10, color: '#94a3b8', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
        {label}
      </span>
    </div>
  );
}

export function AuditPreviewPanel() {
  const [phase, setPhase] = useState<AuditPhase>('before');
  const [scanPct, setScanPct] = useState(0);
  const [visibleFixes, setVisibleFixes] = useState(0);
  const [loopKey, setLoopKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const delay = (ms: number) => new Promise<void>(res => setTimeout(res, ms));
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setPhase('after');
      setVisibleFixes(FIXES.length);
      return;
    }

    async function run() {
      while (!cancelled) {
        setPhase('before'); setScanPct(0); setVisibleFixes(0);
        await delay(2800);
        if (cancelled) break;
        setPhase('scanning');
        for (let i = 0; i <= 100; i += 4) {
          if (cancelled) break;
          setScanPct(i);
          await delay(60);
        }
        if (cancelled) break;
        await delay(350);
        setPhase('after');
        for (let i = 1; i <= FIXES.length; i++) {
          if (cancelled) break;
          setVisibleFixes(i);
          await delay(320);
        }
        if (cancelled) break;
        await delay(2800);
        setLoopKey(k => k + 1);
      }
    }

    run();
    return () => { cancelled = true; };
  }, []);

  const isBefore = phase === 'before' || phase === 'scanning';
  const isScanning = phase === 'scanning';
  const overallScore = isBefore ? 52 : 97;
  const overallColor = isBefore ? '#f87171' : '#34d399';

  return (
    <figure
      role="group"
      aria-label="Animated demonstration: an example before-and-after audit. The scores are illustrative, not measured from your site."
      className="flex flex-col gap-3 m-0 w-full min-w-0"
    >
      <div
        aria-hidden="true"
        className="relative flex flex-col overflow-hidden rounded-[26px]"
        style={{
          minHeight: 500,
          border: '1px solid rgba(124,140,255,0.42)',
          background:
            'radial-gradient(ellipse 90% 50% at 50% 0%, rgba(91,115,255,0.22) 0%, transparent 65%), linear-gradient(165deg, rgba(11,16,34,0.97) 0%, rgba(5,8,18,0.99) 100%)',
          boxShadow:
            '0 32px 100px rgba(0,0,0,0.72), 0 0 0 1px rgba(34,211,238,0.12), 0 0 70px rgba(91,115,255,0.2)',
        }}
      >
        {/* Top electric hairline */}
        <div
          className="absolute top-0 left-0 right-0 h-[2px] pointer-events-none"
          style={{
            background: 'linear-gradient(90deg, transparent, #5b73ff, #22d3ee, transparent)',
          }}
        />

        {/* Subtle animated scan beam */}
        {isScanning && <div className="bx-scan-beam" style={{ zIndex: 25 }} />}

        {/* Browser chrome row — inline disclosure pill never obscures scores */}
        <div
          className="flex items-center gap-2 px-4 py-3 border-b"
          style={{ background: 'rgba(7,10,22,0.9)', borderColor: 'rgba(124,140,255,0.18)' }}
        >
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#ff5f57' }} />
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#febc2e' }} />
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#28c840' }} />
          </div>

          <span
            className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold tracking-[0.12em] uppercase whitespace-nowrap flex-shrink-0"
            style={{
              background: 'rgba(245,158,11,0.18)',
              border: '1px solid rgba(245,158,11,0.5)',
              color: '#fcd34d',
            }}
          >
            Simulated Example
          </span>

          <div
            className="flex-1 min-w-0 px-3 py-1 rounded-full text-[11px] font-mono truncate text-center"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: '#94a3b8',
            }}
          >
            example.com
          </div>

          <span
            className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold tracking-[0.08em] uppercase whitespace-nowrap flex-shrink-0"
            style={{
              background: isScanning ? 'rgba(91,115,255,0.22)' : isBefore ? 'rgba(239,68,68,0.16)' : 'rgba(16,185,129,0.16)',
              color: isScanning ? '#a5b4fc' : isBefore ? '#fca5a5' : '#6ee7b7',
              border: `1px solid ${isScanning ? 'rgba(91,115,255,0.5)' : isBefore ? 'rgba(239,68,68,0.38)' : 'rgba(16,185,129,0.38)'}`,
            }}
          >
            {isScanning ? 'Scanning' : isBefore ? 'Issues' : 'Fixed'}
          </span>
        </div>

        {/* Big Overall Score Banner */}
        <div
          className="px-5 py-4 flex items-center justify-between gap-4 border-b"
          style={{ borderColor: 'rgba(124,140,255,0.14)', background: 'rgba(9,13,28,0.65)' }}
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: '#94a3b8' }}>
              {isBefore ? 'Sample Baseline Score' : 'Sample Post-Fix Score'}
            </p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span
                className="font-bold tabular-nums leading-none"
                style={{
                  fontFamily: '"Sofia Sans Extra Condensed", ui-sans-serif, sans-serif',
                  fontSize: '3.6rem',
                  color: overallColor,
                  textShadow: `0 0 28px ${overallColor}55`,
                  transition: 'color 0.5s ease',
                }}
              >
                {overallScore}
              </span>
              <span className="text-sm font-semibold" style={{ color: '#64748b' }}>/ 100</span>
            </div>
          </div>

          <div className="flex-1 max-w-[190px] space-y-2">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
              <span style={{ color: '#94a3b8' }}>Health index</span>
              <span style={{ color: overallColor }}>{isBefore ? 'Needs work' : 'Grade A'}</span>
            </div>
            <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
              <div
                className="h-full rounded-full"
                style={{
                  width: `${overallScore}%`,
                  background: isBefore
                    ? 'linear-gradient(90deg, #ef4444, #f97316)'
                    : 'linear-gradient(90deg, #5b73ff, #22d3ee, #10b981)',
                  boxShadow: `0 0 14px ${overallColor}80`,
                  transition: 'width 0.9s cubic-bezier(0.22,1,0.36,1)',
                }}
              />
            </div>
            <p className="text-[10px]" style={{ color: '#7b8ba8' }}>
              {isBefore ? 'median of up to 5 runs · sample demo' : 'Illustrative improvement'}
            </p>
          </div>
        </div>

        {/* 4 Category Score Rings */}
        <div
          className="grid grid-cols-4 gap-2 px-4 py-4 border-b"
          style={{ background: 'rgba(8,12,26,0.72)', borderColor: 'rgba(124,140,255,0.12)' }}
        >
          <ScoreRing score={isBefore ? 42 : 97} color={isBefore ? '#f87171' : '#34d399'} label="Perf" />
          <ScoreRing score={isBefore ? 61 : 98} color={isBefore ? '#fb923c' : '#22d3ee'} label="SEO" />
          <ScoreRing score={isBefore ? 55 : 96} color={isBefore ? '#fbbf24' : '#818cf8'} label="A11y" />
          <ScoreRing score={isBefore ? 48 : 99} color={isBefore ? '#f87171' : '#34d399'} label="UX" />
        </div>

        {/* Diagnostic Feed */}
        <div className="flex-1 overflow-hidden relative px-4 py-4">
          {isScanning && (
            <div
              className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 px-6"
              style={{ background: 'rgba(5,8,18,0.9)', backdropFilter: 'blur(4px)' }}
            >
              <span className="bx-eyebrow bx-eyebrow-cyan">Running 18 Signal Checks</span>
              <div className="w-full max-w-[260px] h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${scanPct}%`,
                    background: 'linear-gradient(90deg, #5b73ff, #22d3ee)',
                    boxShadow: '0 0 18px rgba(34,211,238,0.75)',
                    transition: 'width 0.06s linear',
                  }}
                />
              </div>
              <div className="text-xs font-mono font-bold tabular-nums" style={{ color: '#cbd5e1' }}>
                {scanPct}% complete · sample animation
              </div>
            </div>
          )}

          <div className="flex items-center justify-between mb-3 px-1">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: '#94a3b8' }}>
              {isBefore ? 'Sample Issues Detected' : 'Sample Ranked Fixes'}
            </span>
            <span className="text-[10px] font-mono" style={{ color: '#64748b' }}>
              {isBefore ? '5 items' : `${visibleFixes}/${FIXES.length} shown`}
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {(isBefore ? ISSUES : FIXES).map((item, i) => {
              const visible = isBefore ? true : i < visibleFixes;
              return (
                <motion.div
                  key={`${loopKey}-${phase}-${i}`}
                  initial={{ opacity: 0, x: isBefore ? 0 : -8 }}
                  animate={{ opacity: visible ? 1 : 0.15, x: 0 }}
                  transition={{ duration: 0.28, delay: isBefore ? i * 0.05 : 0 }}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl"
                  style={{
                    background: isBefore ? 'rgba(239,68,68,0.08)' : 'rgba(16,185,129,0.08)',
                    border: `1px solid ${isBefore ? 'rgba(248,113,113,0.22)' : 'rgba(52,211,153,0.22)'}`,
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ background: item.color, boxShadow: `0 0 8px ${item.color}` }}
                  />
                  <span className="text-xs sm:text-[13px] font-medium truncate" style={{ color: '#e2e8f0' }}>
                    {item.label}
                  </span>
                  <span
                    className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 tracking-wider"
                    style={{
                      background: `${item.color}1c`,
                      color: item.color,
                    }}
                  >
                    {'sev' in item ? item.sev : item.tag}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Footer note */}
        <div
          className="px-4 py-2.5 border-t flex items-center justify-between gap-2"
          style={{
            borderColor: 'rgba(124,140,255,0.14)',
            background: 'rgba(245,158,11,0.06)',
          }}
        >
          <span className="text-[10px] font-bold font-mono" style={{ color: '#fcd34d' }}>
            Simulated sample · not your site
          </span>
          <span className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: isBefore ? '#fca5a5' : '#6ee7b7' }}>
            {isBefore ? '5 sample issues' : '5 sample fixes'}
          </span>
        </div>
      </div>

      <figcaption className="text-xs leading-relaxed text-center px-2" style={{ color: '#94a3b8' }}>
        <strong style={{ color: '#fcd34d' }}>Simulated example — not your site.</strong>{' '}
        Illustrative demo using sample data. Paste any URL to run a live audit.
      </figcaption>
    </figure>
  );
}

// ─── ScanProgressDemo ─────────────────────────────────────────────────────────
// Subtle animated "scan in progress" widget shown below the hero CTA.
// Loops indefinitely to give idle visitors a sense of the engine's depth.

const SCAN_PHASES_DEMO = [
  { label: 'Connecting to PageSpeed Insights API…',  color: '#4285F4', pct: 8  },
  { label: 'Running Lighthouse (run 1/5)…',          color: '#34A853', pct: 18 },
  { label: 'Running Lighthouse (run 2/5)…',          color: '#34A853', pct: 28 },
  { label: 'Fetching CrUX real-user field data…',    color: '#00e5ff', pct: 36 },
  { label: 'Checking TLS certificate chain…',        color: '#10b981', pct: 44 },
  { label: 'Running axe-core WCAG 2.1 AA scan…',    color: '#ec4899', pct: 52 },
  { label: 'Probing security headers (Observatory)…',color: '#f59e0b', pct: 60 },
  { label: 'Validating HTML (W3C)…',                 color: '#a763f1', pct: 66 },
  { label: 'Checking Google Safe Browsing…',         color: '#ef4444', pct: 72 },
  { label: 'Detecting tech stack (Wappalyzer)…',     color: '#6366F1', pct: 78 },
  { label: 'Analysing Core Web Vitals (LCP/CLS/INP)…',color: '#00e5ff', pct: 84 },
  { label: 'Scoring carbon footprint…',              color: '#22c55e', pct: 89 },
  { label: 'Running Lighthouse (run 5/5)…',          color: '#34A853', pct: 93 },
  { label: 'Generating AI-ranked fix list…',         color: '#f59e0b', pct: 97 },
  { label: `Audit complete — ${engineConfig.signalCount} sources checked ✓`,  color: '#10b981', pct: 100 },
];

export function ScanProgressDemo() {
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    // Advance phase every 1.4 s, then pause 2 s at 100% before restarting
    const advance = () => {
      setPhaseIdx((i) => {
        if (i >= SCAN_PHASES_DEMO.length - 1) {
          // Hold at 100% for 2 s then restart
          setTimeout(() => {
            setVisible(false);
            setTimeout(() => { setPhaseIdx(0); setVisible(true); }, 400);
          }, 2000);
          return i;
        }
        return i + 1;
      });
    };
    const id = setInterval(advance, 1400);
    return () => clearInterval(id);
  }, []);

  const phase = SCAN_PHASES_DEMO[phaseIdx]!;

  return (
    <AnimatePresence mode="wait">
      {visible && (
        <motion.div
          key="scan-demo"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.35, ease: 'easeOut' as const }}
          className="mt-5 rounded-xl overflow-hidden"
          style={{
            background: 'rgba(4,5,16,0.85)',
            border: '1px solid rgba(99,102,241,0.18)',
            backdropFilter: 'blur(12px)',
          }}
        >
          {/* Top bar — fake browser chrome */}
          <div className="flex items-center gap-1.5 px-3 py-2 border-b" style={{ borderColor: 'rgba(255,255,255,0.05)', background: 'rgba(0,0,0,0.3)' }}>
            <span className="w-2 h-2 rounded-full" style={{ background: '#f87171' }} />
            <span className="w-2 h-2 rounded-full" style={{ background: '#fbbf24' }} />
            <span className="w-2 h-2 rounded-full" style={{ background: '#4ade80' }} />
            <span className="ml-2 text-[9px] font-mono" style={{ color: 'rgba(148,163,184,0.35)' }}>scanoraai.com/audit-results</span>
            <span className="ml-auto text-[9px] font-semibold px-1.5 py-0.5 rounded-full animate-pulse"
              style={{ background: 'rgba(0,229,255,0.1)', color: '#67e8f9', border: '1px solid rgba(0,229,255,0.2)' }}>
              ● LIVE
            </span>
          </div>

          {/* Phase label */}
          <div className="px-3 pt-2.5 pb-1">
            <AnimatePresence mode="wait">
              <motion.p
                key={phaseIdx}
                initial={{ opacity: 0, x: 6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                transition={{ duration: 0.25 }}
                className="text-[11px] font-semibold mb-2"
                style={{ color: phase.color }}
              >
                {phase.label}
              </motion.p>
            </AnimatePresence>

            {/* Progress bar */}
            <div className="relative h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
              <motion.div
                className="absolute inset-y-0 left-0 rounded-full"
                animate={{ width: `${phase.pct}%` }}
                transition={{ duration: 0.9, ease: 'easeOut' as const }}
                style={{
                  background: `linear-gradient(90deg, ${phase.color}99, ${phase.color})`,
                  boxShadow: `0 0 8px ${phase.color}60`,
                }}
              />
            </div>

            {/* Source chips — all 18 verified sources */}
            <div className="mt-2 mb-2.5 flex items-center gap-1 flex-wrap">
              {[
                ['PSI ×5', '#34A853', 0],
                ['CrUX', '#00e5ff', 1],
                ['axe-core', '#ec4899', 2],
                ['SSL Labs', '#10b981', 3],
                ['Observatory', '#f59e0b', 4],
                ['W3C', '#a763f1', 5],
                ['Safe Browsing', '#ef4444', 6],
                ['Wappalyzer', '#6366F1', 7],
                ['Carbon', '#22c55e', 8],
                ['TLS Chain', '#10b981', 9],
                ['DNS Health', '#00e5ff', 10],
                ['Wayback', '#f59e0b', 11],
                ['HTTP Probe', '#818cf8', 12],
                ['Meta Extract', '#34A853', 13],
                ['LCP Element', '#ec4899', 8],
                ['JS Shell', '#f97316', 9],
                ['Link Graph', '#a763f1', 10],
                ['Image Audit', '#22c55e', 11],
                ['CDN Detect', '#00e5ff', 11],
                ['Cookie Sec', '#f59e0b', 12],
                ['Link Check', '#ef4444', 12],
                ['Exposed Files', '#a763f1', 13],
                ['Mixed Content', '#ec4899', 13],
              ].map(([src, color, threshold]) => {
                const active = phaseIdx > (threshold as number);
                return (
                  <motion.span
                    key={src as string}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: active ? 1 : 0.18 }}
                    transition={{ duration: 0.4 }}
                    className="text-[8px] font-mono px-1.5 py-0.5 rounded"
                    style={{
                      background: active ? `${color as string}18` : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${active ? `${color as string}40` : 'rgba(255,255,255,0.06)'}`,
                      color: active ? color as string : 'rgba(148,163,184,0.25)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {active ? '✓ ' : ''}{src as string}
                  </motion.span>
                );
              })}
              <span className="text-[8px] font-bold ml-0.5" style={{ color: 'rgba(16,185,129,0.6)' }}>= {engineConfig.signalCount} sources</span>
            </div>
          </div>

          {/* Footer note */}
          <div className="px-3 py-1.5 border-t" style={{ borderColor: 'rgba(255,255,255,0.04)', background: 'rgba(0,0,0,0.2)' }}>
            <p className="text-[9px]" style={{ color: 'rgba(148,163,184,0.3)' }}>
              Animated demo · paste your URL above to run a real audit
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
