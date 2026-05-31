import { Helmet } from '@dr.pogodin/react-helmet';
import { Shield, CheckCircle2, RefreshCw, Clock, ArrowRight, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const CANONICAL = 'https://scanoraai.com/guarantee';

export default function GuaranteePage() {
  const navigate = useNavigate();

  return (
    <>
      <Helmet>
        <title>+30 Point Score Lift Guarantee — ScanoraAI</title>
        <meta name="description" content="ScanoraAI's managed rebuild guarantee: if your Core Web Vitals score doesn't improve by at least 30 points within 30 days, we redo the entire project at no charge. Full terms explained." />
        <link rel="canonical" href={CANONICAL} />
        <meta property="og:title" content="+30 Point Score Lift Guarantee — ScanoraAI" />
        <meta property="og:description" content="Every managed rebuild comes with a 30-day results guarantee. +30 pts or we redo it free. No questions asked." />
        <meta property="og:url" content={CANONICAL} />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="https://scanoraai.com/og-image.png" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="https://scanoraai.com/og-image.png" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://scanoraai.com/' },
            { '@type': 'ListItem', position: 2, name: 'Guarantee', item: CANONICAL },
          ],
        })}</script>
      </Helmet>

      <main className="min-h-screen" style={{ background: '#080a14', color: '#f1f5f9' }}>

        {/* ── Hero ── */}
        <section className="pt-24 pb-16 px-4 text-center relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse 70% 60% at 50% 0%, rgba(16,185,129,0.08) 0%, transparent 70%)' }} />
          <div className="container mx-auto max-w-3xl relative z-10">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold mb-6"
              style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', color: '#34d399' }}>
              <Shield size={12} /> Managed Rebuild Guarantee
            </div>
            <h1 className="font-black tracking-tight mb-4"
              style={{ fontSize: 'clamp(2.2rem, 5vw, 3.5rem)', letterSpacing: '-0.05em', lineHeight: 1.1 }}>
              <span style={{ color: '#f1f5f9' }}>+30 Points.</span>{' '}
              <span style={{
                background: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
              }}>Guaranteed.</span>
            </h1>
            <p className="text-lg leading-relaxed mb-2" style={{ color: 'rgba(148,163,184,0.8)', maxWidth: '52ch', margin: '0 auto 0.5rem' }}>
              Every managed rebuild comes with a 30-day results guarantee. If your Core Web Vitals score doesn't improve by at least 30 points, we redo the entire project at no charge.
            </p>
            <p className="text-sm mb-8" style={{ color: 'rgba(148,163,184,0.45)' }}>
              Applies to managed rebuilds only — not the free audit or DIY fix plans.
            </p>
            <button
              onClick={() => navigate('/pricing')}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-sm font-black text-white"
              style={{
                background: 'linear-gradient(135deg, #10b981, #059669)',
                boxShadow: '0 0 32px rgba(16,185,129,0.35)',
              }}
            >
              <Zap size={14} fill="white" /> See Rebuild Plans <ArrowRight size={14} />
            </button>
          </div>
        </section>

        {/* ── What the guarantee covers ── */}
        <section className="py-16 px-4">
          <div className="container mx-auto max-w-4xl">
            <h2 className="text-2xl font-black text-center mb-10" style={{ letterSpacing: '-0.04em' }}>
              What the guarantee covers
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  icon: <Shield size={20} />,
                  color: '#10b981',
                  title: 'Which score?',
                  body: 'Google Lighthouse Performance score on mobile — the same score your audit report shows. We measure before and after on the same URL, same device emulation, same conditions.',
                },
                {
                  icon: <RefreshCw size={20} />,
                  color: '#6366F1',
                  title: 'What "redo" means',
                  body: 'If the 30-point lift isn\'t achieved within 30 days of delivery, we perform a full second pass — revisiting every issue, re-running Lighthouse, and delivering until the target is met. No additional charge.',
                },
                {
                  icon: <Clock size={20} />,
                  color: '#a763f1',
                  title: '30-day window',
                  body: 'The guarantee window opens on the day we deliver your rebuilt site. You have 30 days to run Lighthouse and verify the improvement. If it falls short, contact us and we start the redo immediately.',
                },
              ].map(item => (
                <div key={item.title}
                  className="rounded-2xl p-6"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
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
                  'Applies exclusively to ScanoraAI managed rebuild services ($499 Site Optimization or $1,499 Full Rebuild). The free audit and DIY fix plans are not covered.',
                  'The baseline score is the Lighthouse Performance score (mobile) recorded at the start of the project, before any work begins.',
                  'The target is a minimum +30-point improvement in the Lighthouse Performance score (mobile) on the primary URL delivered.',
                  'Measurement is performed using Google Lighthouse in a controlled environment (same emulation settings, same URL). We provide the before/after report.',
                  'The 30-day window begins on the date of final delivery. You must notify us within this window to trigger the redo.',
                  'The redo covers the same scope as the original project. It does not extend to new pages, new features, or changes to the site made by you after delivery.',
                  'Sites with third-party scripts, heavy embeds, or hosting constraints outside our control (e.g., shared hosting with no caching layer) may have a lower achievable ceiling. We will flag these constraints before starting work.',
                  'To claim the guarantee, email us at admin@scanoraai.com with your order number and a Lighthouse report showing the score. We will respond within 2 business days.',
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
                  'Free audit reports — the guarantee applies only to paid managed rebuild services.',
                  'SEO ranking improvements — Lighthouse Performance score is the measured metric, not search rankings.',
                  'Score regressions caused by changes you make to the site after delivery.',
                  'Sites that cannot be audited by Lighthouse (login-gated, IP-restricted, or otherwise inaccessible to the public).',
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
              Questions about the guarantee? <a href="/contact" className="underline" style={{ color: '#818cf8' }}>Contact us</a> — we respond within 24 hours.
            </p>
            <button
              onClick={() => navigate('/pricing')}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl text-sm font-black text-white"
              style={{
                background: 'linear-gradient(135deg, #6366F1, #a763f1)',
                boxShadow: '0 0 32px rgba(99,102,241,0.35)',
              }}
            >
              View Rebuild Plans <ArrowRight size={14} />
            </button>
          </div>
        </section>

      </main>
    </>
  );
}
