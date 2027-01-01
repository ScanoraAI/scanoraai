import { Helmet } from 'react-helmet-async';
import { Shield, CheckCircle2, RefreshCw, Clock, ArrowRight, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { siteClaims } from '@/lib/site-claims';

const CANONICAL = 'https://scanoraai.com/guarantee';

/**
 * The guarantee is stated as a measured target, not a flat +30 on a
 * 100-point metric: baseline + 30 points, capped at 90, never below the
 * baseline. A flat +30 is impossible for a site already scoring 75+, so the
 * cap is what makes the promise something we can actually hit. The remedy
 * is one full second pass at no charge — the same remedy /terms states, so
 * the two pages cannot drift apart again.
 */
const CAP = siteClaims.guarantee.scoreCap;          // 90
const LIFT = siteClaims.guarantee.scoreImprovementPoints; // 30

export default function GuaranteePage() {
  const navigate = useNavigate();

  return (
    <>
      <Helmet>
        <title>{`Score Guarantee: +${LIFT} points or ${CAP}+ — ScanoraAI`}</title>
        <meta name="description" content={`ScanoraAI's managed-rebuild guarantee: we target your measured Lighthouse mobile Performance score +${LIFT} points, capped at ${CAP} and never below your baseline. If the target isn't reached within 30 days of delivery, one full second pass is free.`} />
        <link rel="canonical" href={CANONICAL} />
        <meta property="og:title" content={`Score Guarantee: +${LIFT} points or ${CAP}+ — ScanoraAI`} />
        <meta property="og:description" content={`Baseline +${LIFT} points, capped at ${CAP}, never below your baseline. Miss it in 30 days and one full second pass is free.`} />
        <meta property="og:url" content={CANONICAL} />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://scanoraai.com/' },
            { '@type': 'ListItem', position: 2, name: 'Guarantee', item: CANONICAL },
          ],
        })}</script>
      </Helmet>

      <main className="bx-scope bx-page bx-page--guarantee min-h-screen" style={{ background: 'var(--bx-bg)', color: '#f1f5ff' }}>

        {/* ── Hero ── */}
        <section className="bx-page-hero bx-page-hero-grid px-4 sm:px-6 text-center">
          <div className="container mx-auto max-w-3xl relative z-10">
            <div className="bx-eyebrow bx-eyebrow-emerald mb-6">
              <Shield size={12} /> Managed Rebuild Guarantee
            </div>
            <h1 className="bx-display bx-hero-title mb-5">
              <span style={{ color: '#f8fafc' }}>+{LIFT} points. Or {CAP}+.</span>{' '}
              <span style={{
                background: 'linear-gradient(115deg, #10b981 0%, #34d399 55%, #22d3ee 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
              }}>Measured, not promised.</span>
            </h1>
            <p className="bx-hero-sub mx-auto mb-2">
              Every managed rebuild carries a 30-day score guarantee. We target your measured Lighthouse
              Performance score plus {LIFT} points, capped at {CAP} and never below your baseline. If the
              target isn&apos;t reached, one full second pass is free.
            </p>
            <p className="text-sm mb-8" style={{ color: '#93a3bf' }}>
              Applies to managed rebuilds only — not the free audit, the $9 fix plan or the $29/mo monitoring plan.
            </p>
            <button
              onClick={() => navigate('/pricing')}
              className="bx-btn-primary"
            >
              <Zap size={14} fill="white" /> See Rebuild Plans <ArrowRight size={14} />
            </button>
          </div>
        </section>

        {/* ── What the guarantee covers ── */}
        <section className="py-16 px-4">
          <div className="container mx-auto max-w-4xl">
            <h2 className="bx-section-title text-center mb-10">
              How the guarantee works
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  icon: <Shield size={20} />,
                  color: '#10b981',
                  title: 'Which score?',
                  body: 'Google Lighthouse Performance score on mobile — the same score your audit report shows. Same URL, same device emulation, same conditions before and after. Median of up to 5 runs, so a single lucky run cannot decide it.',
                },
                {
                  icon: <RefreshCw size={20} />,
                  color: '#6366F1',
                  title: 'How the target is set',
                  body: `Target = your baseline + ${LIFT} points, capped at ${CAP}, and never below your baseline. Baseline 55 → target 85. Baseline 65 → target ${CAP}, not 95. Baseline 92 → target 92, a no-regression promise.`,
                },
                {
                  icon: <Clock size={20} />,
                  color: '#a763f1',
                  title: 'What happens if we miss',
                  body: `One full second pass over the same scope, at no charge, on top of the revision round(s) your plan already includes. You notify us within 30 days of delivery with a Lighthouse report and we start immediately.`,
                },
              ].map(item => (
                <div key={item.title}
                  className="bx-panel p-6">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4"
                    style={{ background: `${item.color}18`, color: item.color }}>
                    {item.icon}
                  </div>
                  <h3 className="font-bold mb-2" style={{ color: '#e2e8f0' }}>{item.title}</h3>
                  <p className="text-sm leading-relaxed" style={{ color: 'rgba(148,163,184,0.7)' }}>{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Target table ── */}
        <section className="py-6 px-4">
          <div className="container mx-auto max-w-3xl">
            <h2 className="text-xl font-black mb-6 text-center" style={{ color: '#e2e8f0', letterSpacing: '-0.03em' }}>
              The target, worked out
            </h2>
            <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(148,163,184,0.18)' }}>
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ background: 'rgba(148,163,184,0.08)', color: '#cbd5e1' }}>
                    <th className="text-left px-4 py-3 font-semibold">Your baseline (mobile Performance)</th>
                    <th className="text-left px-4 py-3 font-semibold">Guaranteed target</th>
                  </tr>
                </thead>
                <tbody style={{ color: 'rgba(148,163,184,0.85)' }}>
                  {[[40, 70], [55, 85], [65, 90], [75, 90], [92, 92]].map(([base, target]) => (
                    <tr key={base} style={{ borderTop: '1px solid rgba(148,163,184,0.12)' }}>
                      <td className="px-4 py-3">{base}</td>
                      <td className="px-4 py-3">{target}{target === base ? ' (no regression)' : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs mt-3 text-center" style={{ color: 'rgba(148,163,184,0.6)' }}>
              Scores are the mobile Lighthouse Performance score, the 0–100 metric Google's own tool reports.
            </p>
          </div>
        </section>

        {/* ── Full terms ── */}
        <section className="py-16 px-4">
          <div className="container mx-auto max-w-3xl">
            <div className="rounded-2xl p-8"
              style={{ background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.15)' }}>
              <h2 className="text-xl font-black mb-6" style={{ color: '#34d399', letterSpacing: '-0.03em' }}>
                Full guarantee terms
              </h2>
              <ul className="space-y-4">
                {[
                  `Applies exclusively to ScanoraAI managed rebuild services ($${siteClaims.pricing.siteOptimization} Site Optimization, one-time, or $${siteClaims.pricing.fullRebuild.toLocaleString()} Full Rebuild, one-time). The free audit, the $9 Fix Plan and the $29/mo monitoring plan are not covered.`,
                  'The baseline is the Lighthouse Performance score (mobile) recorded on the primary URL at the start of the project, before any work begins, and shared with you in the kickoff report.',
                  `The target is your baseline + ${LIFT} points, capped at ${CAP}, and never below your baseline. A baseline at or above ${CAP} makes the guarantee a no-regression promise.`,
                  'Measurement uses Google Lighthouse in a controlled environment — same URL, same device emulation, a median of up to 5 runs — and we publish the before and after reports.',
                  'The 30-day window opens on the date of final delivery. To claim, email admin@scanoraai.com within that window with your order number and a Lighthouse report showing the score.',
                  'The remedy is one full second pass over the same scope at no charge. It sits on top of the revision round(s) included in your plan (one for Site Optimization, two for Full Rebuild).',
                  'The second pass does not extend to new pages, new features, or changes made to the site by you after delivery.',
                  'Sites with third-party scripts, heavy embeds, or hosting constraints outside our control (for example shared hosting with no caching layer) may have a lower achievable ceiling. We flag these constraints before starting work, and they are recorded in the kickoff report.',
                ].map((term, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm leading-relaxed"
                    style={{ color: 'rgba(148,163,184,0.75)' }}>
                    <CheckCircle2 size={14} className="flex-shrink-0 mt-0.5" style={{ color: '#10b981' }} />
                    {term}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ── What's not covered ── */}
        <section className="py-10 px-4">
          <div className="container mx-auto max-w-3xl">
            <div className="rounded-2xl p-8"
              style={{ background: 'rgba(239,68,68,0.04)', border: '1px solid rgba(239,68,68,0.12)' }}>
              <h2 className="text-lg font-black mb-4" style={{ color: '#f87171', letterSpacing: '-0.03em' }}>
                What's not covered
              </h2>
              <ul className="space-y-3">
                {[
                  'Free audit reports, the $9 Fix Plan and the $29/mo monitoring plan — the guarantee applies only to paid managed rebuilds.',
                  'SEO ranking improvements — the Lighthouse Performance score is the measured metric, not search rankings.',
                  'Score regressions caused by changes you make to the site after delivery.',
                  'Sites that cannot be audited by Lighthouse (login-gated, IP-restricted, or otherwise inaccessible to the public).',
                  `A score that is already at or above ${CAP} — the target is your baseline, so the guarantee becomes no regression.`,
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm leading-relaxed"
                    style={{ color: 'rgba(148,163,184,0.65)' }}>
                    <span className="flex-shrink-0 mt-0.5 text-red-400">✕</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="py-16 px-4 text-center">
          <div className="container mx-auto max-w-xl">
            <p className="text-base mb-6" style={{ color: 'rgba(148,163,184,0.6)' }}>
              Questions about the guarantee? <a href="/contact" className="underline" style={{ color: '#818cf8' }}>Contact us</a> — we aim to reply within one business day.
            </p>
            <button
              onClick={() => navigate('/pricing')}
              className="bx-btn-primary"
            >
              View Rebuild Plans <ArrowRight size={14} />
            </button>
          </div>
        </section>

      </main>
    </>
  );
}
