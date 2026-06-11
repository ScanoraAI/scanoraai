/**
 * Methodology Page
 *
 * Roadmap item: "A Methodology page documenting the scoring formula,
 * the 5-run median, device weighting, and evidence labels."
 *
 * Enterprise buyers convert on this page, not the homepage.
 * This is also the canonical reference for the open methodology
 * badge shown in the hero.
 */
import { Helmet } from '@dr.pogodin/react-helmet';

const PROVIDERS = [
  { name: 'Google PageSpeed Insights', type: 'Performance', runs: '5-run median per device', note: 'Eliminates single-run variance' },
  { name: 'CrUX Field Data', type: 'Performance (Real Users)', runs: 'Last 28 days — p75', note: 'LCP, CLS, INP from real Chrome users' },
  { name: 'axe-core 4.x', type: 'Accessibility', runs: 'Single live run', note: 'WCAG 2.1 AA — 50+ rule checks' },
  { name: 'Mozilla Observatory', type: 'Security Headers', runs: 'Single live run', note: 'CSP, HSTS, X-Frame-Options, etc.' },
  { name: 'SSL Labs API', type: 'TLS Certificate', runs: 'Single live run', note: 'Chain, protocol, cert expiry' },
  { name: 'Google Safe Browsing', type: 'Malware / Phishing', runs: 'Single live run', note: 'Real-time threat screen' },
  { name: 'W3C HTML Validator', type: 'Code Quality', runs: 'Single live run', note: 'Standards compliance' },
  { name: 'Website Carbon API', type: 'Sustainability', runs: 'Single live run', note: 'CO₂ per page view estimate' },
  { name: 'Wappalyzer (local)', type: 'Tech Stack', runs: 'Single live run', note: '3,000+ technology fingerprints' },
  { name: 'DNS Health Probe', type: 'DNS', runs: 'Single live run', note: 'A/AAAA, MX, SPF, DMARC, TTL' },
  { name: 'HTTP Security Headers', type: 'Security', runs: 'Single live run', note: 'Live HTTP probe, not cached' },
  { name: 'Internal Link Graph', type: 'SEO', runs: 'Single live crawl', note: 'Orphan detection, hub-page ID, depth map' },
  { name: 'Image Audit', type: 'Performance', runs: 'Single live run', note: 'Oversized, missing dimensions, lazy-load, WebP/AVIF' },
  { name: 'Wayback Machine', type: 'SEO / Trust', runs: 'Single live lookup', note: 'Domain age, change cadence' },
  { name: 'Open Graph Validator', type: 'SEO / Social', runs: 'Single live run', note: 'og:image, og:title, og:description completeness' },
  { name: 'Schema.org Validator', type: 'SEO', runs: 'Single live run', note: 'JSON-LD structured data presence and validity' },
  { name: 'Robots.txt + Sitemap', type: 'SEO', runs: 'Single live run', note: 'Crawlability, disallow rules, sitemap reachability' },
  { name: 'Gemini 2.5 Flash', type: 'AI Fix Explanation', runs: 'Per issue', note: 'Plain-language explanation + copy-paste code fix; GPT-4o Mini as fallback' },
];

const SCORE_WEIGHTS = [
  { category: 'Performance', weight: '35%', source: 'PSI 5-run median (desktop 40% / mobile 60% split)', rationale: 'Core Web Vitals are a confirmed Google ranking signal. Mobile-weighted because most real users are on mobile.' },
  { category: 'SEO', weight: '25%', source: 'PSI SEO + meta/schema/sitemap probes', rationale: 'Direct impact on discoverability. Includes both technical and content signals.' },
  { category: 'Accessibility', weight: '20%', source: 'axe-core WCAG 2.1 AA', rationale: 'Legal risk, user reach, and an indirect ranking signal via engagement metrics.' },
  { category: 'Security', weight: '15%', source: 'Mozilla Observatory + SSL Labs + Safe Browsing + headers', rationale: 'HTTPS and header hygiene affect both trust and PageSpeed Best Practices score.' },
  { category: 'Best Practices', weight: '5%', source: 'PSI Best Practices + W3C validator + Carbon', rationale: 'Code quality, sustainability, and standards compliance.' },
];

export default function MethodologyPage() {
  return (
    <>
      <Helmet>
        <title>Audit Methodology — How ScanoraAI Scores Your Website</title>
        <meta
          name="description"
          content="Transparent documentation of ScanoraAI's scoring formula: 18 verified data sources, 5-run PSI median, device weighting, and evidence labels. Scan us yourself."
        />
        <link rel="canonical" href="https://scanoraai.com/methodology" />
      </Helmet>

      <main id="main-content" role="main" className="min-h-screen">
        {/* ── Hero ── */}
        <section className="relative py-20 px-6 text-center" style={{ background: 'linear-gradient(180deg, #000002 0%, #05081610 100%)' }}>
          <div className="max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-6"
              style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)', color: '#a5b4fc' }}>
              Open Methodology
            </span>
            <h1 className="font-black mb-4"
              style={{ fontSize: 'clamp(2rem, 4vw, 3.5rem)', letterSpacing: '-0.04em', color: '#f1f5f9' }}>
              How ScanoraAI Scores Your Website
            </h1>
            <p className="text-base leading-relaxed mx-auto mb-8"
              style={{ color: 'rgba(148,163,184,0.75)', maxWidth: '56ch' }}>
              Every score is built from real data, not estimates. Below is the complete
              formula — sources, weights, and evidence labels — so you can verify every
              number yourself.
            </p>
            <a
              href="/"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white"
              style={{ background: '#6366f1', boxShadow: '0 4px 16px rgba(99,102,241,0.35)' }}
            >
              Scan your site now — it's free
            </a>
          </div>
        </section>

        {/* ── Score Formula ── */}
        <section className="py-16 px-6">
          <div className="max-w-4xl mx-auto">
            <h2 className="font-black text-2xl mb-2" style={{ color: '#f1f5f9', letterSpacing: '-0.03em' }}>Score Formula</h2>
            <p className="text-sm mb-8" style={{ color: 'rgba(148,163,184,0.6)' }}>
              The overall score is a weighted average across five categories, each sourced
              from independent, real-time data providers.
            </p>
            <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(99,102,241,0.2)' }}>
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ background: 'rgba(99,102,241,0.08)', borderBottom: '1px solid rgba(99,102,241,0.15)' }}>
                    <th className="text-left px-5 py-3 font-bold" style={{ color: '#a5b4fc' }}>Category</th>
                    <th className="text-left px-5 py-3 font-bold" style={{ color: '#a5b4fc' }}>Weight</th>
                    <th className="text-left px-5 py-3 font-bold hidden md:table-cell" style={{ color: '#a5b4fc' }}>Source</th>
                    <th className="text-left px-5 py-3 font-bold hidden lg:table-cell" style={{ color: '#a5b4fc' }}>Rationale</th>
                  </tr>
                </thead>
                <tbody>
                  {SCORE_WEIGHTS.map((row, i) => (
                    <tr
                      key={row.category}
                      style={{
                        borderBottom: i < SCORE_WEIGHTS.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                        background: i % 2 === 0 ? 'rgba(255,255,255,0.01)' : 'transparent',
                      }}
                    >
                      <td className="px-5 py-3.5 font-semibold" style={{ color: '#e2e8f0' }}>{row.category}</td>
                      <td className="px-5 py-3.5 font-black" style={{ color: '#6366f1' }}>{row.weight}</td>
                      <td className="px-5 py-3.5 hidden md:table-cell" style={{ color: 'rgba(148,163,184,0.7)' }}>{row.source}</td>
                      <td className="px-5 py-3.5 hidden lg:table-cell" style={{ color: 'rgba(148,163,184,0.6)', fontSize: '0.8rem' }}>{row.rationale}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ── 5-Run Median Explanation ── */}
        <section className="py-12 px-6" style={{ background: 'rgba(99,102,241,0.04)' }}>
          <div className="max-w-4xl mx-auto">
            <h2 className="font-black text-2xl mb-2" style={{ color: '#f1f5f9', letterSpacing: '-0.03em' }}>Why a 5-Run Median?</h2>
            <p className="text-sm leading-relaxed mb-4" style={{ color: 'rgba(148,163,184,0.75)', maxWidth: '68ch' }}>
              A single Lighthouse run can vary by ±15 points due to network jitter, server
              cold starts, and test infrastructure variance. We fire <strong style={{ color: '#e2e8f0' }}>5 independent
              PageSpeed Insights requests per device</strong> (desktop and mobile) and take the
              median — the middle value when sorted. This eliminates outliers in both
              directions and gives you the most stable, representative score possible.
            </p>
            <p className="text-sm leading-relaxed" style={{ color: 'rgba(148,163,184,0.75)', maxWidth: '68ch' }}>
              CrUX field data (real Chrome users, last 28 days) is shown alongside lab
              scores wherever Google has data for your URL. Field p75 values reflect the
              experience of your actual visitors — not a simulated test machine.
            </p>
          </div>
        </section>

        {/* ── Device Weighting ── */}
        <section className="py-12 px-6">
          <div className="max-w-4xl mx-auto">
            <h2 className="font-black text-2xl mb-2" style={{ color: '#f1f5f9', letterSpacing: '-0.03em' }}>Device Weighting</h2>
            <p className="text-sm leading-relaxed" style={{ color: 'rgba(148,163,184,0.75)', maxWidth: '68ch' }}>
              Performance scores are composited as{' '}
              <strong style={{ color: '#e2e8f0' }}>40% desktop + 60% mobile</strong>.
              Mobile is weighted higher because the majority of web traffic globally is
              mobile, and Google's primary index is mobile-first. A site that scores 95
              on desktop but 45 on mobile will receive a blended performance score of
              (0.4 × 95) + (0.6 × 45) = <strong style={{ color: '#6366f1' }}>65</strong>,
              which accurately reflects its real-world ranking potential.
            </p>
          </div>
        </section>

        {/* ── 18 Data Sources ── */}
        <section className="py-16 px-6" style={{ background: 'rgba(0,0,0,0.3)' }}>
          <div className="max-w-4xl mx-auto">
            <h2 className="font-black text-2xl mb-2" style={{ color: '#f1f5f9', letterSpacing: '-0.03em' }}>18 Verified Data Sources</h2>
            <p className="text-sm mb-8" style={{ color: 'rgba(148,163,184,0.6)' }}>
              All sources run in parallel. Simple sites complete in ~30 seconds.
              Complex or JS-heavy sites may take up to 5 minutes.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {PROVIDERS.map((p) => (
                <div
                  key={p.name}
                  className="rounded-xl p-4"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="text-sm font-bold" style={{ color: '#e2e8f0' }}>{p.name}</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0"
                      style={{ background: 'rgba(99,102,241,0.12)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.2)' }}>
                      {p.type}
                    </span>
                  </div>
                  <p className="text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}>{p.note}</p>
                  <p className="text-xs mt-1" style={{ color: 'rgba(148,163,184,0.4)' }}>{p.runs}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Evidence Labels ── */}
        <section className="py-12 px-6">
          <div className="max-w-4xl mx-auto">
            <h2 className="font-black text-2xl mb-2" style={{ color: '#f1f5f9', letterSpacing: '-0.03em' }}>Evidence Labels</h2>
            <p className="text-sm leading-relaxed mb-6" style={{ color: 'rgba(148,163,184,0.75)', maxWidth: '68ch' }}>
              Every issue in your report is tagged with the source that detected it, so
              you always know whether a finding is a measured data point or an AI
              inference.
            </p>
            <div className="flex flex-wrap gap-3">
              {[
                { label: 'Lighthouse', desc: 'Directly measured by Google PSI' },
                { label: 'CrUX', desc: 'Real Chrome user field data' },
                { label: 'axe-core', desc: 'WCAG rule violation' },
                { label: 'SSL Labs', desc: 'TLS certificate finding' },
                { label: 'Observatory', desc: 'Security header grade' },
                { label: 'AI-explained', desc: 'Reasoning by Gemini / GPT-4o Mini' },
              ].map((badge) => (
                <div key={badge.label} className="flex items-center gap-2 px-3 py-2 rounded-lg"
                  style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.18)' }}>
                  <span className="text-xs font-black" style={{ color: '#a5b4fc' }}>{badge.label}</span>
                  <span className="text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}>— {badge.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Score Clamp Note ── */}
        <section className="py-10 px-6" style={{ background: 'rgba(245,158,11,0.04)', borderTop: '1px solid rgba(245,158,11,0.1)' }}>
          <div className="max-w-4xl mx-auto">
            <h2 className="font-bold text-lg mb-2" style={{ color: '#fbbf24' }}>Score Clamping</h2>
            <p className="text-sm leading-relaxed" style={{ color: 'rgba(148,163,184,0.75)', maxWidth: '68ch' }}>
              Scores are clamped to the range <strong style={{ color: '#e2e8f0' }}>8–96</strong> rather than
              0–100. A score of 0 implies the site is completely unreachable (we would
              error out instead). A score of 100 implies perfection — which is
              practically unachievable given the breadth of checks. The 8–96 range
              provides an honest signal without creating false floors or ceilings.
            </p>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="py-16 px-6 text-center">
          <div className="max-w-2xl mx-auto">
            <h2 className="font-black text-2xl mb-3" style={{ color: '#f1f5f9' }}>Scan ScanoraAI itself</h2>
            <p className="text-sm mb-6" style={{ color: 'rgba(148,163,184,0.65)' }}>
              We require our own site to score ≥ 95 on our own engine on every deploy.
              Run it yourself and see the live result.
            </p>
            <a
              href="/?url=https://scanoraai.com"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-black text-white"
              style={{ background: '#6366f1', boxShadow: '0 4px 20px rgba(99,102,241,0.4)' }}
            >
              Scan scanoraai.com — free
            </a>
          </div>
        </section>
      </main>
    </>
  );
}
