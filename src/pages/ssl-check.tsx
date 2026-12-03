import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useNavigate } from 'react-router-dom';
import {
  Shield,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Search,
  ArrowRight,
  Mail,
  Zap,
  GitCompare,
} from 'lucide-react';
import { useCart } from '@/contexts/use-cart';
import { WEEKLY_AGENCY_SHIELD_PRODUCT } from '@/lib/evidence-labels';

interface SslCheckResponse {
  domain: string;
  checkedAt: string;
  score: number;
  grade: string;
  reachable: boolean;
  statusCode: number | null;
  tls: {
    available: boolean;
    issuer: string | null;
    subject: string | null;
    validFrom: string | null;
    validTo: string | null;
    daysRemaining: number | null;
    selfSigned: boolean;
    hostnameMatches: boolean;
    protocol: string | null;
  };
  headers: Array<{
    key: string;
    label: string;
    purpose: string;
    present: boolean;
    value: string | null;
  }>;
}

export default function SslCheckPage() {
  const navigate = useNavigate();
  const { clearCart, addItem } = useCart();

  const [domainInput, setDomainInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<SslCheckResponse | null>(null);

  const [alertEmail, setAlertEmail] = useState('');
  const [alertSaved, setAlertSaved] = useState(false);
  const [alertLoading, setAlertLoading] = useState(false);

  async function runCheck(targetDomain?: string) {
    const d = (targetDomain ?? domainInput).trim();
    if (!d) {
      setError('Enter a domain name to inspect (e.g. scanoraai.com).');
      return;
    }
    setLoading(true);
    setError(null);
    setAlertSaved(false);
    try {
      const res = await fetch('/api/ssl-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: d }),
      });
      const json = (await res.json()) as SslCheckResponse & { error?: string };
      if (!res.ok) {
        setError(json.error ?? 'SSL check failed. Please check the domain and try again.');
        setData(null);
      } else {
        setData(json);
      }
    } catch {
      setError('Network error while checking SSL & security headers. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAlertSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!alertEmail.trim() || !data?.domain) return;
    setAlertLoading(true);
    try {
      await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: alertEmail.trim(),
          url: `https://${data.domain}`,
          source: 'ssl-security-watch',
          optInTips: true,
        }),
      });
      setAlertSaved(true);
    } catch {
      // ignore
    } finally {
      setAlertLoading(false);
    }
  }

  function handleUpgradeShield() {
    clearCart();
    addItem(WEEKLY_AGENCY_SHIELD_PRODUCT);
    navigate('/cart?express=1');
  }

  return (
    <>
      <Helmet>
        <title>SSL Certificate &amp; Security Header Checker | ScanoraAI</title>
        <meta
          name="description"
          content="Inspect TLS certificate expiry, issuer, protocol, and 7 critical HTTP security headers (HSTS, CSP, X-Frame-Options) in seconds — free, no signup."
        />
        <link rel="canonical" href="https://scanoraai.com/ssl-check" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'ScanoraAI SSL & Security Header Checker',
          url: 'https://scanoraai.com/ssl-check',
          applicationCategory: 'SecurityApplication',
          operatingSystem: 'All',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          description: 'Free live TLS certificate chain and HTTP security header grader (HSTS, CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy).',
        })}</script>
      </Helmet>

      <main className="min-h-screen bg-[#080B11] text-white pt-10 pb-20 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold mb-4 border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
              <Lock size={13} />
              Live TLS &amp; HTTP Security Grader
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight mb-3">
              SSL &amp; Security{' '}
              <span
                style={{
                  background: 'linear-gradient(135deg, #00F2FE 0%, #A855F7 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                Headers
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-400 max-w-2xl mx-auto">
              Verify TLS certificate validity, expiry countdown, and 7 browser security headers (HSTS, CSP, X-Frame-Options, Referrer-Policy) in real time.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runCheck();
            }}
            className="bg-[#0D121F] border border-white/10 rounded-2xl p-4 sm:p-5 mb-8"
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={domainInput}
                  onChange={(e) => setDomainInput(e.target.value)}
                  placeholder="Enter domain (e.g. scanoraai.com)"
                  aria-label="Domain name"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#080B11] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, #00F2FE 0%, #6366F1 50%, #A855F7 100%)' }}
              >
                {loading ? 'Scanning…' : 'Check SSL & Headers →'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-3 text-xs text-slate-400">
              <span>Try:</span>
              {['scanoraai.com', 'stripe.com', 'github.com'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setDomainInput(sample);
                    void runCheck(sample);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 hover:border-cyan-400/40 text-slate-300 transition-colors"
                >
                  {sample}
                </button>
              ))}
            </div>

            {error && (
              <div className="mt-4 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-center gap-2">
                <AlertTriangle size={14} />
                {error}
              </div>
            )}
          </form>

          {data && (
            <div className="space-y-8">
              {/* Grade + TLS Summary */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="bg-[#0D121F] border border-white/10 rounded-2xl p-6 flex items-center gap-5">
                  <div
                    className="w-20 h-20 rounded-2xl flex items-center justify-center text-3xl font-black shrink-0 border"
                    style={{
                      borderColor: data.score >= 80 ? 'rgba(16,185,129,0.35)' : data.score >= 50 ? 'rgba(245,158,11,0.35)' : 'rgba(239,68,68,0.35)',
                      background: data.score >= 80 ? 'rgba(16,185,129,0.1)' : data.score >= 50 ? 'rgba(245,158,11,0.1)' : 'rgba(239,68,68,0.1)',
                      color: data.score >= 80 ? '#34d399' : data.score >= 50 ? '#fbbf24' : '#f87171',
                    }}
                  >
                    {data.grade}
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Security Score</div>
                    <div className="text-2xl font-black text-white">{data.score}/100</div>
                    <div className="text-xs text-slate-400 mt-0.5">{data.domain}</div>
                  </div>
                </div>

                <div className="lg:col-span-2 bg-[#0D121F] border border-white/10 rounded-2xl p-6">
                  <h2 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
                    <Shield size={15} className="text-cyan-400" />
                    TLS Certificate Chain
                  </h2>
                  {data.tls.available ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-[#080B11] border border-white/5">
                        <div className="text-slate-500 mb-1">Issuer</div>
                        <div className="font-semibold text-white truncate">{data.tls.issuer}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#080B11] border border-white/5">
                        <div className="text-slate-500 mb-1">Protocol</div>
                        <div className="font-mono font-semibold text-cyan-300">{data.tls.protocol ?? 'TLS'}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#080B11] border border-white/5">
                        <div className="text-slate-500 mb-1">Expires In</div>
                        <div className="font-mono font-semibold text-emerald-300">
                          {data.tls.daysRemaining != null ? `${data.tls.daysRemaining} days` : 'Unknown'}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#080B11] border border-white/5">
                        <div className="text-slate-500 mb-1">Hostname Match</div>
                        <div className="font-semibold text-white">
                          {data.tls.hostnameMatches && !data.tls.selfSigned ? 'Verified' : 'Mismatch / Self-signed'}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-amber-300">Could not establish a TLS handshake on port 443.</p>
                  )}
                </div>
              </div>

              {/* 7 Security Headers */}
              <div className="bg-[#0D121F] border border-white/10 rounded-2xl p-5 sm:p-6">
                <h2 className="text-base font-bold text-white mb-4">HTTP Security Headers (7 Checks)</h2>
                <div className="divide-y divide-white/5">
                  {data.headers.map((h) => (
                    <div key={h.key} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 text-sm font-semibold text-white">
                          {h.present ? (
                            <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                          ) : (
                            <AlertTriangle size={15} className="text-amber-400 shrink-0" />
                          )}
                          {h.label}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5 pl-6">{h.purpose}</p>
                      </div>
                      <div className="pl-6 sm:pl-0 sm:max-w-xs text-right">
                        {h.present ? (
                          <span className="inline-block px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[11px] font-mono truncate max-w-full">
                            {h.value}
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[11px] font-semibold">
                            Missing
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lead-Gen Hooks + Full Audit + Competitor Compare */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[#0D121F] border border-white/10 rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-1.5">
                    <Mail size={15} className="text-cyan-400" />
                    SSL Expiry &amp; Header Alerts
                  </h3>
                  <p className="text-xs text-slate-400 mb-4">
                    Get notified before your TLS certificate expires or security headers drift.
                  </p>
                  {alertSaved ? (
                    <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                      <CheckCircle2 size={14} /> Alert active for {data.domain}.
                    </div>
                  ) : (
                    <form onSubmit={handleAlertSubmit} className="flex gap-2">
                      <input
                        type="email"
                        required
                        value={alertEmail}
                        onChange={(e) => setAlertEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#080B11] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                      />
                      <button
                        type="submit"
                        disabled={alertLoading}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-white/10 hover:bg-white/15 border border-white/15 shrink-0"
                      >
                        {alertLoading ? '…' : 'Notify Me'}
                      </button>
                    </form>
                  )}
                </div>

                <div className="bg-[#0D121F] border border-cyan-500/25 rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-1.5">
                      <Zap size={15} className="text-cyan-400" />
                      Full 18-Signal Audit
                    </h3>
                    <p className="text-xs text-slate-400 mb-4">
                      Check Core Web Vitals, INP, SEO, and accessibility alongside security.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/audit-results?url=${encodeURIComponent(`https://${data.domain}`)}`)}
                      className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5"
                      style={{ background: 'linear-gradient(135deg, #00F2FE 0%, #6366F1 50%, #A855F7 100%)' }}
                    >
                      Run Full Audit <ArrowRight size={13} />
                    </button>
                    <Link
                      to="/audit-compare"
                      className="w-full py-2 px-4 rounded-xl text-xs font-semibold text-slate-300 border border-white/10 hover:bg-white/5 flex items-center justify-center gap-1.5"
                    >
                      <GitCompare size={13} /> Compare vs Competitor
                    </Link>
                  </div>
                </div>

                <div className="bg-[#0D121F] border border-purple-500/25 rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white mb-1.5">
                      Weekly Score Shield ($29/mo)
                    </h3>
                    <p className="text-xs text-slate-400 mb-4">
                      Continuous weekly audits, regression alerts, and white-label PDF reports.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleUpgradeShield}
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-purple-600 hover:bg-purple-500 transition-colors"
                  >
                    Start Weekly Shield →
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
