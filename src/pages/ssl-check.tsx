import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Shield,
  CheckCircle2,
  AlertTriangle,
  Search,
  ArrowRight,
  Mail,
  Zap,
  GitCompare,
  Globe,
  Lock,
} from 'lucide-react';
import { useCart } from '@/contexts/use-cart';
import { WEEKLY_AGENCY_SHIELD_PRODUCT } from '@/lib/evidence-labels';
import DomainToolsBar from '@/components/DomainToolsBar';

interface SslCheckResponse {
  domain: string;
  checkedAt: string;
  score: number;
  tlsScore?: number;
  headerScore?: number;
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
    chainTrusted?: boolean;
    chainLength?: number;
    protocol: string | null;
    cipher?: string | null;
    sans?: string[];
    fingerprint256?: string | null;
  };
  httpRedirect?: {
    redirectsToHttps: boolean;
    statusCode: number | null;
    location: string | null;
  };
  hstsQuality?: {
    present: boolean;
    maxAgeSeconds: number;
    includeSubDomains: boolean;
    preload: boolean;
    strong: boolean;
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
  const [searchParams] = useSearchParams();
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

  useEffect(() => {
    const qDomain = searchParams.get('domain');
    if (qDomain && !data && !loading) {
      setDomainInput(qDomain);
      void runCheck(qDomain);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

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
          content="Inspect TLS certificate expiry, issuer, protocol, SANs, HTTP-to-HTTPS redirect, and 7 critical HTTP security headers (HSTS, CSP, X-Frame-Options) in seconds — free, no signup."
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

      <main className="min-h-screen pt-12 pb-20 px-4 sm:px-6" style={{ background: 'var(--color-paper)', color: 'var(--color-ink)' }}>
        <div className="max-w-5xl mx-auto">
          <div className="mb-10 border-b pb-8" style={{ borderColor: 'var(--color-rule)' }}>
            <p className="text-xs uppercase tracking-[0.16em] mb-3 font-semibold" style={{ color: 'var(--color-accent)' }}>
              Live TLS Certificate · Cipher Suite · HSTS &amp; Security Headers
            </p>
            <h1 className="hm-display text-5xl sm:text-7xl mb-3" style={{ color: 'var(--color-ink)' }}>
              SSL and Security Headers
            </h1>
            <p className="text-base max-w-2xl" style={{ color: 'var(--color-ink-2)' }}>
              Verify TLS certificate validity, expiry countdown, SAN coverage, HTTP-to-HTTPS redirect enforcement, and 7 browser security headers in real time.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runCheck();
            }}
            className="border p-4 sm:p-5 mb-8"
            style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-rule)' }}
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-muted)' }} />
                <input
                  type="text"
                  value={domainInput}
                  onChange={(e) => setDomainInput(e.target.value)}
                  placeholder="Enter domain (e.g. scanoraai.com)"
                  aria-label="Domain name"
                  className="hm-input pl-11"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="hm-btn hm-btn-primary px-6 whitespace-nowrap disabled:opacity-60"
              >
                {loading ? 'Scanning…' : 'Check SSL and Headers'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-3 text-xs" style={{ color: 'var(--color-muted)' }}>
              <span>Try:</span>
              {['scanoraai.com', 'stripe.com', 'github.com', 'vercel.com'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setDomainInput(sample);
                    void runCheck(sample);
                  }}
                  className="px-2.5 py-1 border transition-colors hover:border-[var(--color-accent)]"
                  style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)', color: 'var(--color-ink-2)' }}
                >
                  {sample}
                </button>
              ))}
            </div>

            {error && (
              <div
                className="mt-4 px-4 py-3 border text-xs flex items-center gap-2"
                style={{ background: 'color-mix(in oklab, var(--color-error) 10%, transparent)', borderColor: 'var(--color-error)', color: 'var(--color-error)' }}
              >
                <AlertTriangle size={14} />
                {error}
              </div>
            )}
          </form>

          {data && (
            <div className="space-y-8">
              <DomainToolsBar domain={data.domain} activeTool="ssl" />

              {/* Grade + TLS Summary */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="sc-spotlight border p-6 flex items-center gap-5" style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-rule)' }}>
                  <div
                    className="w-20 h-20 flex items-center justify-center hm-display text-4xl shrink-0 border"
                    style={{
                      borderColor: data.score >= 80 ? 'var(--color-success)' : data.score >= 50 ? 'var(--color-accent)' : 'var(--color-error)',
                      background: 'var(--color-paper)',
                      color: data.score >= 80 ? 'var(--color-success)' : data.score >= 50 ? 'var(--color-accent)' : 'var(--color-error)',
                    }}
                  >
                    {data.grade}
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-wider font-semibold" style={{ color: 'var(--color-muted)' }}>Security Score</div>
                    <div className="text-2xl font-bold num" style={{ color: 'var(--color-ink)' }}>{data.score}/100</div>
                    <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--color-ink-2)' }}>{data.domain}</div>
                    {data.tlsScore != null && data.headerScore != null && (
                      <div className="text-[11px] font-mono num mt-1.5" style={{ color: 'var(--color-muted)' }}>
                        TLS {data.tlsScore}/60 · Headers {data.headerScore}/40
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-2 border p-6" style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-rule)' }}>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="hm-title text-lg flex items-center gap-2" style={{ color: 'var(--color-ink)' }}>
                      <Shield size={16} style={{ color: 'var(--color-accent)' }} />
                      TLS Certificate Chain
                    </h2>
                    {data.httpRedirect && (
                      <span
                        className="text-[11px] px-2 py-0.5 border font-mono"
                        style={{
                          borderColor: data.httpRedirect.redirectsToHttps ? 'var(--color-success)' : 'var(--color-accent)',
                          color: data.httpRedirect.redirectsToHttps ? 'var(--color-success)' : 'var(--color-accent)',
                        }}
                      >
                        HTTP→HTTPS: {data.httpRedirect.redirectsToHttps ? `${data.httpRedirect.statusCode} Enforced` : 'Not Enforced'}
                      </span>
                    )}
                  </div>
                  {data.tls.available ? (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div className="p-3 border" style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>
                          <div className="mb-1" style={{ color: 'var(--color-muted)' }}>Issuer</div>
                          <div className="font-semibold truncate" style={{ color: 'var(--color-ink)' }}>{data.tls.issuer}</div>
                        </div>
                        <div className="p-3 border" style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>
                          <div className="mb-1" style={{ color: 'var(--color-muted)' }}>Protocol</div>
                          <div className="font-mono font-semibold" style={{ color: 'var(--color-accent)' }}>{data.tls.protocol ?? 'TLS'}</div>
                        </div>
                        <div className="p-3 border" style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>
                          <div className="mb-1" style={{ color: 'var(--color-muted)' }}>Expires In</div>
                          <div className="font-mono font-semibold num" style={{ color: (data.tls.daysRemaining ?? 0) > 14 ? 'var(--color-success)' : 'var(--color-error)' }}>
                            {data.tls.daysRemaining != null ? `${data.tls.daysRemaining} days` : 'Unknown'}
                          </div>
                        </div>
                        <div className="p-3 border" style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>
                          <div className="mb-1" style={{ color: 'var(--color-muted)' }}>Hostname Match</div>
                          <div className="font-semibold" style={{ color: data.tls.hostnameMatches && !data.tls.selfSigned ? 'var(--color-success)' : 'var(--color-error)' }}>
                            {data.tls.hostnameMatches && !data.tls.selfSigned ? 'Verified' : 'Mismatch / Self-signed'}
                          </div>
                        </div>
                      </div>

                      {(data.tls.cipher || (data.tls.sans && data.tls.sans.length > 0)) && (
                        <div className="mt-3 pt-3 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono" style={{ borderColor: 'var(--color-rule)', color: 'var(--color-muted)' }}>
                          {data.tls.cipher && <span>Cipher: <strong style={{ color: 'var(--color-ink-2)' }}>{data.tls.cipher}</strong></span>}
                          {data.tls.sans && data.tls.sans.length > 0 && (
                            <span className="truncate max-w-full">SANs ({data.tls.sans.length}): {data.tls.sans.slice(0, 4).join(', ')}{data.tls.sans.length > 4 ? ` +${data.tls.sans.length - 4}` : ''}</span>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-xs" style={{ color: 'var(--color-accent)' }}>Could not establish a TLS handshake on port 443.</p>
                  )}
                </div>
              </div>

              {/* 7 Security Headers */}
              <div className="border p-5 sm:p-6" style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-rule)' }}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="hm-title text-xl" style={{ color: 'var(--color-ink)' }}>HTTP Security Headers (7 Checks)</h2>
                  {data.hstsQuality?.present && (
                    <span className="text-xs font-mono" style={{ color: data.hstsQuality.strong ? 'var(--color-success)' : 'var(--color-accent)' }}>
                      HSTS max-age: {Math.round(data.hstsQuality.maxAgeSeconds / 86400)}d
                      {data.hstsQuality.includeSubDomains ? ' · includeSubDomains' : ''}
                      {data.hstsQuality.preload ? ' · preload' : ''}
                    </span>
                  )}
                </div>
                <div className="divide-y" style={{ borderColor: 'var(--color-rule)' }}>
                  {data.headers.map((h) => (
                    <div key={h.key} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--color-ink)' }}>
                          {h.present ? (
                            <CheckCircle2 size={15} style={{ color: 'var(--color-success)' }} className="shrink-0" />
                          ) : (
                            <AlertTriangle size={15} style={{ color: 'var(--color-accent)' }} className="shrink-0" />
                          )}
                          {h.label}
                        </div>
                        <p className="text-xs mt-0.5 pl-6" style={{ color: 'var(--color-muted)' }}>{h.purpose}</p>
                      </div>
                      <div className="pl-6 sm:pl-0 sm:max-w-xs text-right">
                        {h.present ? (
                          <span
                            className="inline-block px-2.5 py-1 border text-[11px] font-mono truncate max-w-full"
                            style={{ background: 'var(--color-paper)', borderColor: 'var(--color-success)', color: 'var(--color-success)' }}
                          >
                            {h.value}
                          </span>
                        ) : (
                          <span
                            className="inline-block px-2.5 py-1 border text-[11px] font-semibold"
                            style={{ background: 'var(--color-paper)', borderColor: 'var(--color-accent)', color: 'var(--color-accent)' }}
                          >
                            Missing
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lead-Gen Hooks + One-Stop Cross Links */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="border p-5" style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-rule)' }}>
                  <h3 className="hm-title text-lg flex items-center gap-2 mb-1.5" style={{ color: 'var(--color-ink)' }}>
                    <Mail size={15} style={{ color: 'var(--color-accent)' }} />
                    SSL Expiry &amp; Header Alerts
                  </h3>
                  <p className="text-xs mb-4" style={{ color: 'var(--color-ink-2)' }}>
                    Get notified before your TLS certificate expires or security headers drift.
                  </p>
                  {alertSaved ? (
                    <div className="px-3 py-2 border text-xs flex items-center gap-2" style={{ borderColor: 'var(--color-success)', color: 'var(--color-success)' }}>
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
                        className="hm-input flex-1 min-w-0 !min-h-[40px] text-xs"
                      />
                      <button
                        type="submit"
                        disabled={alertLoading}
                        className="hm-btn !min-h-[40px] px-3.5 text-xs shrink-0"
                      >
                        {alertLoading ? '…' : 'Notify Me'}
                      </button>
                    </form>
                  )}
                </div>

                <div className="border p-5 flex flex-col justify-between" style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-rule)' }}>
                  <div>
                    <h3 className="hm-title text-lg flex items-center gap-2 mb-1.5" style={{ color: 'var(--color-ink)' }}>
                      <Zap size={15} style={{ color: 'var(--color-accent)' }} />
                      One-Stop Diagnostics
                    </h3>
                    <p className="text-xs mb-4" style={{ color: 'var(--color-ink-2)' }}>
                      Run the 18-signal audit, check global DNS propagation, or benchmark against a competitor.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/audit-results?url=${encodeURIComponent(`https://${data.domain}`)}`)}
                      className="hm-btn hm-btn-primary w-full text-sm"
                    >
                      Run Full Audit <ArrowRight size={13} />
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        to={`/dns-check?domain=${encodeURIComponent(data.domain)}`}
                        className="hm-btn !min-h-[38px] text-xs"
                      >
                        <Globe size={12} /> DNS Check
                      </Link>
                      <Link
                        to="/audit-compare"
                        className="hm-btn !min-h-[38px] text-xs"
                      >
                        <GitCompare size={12} /> Compare
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="border p-5 flex flex-col justify-between" style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-accent)' }}>
                  <div>
                    <h3 className="hm-title text-lg flex items-center gap-2 mb-1.5" style={{ color: 'var(--color-ink)' }}>
                      <Lock size={15} style={{ color: 'var(--color-accent)' }} />
                      Weekly Score Shield ($29/mo)
                    </h3>
                    <p className="text-xs mb-4" style={{ color: 'var(--color-ink-2)' }}>
                      Continuous weekly audits, regression alerts, and white-label PDF reports.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleUpgradeShield}
                    className="hm-btn hm-btn-primary w-full text-sm"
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
