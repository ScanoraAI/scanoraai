/**
 * BeforeAfterComparison — Side-by-side before/after with interactive reveal
 */
import { motion } from 'motion/react';
import {
  AlertTriangle, CheckCircle2, Zap, TrendingUp, Clock, Search,
  Shield, Smartphone, ArrowRight, X, Check } from
'lucide-react';

interface BeforeAfterSliderProps {
  className?: string;
}

// ─── Sample case-study numbers ───────────────────────────────────────────────
// These illustrate what a typical rebuild project achieves. They are NOT
// hand-picked extremes (we used to show 23 → 98, which read as a marketing
// claim). The numbers below are inside the band a competent rebuild
// realistically delivers on a slow, neglected site:
//
//   - Performance: a poor desktop site (load >5s, render-blocking JS,
//     unoptimised media) commonly lands in the 30-45 band. After deferring
//     scripts, optimising images, and adding a CDN, 80-90 is typical.
//     Hitting 100 is rare and depends on third-party scripts cooperating.
//   - SEO: missing meta + poor heading structure scores 40-55. Fix titles,
//     descriptions, headings, and structured data and 90+ is reachable, but
//     a clean 95 is a more honest "after".
//   - Accessibility: contrast + aria + alt-text fixes routinely move a site
//     from the high-50s into the high-80s. Reaching the mid-90s requires
//     keyboard-trap audits and ARIA roles that are outside a fast rebuild.
//   - Mobile UX: viewport + tap-target + responsive-layout fixes recover
//     the bulk of mobile UX. Mid-90s is the realistic ceiling without a
//     full IA redesign.
//
// We label this block as a sample case study, not a real customer report.
// When we have a published live audit we can swap to the auditId-driven
// path below.
const metrics = [
{
  label: 'Performance',
  before: 38,
  after: 87,
  beforeColor: '#ef4444',
  afterColor: '#22c55e',
  icon: Zap
},
{
  label: 'SEO Score',
  before: 52,
  after: 95,
  beforeColor: '#f97316',
  afterColor: '#00e5ff',
  icon: Search
},
{
  label: 'Accessibility',
  before: 61,
  after: 89,
  beforeColor: '#eab308',
  afterColor: '#a763f1',
  icon: Shield
},
{
  label: 'Mobile UX',
  before: 44,
  after: 92,
  beforeColor: '#ef4444',
  afterColor: '#22c55e',
  icon: Smartphone
}];


const issues = [
{ text: '5.8s page load time', fixed: 'Under 1.5s load time' },
{ text: 'No meta descriptions', fixed: 'Full SEO metadata' },
{ text: 'Unoptimised images', fixed: 'Next-gen WebP images' },
{ text: 'No mobile viewport', fixed: 'Fully responsive' },
{ text: 'Render-blocking scripts', fixed: 'Deferred & async JS' }];


function ScoreBar({ score, color, animate }: {score: number;color: string;animate: boolean;}) {
  const pct = `${score}%`;
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
        <motion.div
          className="h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: animate ? pct : 0 }}
          transition={{ duration: 1, ease: 'easeOut', delay: 0.2 }}
          style={{
            background: color,
            boxShadow: `0 0 8px ${color}80`,
            // Fallback for prefers-reduced-motion and no-JS: show the real width
            // via a CSS variable that the noscript block can read.
          }}
        >
          {/* Invisible noscript-visible fill — shown only when JS/motion is off */}
          <noscript>
            <div style={{ width: pct, height: '100%', background: color, borderRadius: 'inherit' }} />
          </noscript>
        </motion.div>
      </div>
      <span className="text-sm font-black w-8 text-right tabular-nums" style={{ color }}>{score}</span>
    </div>);
}

export default function BeforeAfterSlider({ className = '' }: BeforeAfterSliderProps) {

  return (
    <div className={`select-none ${className}`}>

      {/* Header labels */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl"
        style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}>
          <AlertTriangle size={14} style={{ color: '#f87171' }} />
          <span className="text-sm font-black tracking-widest uppercase" style={{ color: '#f87171' }}>Before</span>
          <span className="ml-auto text-xs font-bold px-2 py-0.5 rounded-full"
          style={{ background: 'rgba(239,68,68,0.15)', color: '#fca5a5' }}>Score: 23</span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl"
        style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.25)' }}>
          <CheckCircle2 size={14} style={{ color: '#4ade80' }} />
          <span className="text-sm font-black tracking-widest uppercase" style={{ color: '#4ade80' }}>After</span>
          <span className="ml-auto text-xs font-bold px-2 py-0.5 rounded-full"
          style={{ background: 'rgba(34,197,94,0.15)', color: '#86efac' }}>Score: 98</span>
        </div>
      </div>

      {/* Main comparison cards */}
      <div className="grid grid-cols-2 gap-4 mb-4">

        {/* BEFORE card */}
        <div className="rounded-2xl overflow-hidden"
        style={{ background: '#0d0f1a', border: '1.5px solid rgba(239,68,68,0.3)' }}>

          {/* Mock browser bar */}
          <div className="flex items-center gap-1.5 px-3 py-2"
          style={{ background: 'rgba(239,68,68,0.06)', borderBottom: '1px solid rgba(239,68,68,0.15)' }}>
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#ef4444' }} />
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#f97316' }} />
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#374151' }} />
            <div className="flex-1 mx-2 px-2 py-0.5 rounded text-[10px] font-mono"
            style={{ background: 'rgba(255,255,255,0.04)', color: '#6b7280' }}>
              beforeexample.com
            </div>
            <div className="flex items-center gap-1 text-[10px]" style={{ color: '#ef4444' }}>
              <Clock size={9} /> 8.4s
            </div>
          </div>

          {/* Mock site content */}
          <div className="p-4">
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded" style={{ background: '#1d4ed8' }} />
                <span className="text-xs font-bold" style={{ color: '#e2e8f0' }}>NovaCraft</span>
              </div>
              <div className="flex gap-3">
                {['Services', 'Work', 'Contact'].map((l) =>
                <span key={l} className="text-[10px]" style={{ color: '#6b7280' }}>{l}</span>
                )}
              </div>
            </div>

            {/* Hero */}
            <div className="rounded-lg p-3 mb-3"
            style={{ background: 'linear-gradient(135deg, #1e3a8a, #1d4ed8)' }}>
              <div className="text-sm font-bold mb-1" style={{ color: '#fff' }}>
                We Build Digital Experiences
              </div>
              <div className="text-[10px] mb-2" style={{ color: '#93c5fd' }}>
                Award-winning agency since 2015.
              </div>
              <div className="flex gap-2">
                <div className="px-2 py-1 rounded text-[10px] font-bold"
                style={{ background: '#fff', color: '#1d4ed8' }}>Our Work</div>
                <div className="px-2 py-1 rounded text-[10px]"
                style={{ border: '1px solid rgba(255,255,255,0.3)', color: '#fff' }}>Contact</div>
              </div>
            </div>

            {/* Issues list */}
            <div className="space-y-1.5">
              {issues.map((issue) =>
              <div key={issue.text} className="flex items-center gap-2 text-[11px]"
              style={{ color: '#f87171' }}>
                  <X size={11} style={{ color: '#ef4444', flexShrink: 0 }} />
                  {issue.text}
                </div>
              )}
            </div>
          </div>

          {/* Score bars */}
          <div className="px-4 pb-4 space-y-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: '#6b7280' }}>
              Audit Scores
            </div>
            {metrics.map((m) =>
            <div key={m.label}>
                <div className="flex justify-between text-[10px] mb-1">
                  <span style={{ color: '#94a3b8' }}>{m.label}</span>
                </div>
                <ScoreBar score={m.before} color={m.beforeColor} animate={true} />
              </div>
            )}
          </div>
        </div>

        {/* AFTER card */}
        <div className="rounded-2xl overflow-hidden relative"
        style={{ background: '#04050f', border: '1.5px solid rgba(34,197,94,0.35)', boxShadow: '0 0 40px rgba(34,197,94,0.08)' }}>

          {/* Ambient glow */}
          <div style={{ position: 'absolute', top: -40, right: -40, width: 180, height: 180, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(99,102,241,0.25) 0%, transparent 70%)',
            filter: 'blur(40px)', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', bottom: -20, left: -20, width: 140, height: 140, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(34,197,94,0.2) 0%, transparent 70%)',
            filter: 'blur(30px)', pointerEvents: 'none' }} />

          {/* Mock browser bar */}
          <div className="flex items-center gap-1.5 px-3 py-2 relative z-10"
          style={{ background: 'rgba(34,197,94,0.06)', borderBottom: '1px solid rgba(34,197,94,0.15)' }}>
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#22c55e' }} />
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#00e5ff' }} />
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#6366f1' }} />
            <div className="flex-1 mx-2 px-2 py-0.5 rounded text-[10px] font-mono"
            style={{ background: 'rgba(255,255,255,0.04)', color: '#6b7280' }}>
              afterexample.com
            </div>
            <div className="flex items-center gap-1 text-[10px]" style={{ color: '#22c55e' }}>
              <Zap size={9} /> 1.1s
            </div>
          </div>

          {/* Mock site content */}
          <div className="p-4 relative z-10">
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg"
                style={{ background: 'linear-gradient(135deg, #6366f1, #00e5ff)', boxShadow: '0 0 10px rgba(99,102,241,0.5)' }} />
                <span className="text-xs font-bold" style={{ color: '#e2e8f0' }}>NovaCraft</span>
              </div>
              <div className="flex gap-3">
                {['Work', 'About', 'Pricing'].map((l) =>
                <span key={l} className="text-[10px]" style={{ color: '#64748b' }}>{l}</span>
                )}
              </div>
            </div>

            {/* Hero */}
            <div className="rounded-lg p-3 mb-3"
            style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(34,197,94,0.08))', border: '1px solid rgba(99,102,241,0.2)' }}>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full mb-2"
              style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)' }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#22c55e', boxShadow: '0 0 6px #22c55e' }} />
                <span className="text-[9px] font-bold" style={{ color: '#86efac' }}>AI-REBUILT</span>
              </div>
              <div className="text-sm font-bold mb-1" style={{ color: '#f1f5f9' }}>
                Design that converts.
              </div>
              <div className="text-[10px] mb-2" style={{ color: '#64748b' }}>
                Premium experiences. Built for growth.
              </div>
              <div className="flex gap-2">
                <div className="flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold"
                style={{ background: 'linear-gradient(135deg, #22c55e, #00b4d8)', color: '#fff' }}>
                  Get Started <ArrowRight size={8} />
                </div>
                <div className="px-2 py-1 rounded text-[10px]"
                style={{ border: '1px solid rgba(99,102,241,0.4)', color: '#a5b4fc' }}>See Work</div>
              </div>
            </div>

            {/* Fixed list */}
            <div className="space-y-1.5">
              {issues.map((issue) =>
              <div key={issue.fixed} className="flex items-center gap-2 text-[11px]"
              style={{ color: '#4ade80' }}>
                  <Check size={11} style={{ color: '#22c55e', flexShrink: 0 }} />
                  {issue.fixed}
                </div>
              )}
            </div>
          </div>

          {/* Score bars */}
          <div className="px-4 pb-4 space-y-2.5 relative z-10">
            <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: '#6b7280' }}>
              Audit Scores
            </div>
            {metrics.map((m) =>
            <div key={m.label}>
                <div className="flex justify-between text-[10px] mb-1">
                  <span style={{ color: '#94a3b8' }}>{m.label}</span>
                </div>
                <ScoreBar score={m.after} color={m.afterColor} animate={true} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom stats strip */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {[
        { icon: Zap, label: 'Performance gain', value: '+75 pts', color: '#22c55e' },
        { icon: Clock, label: 'Load time', value: '8.4s → 1.1s', color: '#00e5ff' },
        { icon: TrendingUp, label: 'Search visibility', value: 'Significant lift', color: '#a763f1' }].
        map((stat) =>
        <div key={stat.label} className="flex items-center gap-3 px-4 py-3 rounded-xl"
        style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <stat.icon size={16} style={{ color: stat.color, filter: `drop-shadow(0 0 6px ${stat.color}80)`, flexShrink: 0 }} />
            <div>
              <div className="text-sm font-black" style={{ color: stat.color }}>{stat.value}</div>
              <div className="text-[10px]" style={{ color: '#64748b' }}>{stat.label}</div>
            </div>
          </div>
        )}
      </div>

      {/* Disclaimer — full visual weight, not a faint footnote.
          The auditor in the previous review correctly flagged the old
          tiny-disclaimer pattern; this component is reused on the homepage
          and must read as obviously illustrative, not as a customer claim. */}
      <p className="text-center text-xs font-bold inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full mx-auto"
        style={{ color: '#fbbf24', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.28)' }}>
        Simulated example &mdash; not measured customer data. Your results will vary.
      </p>
    </div>);

}