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
      className="rounded-2xl border flex flex-col h-full relative overflow-hidden cursor-default"
      style={{
        background: 'linear-gradient(145deg, rgba(4,5,16,0.99) 0%, rgba(6,7,20,0.97) 100%)',
        backdropFilter: 'blur(32px)',
        WebkitBackdropFilter: 'blur(32px)',
        borderColor: expanded ? `${fix.accent}55` : `${fix.accent}28`,
        boxShadow: expanded
          ? `0 24px 80px rgba(0,0,0,0.6), 0 0 60px ${fix.accent}20, 0 0 30px ${fix.accent}10`
          : `0 4px 24px rgba(0,0,0,0.4), 0 0 20px ${fix.accent}08`,
        transition: 'border-color 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease',
      }}
      onMouseEnter={(e) => {
        if (!expanded) {
          (e.currentTarget as HTMLElement).style.borderColor = `${fix.accent}50`;
          (e.currentTarget as HTMLElement).style.transform = 'translateY(-4px)';
          (e.currentTarget as HTMLElement).style.boxShadow = `0 16px 60px rgba(0,0,0,0.5), 0 0 40px ${fix.accent}18`;
        }
      }}
      onMouseLeave={(e) => {
        if (!expanded) {
          (e.currentTarget as HTMLElement).style.borderColor = `${fix.accent}28`;
          (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
          (e.currentTarget as HTMLElement).style.boxShadow = `0 4px 24px rgba(0,0,0,0.4), 0 0 20px ${fix.accent}08`;
        }
      }}
    >
      <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: `linear-gradient(90deg, transparent, ${fix.accent}cc, transparent)`, boxShadow: `0 0 10px ${fix.accent}60` }} />
      <div className="absolute top-0 right-0 w-28 h-28 rounded-full pointer-events-none" style={{ background: `radial-gradient(circle, ${fix.accent}12 0%, transparent 70%)`, transform: 'translate(30%, -30%)' }} />
      <div className="p-5 flex flex-col gap-3 flex-1">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[9px] font-black uppercase tracking-[0.15em] px-2.5 py-1 rounded-full" style={{ background: `${fix.accent}14`, color: fix.accent, border: `1px solid ${fix.accent}35`, boxShadow: `0 0 10px ${fix.accent}20` }}>{fix.category}</span>
          <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.04)', color: 'rgba(148,163,184,0.5)', border: '1px solid rgba(255,255,255,0.06)' }}>{fix.difficulty}</span>
        </div>
        <h3 className="text-sm font-black leading-snug" style={{ color: '#f1f5f9', letterSpacing: '-0.015em' }}>{fix.title}</h3>
        <p className="text-[11px] leading-relaxed flex-1" style={{ color: 'rgba(148,163,184,0.65)' }}>{fix.instruction}</p>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg" style={{ background: 'rgba(255,255,255,0.04)', color: 'rgba(148,163,184,0.6)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <Clock size={9} /> {fix.time}
          </span>
          <span className="flex items-center gap-1 text-[10px] font-black px-2 py-1 rounded-lg" style={{ background: `${fix.accent}14`, color: fix.accent, border: `1px solid ${fix.accent}35`, boxShadow: `0 0 12px ${fix.accent}25` }}>
            <TrendingUp size={9} /> {fix.gain}
          </span>
        </div>
        <p className="text-[10px] font-bold" style={{ color: `${fix.accent}cc`, textShadow: `0 0 8px ${fix.accent}40` }}>→ {fix.impact}</p>
        <button onClick={() => setExpanded(!expanded)} className="flex items-center gap-1.5 text-[11px] font-black transition-colors mt-1" style={{ color: expanded ? fix.accent : 'rgba(148,163,184,0.45)' }}>
          {expanded ? '▲ Hide code' : '▼ Show copy-paste code'}
        </button>
        <AnimatePresence>
          {expanded && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.25, ease: 'easeOut' as const }} className="overflow-hidden">
              <div className="relative rounded-xl overflow-hidden mt-1" style={{ background: 'rgba(0,0,0,0.75)', border: `1px solid ${fix.accent}28` }}>
                <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: `${fix.accent}18`, background: 'rgba(0,0,0,0.5)' }}>
                  <span className="text-[9px] font-mono font-black" style={{ color: `${fix.accent}80` }}>{fix.category === 'UX' ? 'CSS' : 'HTML'}</span>
                  <button onClick={handleCopy}
                    className="flex items-center gap-1.5 text-[11px] font-black px-3 py-1.5 rounded-lg transition-all"
                    style={{
                      background: copied ? `${fix.accent}22` : 'rgba(255,255,255,0.07)',
                      color: copied ? fix.accent : 'rgba(200,210,230,0.75)',
                      border: `1px solid ${copied ? fix.accent + '50' : 'rgba(255,255,255,0.12)'}`,
                      boxShadow: copied ? `0 0 14px ${fix.accent}35` : 'none',
                      transition: 'all 0.2s ease',
                    }}>
                    {copied
                      ? <><Check size={11} /> Copied!</>
                      : <><Copy size={11} /> Copy</>
                    }
                  </button>
                </div>
                <pre className="p-3 text-[10px] font-mono leading-relaxed overflow-x-auto" style={{ color: 'rgba(199,210,254,0.85)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{fix.code}</pre>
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
  { label: 'No meta description', sev: 'high', color: '#ef4444' },
  { label: 'LCP 6.2 s — too slow', sev: 'high', color: '#f97316' },
  { label: 'Images uncompressed', sev: 'med', color: '#f97316' },
  { label: 'No schema markup', sev: 'low', color: '#eab308' },
  { label: 'Missing alt text (8)', sev: 'med', color: '#f97316' },
];

const FIXES = [
  { label: 'Meta description injected', color: '#22c55e' },
  { label: 'Images compressed 74%', color: '#22c55e' },
  { label: 'Schema markup added', color: '#22c55e' },
  { label: 'LCP optimised → 1.4 s', color: '#22c55e' },
  { label: 'Alt text generated (8)', color: '#22c55e' },
];

function ScoreRing({ score, color, label }: { score: number; color: string; label: string }) {
  const r = 22;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="56" height="56" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="4" />
        <circle cx="28" cy="28" r={r} fill="none" stroke={color} strokeWidth="4" strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" transform="rotate(-90 28 28)" style={{ transition: 'stroke-dasharray 1s ease' }} />
        <text x="28" y="33" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff">{score}</text>
      </svg>
      <span style={{ fontSize: 9, color: 'rgba(148,163,184,0.7)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{label}</span>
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
        await delay(400);
        setPhase('after');
        for (let i = 1; i <= FIXES.length; i++) {
          if (cancelled) break;
          setVisibleFixes(i);
          await delay(340);
        }
        if (cancelled) break;
        await delay(2600);
        setLoopKey(k => k + 1);
      }
    }

    run();
    return () => { cancelled = true; };
  }, []);

  const isBefore = phase === 'before' || phase === 'scanning';
  const isScanning = phase === 'scanning';

  return (
    <figure
      role="group"
      aria-label="Animated demonstration: an example before-and-after audit. The scores are illustrative, not measured from your site."
      style={{ display: 'flex', flexDirection: 'column', gap: 10, margin: 0 }}
    >
    <div
      aria-hidden="true"
      style={{ height: 520, borderRadius: 16, overflow: 'hidden', border: '1px solid rgba(99,102,241,0.35)', boxShadow: '0 32px 120px rgba(0,0,0,0.8), 0 0 80px rgba(99,102,241,0.12)', background: '#0a0b14', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      {/* "DEMO · Not your site" pill — lives in the browser-chrome row at
          the top of the panel, NOT as an overlay on the score rings. The
          previous version used `position: absolute; top: 70` which sat
          directly on top of the score numbers in the strip below the
          chrome (rings start around y=50 and span ~80px), so the badge
          visually obscured the very numbers it was labelling. Putting it
          inline in the chrome bar (same row as the traffic-light dots and
          the URL) keeps the disclosure prominent without occluding any
          data. The chrome row is the natural home for this label because
          everything in it is metadata about the panel, not content of the
          fake audit. */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 14px', background: '#0d0f1a', borderBottom: '1px solid rgba(255,255,255,0.06)', flexShrink: 0 }}>
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ff5f57' }} />
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#febc2e' }} />
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#28c840' }} />
        {/* Inline DEMO pill in the chrome row — replaces the previous
            absolute-positioned watermark which overlapped the score rings.
            Sits beside the URL bar, same row as the traffic-light dots, so
            it cannot occlude any audit data. The amber color + uppercase
            tracking matches the previous watermark styling so there's no
            regression in disclosure prominence. */}
        <div style={{
          padding: '3px 10px',
          borderRadius: 4,
          background: 'rgba(247,158,17,0.22)',
          border: '1px solid rgba(247,158,17,0.55)',
          color: '#fbbf24',
          fontSize: 9,
          fontWeight: 800,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          flexShrink: 0,
          whiteSpace: 'nowrap',
        }}>
          ⚠ Simulated Example
        </div>
        {/* URL bar — `minWidth: 0` lets the flex item shrink below its
            content's natural width so it can ellipsize, and `whiteSpace:
            nowrap` + `overflow: hidden` + `textOverflow: ellipsis` keep
            it on a single line at narrow widths. Without these, the
            chrome row grew taller and pushed the DEMO pill onto a second
            row that visually intruded into the score strip below. */}
        <div style={{
          flex: 1,
          minWidth: 0,
          margin: '0 10px',
          padding: '3px 10px',
          borderRadius: 6,
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.07)',
          fontSize: 10,
          fontFamily: 'monospace',
          color: 'rgba(148,163,184,0.45)',
          textAlign: 'center',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}>
          example.com
        </div>
        <div style={{ padding: '3px 10px', borderRadius: 20, fontSize: 9, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', background: isScanning ? 'rgba(99,102,241,0.2)' : isBefore ? 'rgba(239,68,68,0.15)' : 'rgba(34,197,94,0.15)', color: isScanning ? '#818cf8' : isBefore ? '#f87171' : '#4ade80', border: `1px solid ${isScanning ? 'rgba(99,102,241,0.4)' : isBefore ? 'rgba(239,68,68,0.3)' : 'rgba(34,197,94,0.3)'}`, whiteSpace: 'nowrap', flexShrink: 0 }}>
          {isScanning ? '⚡ Scanning' : isBefore ? '✗ Issues Found' : '✓ Fixed'}
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-around', padding: '14px 20px', background: '#0d0f1a', borderBottom: '1px solid rgba(255,255,255,0.05)', flexShrink: 0 }}>
        <ScoreRing score={isBefore ? 42 : 97} color={isBefore ? '#ef4444' : '#22c55e'} label="Perf" />
        <ScoreRing score={isBefore ? 61 : 98} color={isBefore ? '#f97316' : '#22c55e'} label="SEO" />
        <ScoreRing score={isBefore ? 55 : 96} color={isBefore ? '#f97316' : '#22c55e'} label="A11y" />
        <ScoreRing score={isBefore ? 48 : 99} color={isBefore ? '#ef4444' : '#22c55e'} label="UX" />
      </div>
      <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
        {isScanning && (
          <div style={{ position: 'absolute', inset: 0, zIndex: 20, background: 'rgba(3,4,14,0.85)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#818cf8', letterSpacing: '0.1em', textTransform: 'uppercase' }}>AI Analysing…</div>
            <div style={{ width: 220, height: 4, borderRadius: 4, background: 'rgba(255,255,255,0.07)' }}>
              <div style={{ height: '100%', borderRadius: 4, background: 'linear-gradient(90deg, #6366f1, #00e5ff)', width: `${scanPct}%`, transition: 'width 0.06s linear', boxShadow: '0 0 12px rgba(99,102,241,0.6)' }} />
            </div>
            <div style={{ fontSize: 11, color: 'rgba(148,163,184,0.6)', fontFamily: 'monospace' }}>{scanPct}% complete</div>
          </div>
        )}
        <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(148,163,184,0.45)', marginBottom: 4 }}>
            {isBefore ? 'Issues Detected' : 'AI Fixes Applied'}
          </div>
          {(isBefore ? ISSUES : FIXES).map((item, i) => {
            const visible = isBefore ? true : i < visibleFixes;
            return (
              <motion.div
                key={`${loopKey}-${i}`}
                initial={{ opacity: 0, x: isBefore ? 0 : -10 }}
                animate={{ opacity: visible ? 1 : 0, x: 0 }}
                transition={{ duration: 0.3, delay: isBefore ? i * 0.08 : 0 }}
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 8, background: isBefore ? 'rgba(239,68,68,0.06)' : 'rgba(34,197,94,0.06)', border: `1px solid ${isBefore ? 'rgba(239,68,68,0.15)' : 'rgba(34,197,94,0.15)'}` }}
              >
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: item.color, flexShrink: 0, boxShadow: `0 0 6px ${item.color}` }} />
                <span style={{ fontSize: 12, color: 'rgba(226,232,240,0.85)', fontWeight: 500 }}>{item.label}</span>
                {!isBefore && <span style={{ marginLeft: 'auto', fontSize: 10, fontWeight: 800, color: '#4ade80' }}>✓</span>}
              </motion.div>
            );
          })}
        </div>
      </div>
      <div style={{ padding: '10px 18px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, background: 'rgba(245,158,11,0.04)' }}>
        <span style={{ fontSize: 10, color: 'rgba(251,191,36,0.85)', fontFamily: 'monospace', fontWeight: 700 }}>
          ⚠ Simulated example · scores are illustrative
        </span>
        <span style={{ fontSize: 10, fontWeight: 800, color: isBefore ? '#f87171' : '#4ade80' }}>
          {isBefore ? '4 critical issues' : '5 fixes applied'}
        </span>
      </div>
    </div>
    <figcaption
      style={{
        fontSize: 11,
        lineHeight: 1.5,
        color: 'rgba(148,163,184,0.7)',
        textAlign: 'center',
        padding: '0 12px',
      }}
    >
      <strong style={{ color: 'rgba(251,191,36,0.95)', fontWeight: 700 }}>
        Simulated example — not your site.
      </strong>{' '}
      Animated illustration of a typical before/after audit. Scores are illustrative.{' '}
      <span style={{ color: 'rgba(99,102,241,0.9)' }}>Paste your URL above to see real numbers.</span>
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

            {/* Source chips — all 23 verified sources */}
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
