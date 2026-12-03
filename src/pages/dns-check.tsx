import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';
import {
  Globe,
  Shield,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Search,
  ArrowRight,
  Mail,
  Zap,
  Lock,
  Server,
  Calendar,
} from 'lucide-react';
import { useCart } from '@/contexts/use-cart';
import { WEEKLY_AGENCY_SHIELD_PRODUCT } from '@/lib/evidence-labels';

interface ResolverResult {
  resolverId: string;
  resolverName: string;
  location: string;
  region: string;
  status: 'ok' | 'empty' | 'error';
  latencyMs: number;
  dnssecValidated: boolean;
  records: Array<{ data: string; ttl: number }>;
}

interface PropagationEntry {
  type: string;
  propagationPct: number;
  resolvers: ResolverResult[];
}

interface RdapSummary {
  registrar: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  expiresAt: string | null;
  nameservers: string[];
  statuses: string[];
  dnssecSigned: boolean;
}

interface DnsCheckResponse {
  domain: string;
  checkedAt: string;
  propagation: PropagationEntry[];
  securityPosture: {
    hasSpf: boolean;
    spfRecord: string | null;
    hasDmarc: boolean;
    dmarcRecord: string | null;
    dnssecEnabled: boolean;
    soaPresent: boolean;
  };
  history: {
    rdap: RdapSummary | null;
    subdomains: Array<{ host: string; ip: string }>;
    certificates: Array<{
      issuer: string;
      commonName: string;
      notBefore: string;
      notAfter: string;
      dnsNames?: string[];
    }>;
    waybackFirstSeen: string | null;
    waybackLastSeen: string | null;
  };
}

const RECORD_TYPES = ['ALL', 'A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME', 'SOA', 'CAA'] as const;

const RECORD_HINTS: Record<string, string> = {
  A: 'Main website IPv4 address (where visitors go)',
  AAAA: 'IPv6 address for modern networks',
  MX: 'Mail servers that receive your domain’s email',
  TXT: 'Verification & anti-spam rules (SPF, Google, etc.)',
  NS: 'Nameservers (the company managing your DNS)',
  CNAME: 'Alias pointing one domain name to another',
  SOA: 'Primary DNS zone authority & refresh timers',
  CAA: 'Certificate authorities allowed to issue SSL for you',
};

export default function DnsCheckPage() {
  const navigate = useNavigate();
  const { clearCart, addItem } = useCart();

  const [domainInput, setDomainInput] = useState('');
  const [recordType, setRecordType] = useState<string>('ALL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DnsCheckResponse | null>(null);

  const [watchEmail, setWatchEmail] = useState('');
  const [watchSubmitted, setWatchSubmitted] = useState(false);
  const [watchLoading, setWatchLoading] = useState(false);

  async function runCheck(targetDomain?: string, targetType?: string) {
    const d = (targetDomain ?? domainInput).trim();
    const rt = targetType ?? recordType;
    if (!d) {
      setError('Enter a domain name to inspect (e.g. scanoraai.com).');
      return;
    }
    setLoading(true);
    setError(null);
    setWatchSubmitted(false);
    try {
      const res = await fetch('/api/dns-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: d, recordType: rt }),
      });
      const json = (await res.json()) as DnsCheckResponse & { error?: string };
      if (!res.ok) {
        setError(json.error ?? 'DNS lookup failed. Please check the domain and try again.');
        setData(null);
      } else {
        setData(json);
      }
    } catch {
      setError('Network error while checking DNS propagation. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleWatchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!watchEmail.trim() || !data?.domain) return;
    setWatchLoading(true);
    try {
      await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: watchEmail.trim(),
          url: `https://${data.domain}`,
          source: 'dns-propagation-watch',
          optInTips: true,
        }),
      });
      setWatchSubmitted(true);
    } catch {
      // ignore
    } finally {
      setWatchLoading(false);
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
        <title>DNS Propagation &amp; DNS History Checker | ScanoraAI</title>
        <meta
          name="description"
          content="Check global DNS propagation across 7 regional resolvers (North America, Europe, Asia) plus WHOIS/RDAP, subdomains, and SSL certificate history."
        />
        <link rel="canonical" href="https://scanoraai.com/dns-check" />
        <script type="application/ld+json">{JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'ScanoraAI DNS Propagation & History Checker',
          url: 'https://scanoraai.com/dns-check',
          applicationCategory: 'DeveloperApplication',
          operatingSystem: 'All',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          description: 'Free global DNS propagation checker (A, AAAA, MX, TXT, NS, CNAME, SOA, CAA) with WHOIS/RDAP, subdomain discovery, and SSL certificate history.',
        })}</script>
      </Helmet>

      <main className="min-h-screen bg-[#080B11] text-white pt-10 pb-20 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold mb-4 border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
              <Globe size={13} />
              7 Global Resolvers · WHOIS/RDAP · Subdomain &amp; Cert History
            </div>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight mb-3">
              DNS Propagation &amp;{' '}
              <span
                style={{
                  background: 'linear-gradient(135deg, #00F2FE 0%, #A855F7 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                History
              </span>
            </h1>
            <p className="text-sm sm:text-base text-slate-400 max-w-2xl mx-auto">
              Verify A, AAAA, MX, TXT, NS, CNAME, SOA, and CAA propagation across North America, Europe, and Asia — plus inspect WHOIS history, subdomains, and SSL issuances.
            </p>
          </div>

          {/* Search Form */}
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

              <select
                value={recordType}
                onChange={(e) => setRecordType(e.target.value)}
                aria-label="DNS Record Type"
                className="px-4 py-3 rounded-xl bg-[#080B11] border border-white/10 text-sm font-semibold text-white focus:outline-none focus:border-cyan-400"
              >
                {RECORD_TYPES.map((rt) => (
                  <option key={rt} value={rt}>
                    {rt === 'ALL' ? 'All Records' : `${rt} Record`}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                disabled={loading}
                className="px-6 py-3 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, #00F2FE 0%, #6366F1 50%, #A855F7 100%)' }}
              >
                {loading ? 'Checking…' : 'Check DNS →'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-3 text-xs text-slate-400">
              <span>Try:</span>
              {['scanoraai.com', 'stripe.com', 'vercel.com'].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setDomainInput(sample);
                    void runCheck(sample, recordType);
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
              {/* Plain-English Beginner Summary */}
              {(() => {
                const aEntry = data.propagation.find((p) => p.type === 'A') ?? data.propagation[0];
                const pct = aEntry?.propagationPct ?? 0;
                const spfOk = data.securityPosture.hasSpf;
                const dmarcOk = data.securityPosture.hasDmarc;
                return (
                  <div className="rounded-2xl border border-cyan-500/20 bg-[#0D121F] p-5">
                    <div className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-1.5">
                      Plain-English Summary
                    </div>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      {pct >= 80 ? (
                        <><strong>{data.domain}</strong> is live and reachable across <strong>{pct}%</strong> of global DNS servers.</>
                      ) : pct > 0 ? (
                        <><strong>{data.domain}</strong> is partially propagated (<strong>{pct}%</strong> of global servers) — recent DNS changes may still be rolling out.</>
                      ) : (
                        <>No active <strong>{aEntry?.type ?? 'DNS'}</strong> records were found for <strong>{data.domain}</strong> on global resolvers.</>
                      )}{' '}
                      {spfOk && dmarcOk
                        ? 'Your email anti-spoofing protection (SPF & DMARC) is active.'
                        : 'Adding missing SPF or DMARC records will help keep your emails out of spam folders.'}
                      {data.history.rdap?.registrar ? ` Registered with ${data.history.rdap.registrar}.` : ''}
                    </p>
                  </div>
                );
              })()}

              {/* Security Posture + Full Audit CTA */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 bg-[#0D121F] border border-white/10 rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-white flex items-center gap-2">
                      <Shield size={15} className="text-cyan-400" />
                      DNS &amp; Email Security Posture ({data.domain})
                    </h2>
                    <span className="text-[11px] font-mono text-slate-400">
                      {new Date(data.checkedAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {[
                      { label: 'SPF Record', hint: 'Stops spammers faking your email', ok: data.securityPosture.hasSpf },
                      { label: 'DMARC Policy', hint: 'Protects your brand from phishing', ok: data.securityPosture.hasDmarc },
                      { label: 'DNSSEC', hint: 'Prevents DNS record tampering', ok: data.securityPosture.dnssecEnabled },
                      { label: 'SOA Authority', hint: 'Primary DNS zone record', ok: data.securityPosture.soaPresent },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="p-3 rounded-xl border bg-[#080B11]"
                        style={{
                          borderColor: item.ok ? 'rgba(16,185,129,0.28)' : 'rgba(245,158,11,0.25)',
                        }}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold mb-1">
                          {item.ok ? (
                            <CheckCircle2 size={13} className="text-emerald-400" />
                          ) : (
                            <AlertTriangle size={13} className="text-amber-400" />
                          )}
                          <span className={item.ok ? 'text-emerald-300' : 'text-amber-300'}>
                            {item.ok ? 'Healthy' : 'Missing'}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-white">{item.label}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{item.hint}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#0D121F] border border-cyan-500/25 rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-1">
                      Next Step
                    </div>
                    <h3 className="text-base font-bold text-white mb-1.5">
                      Audit {data.domain} in 18 Signals
                    </h3>
                    <p className="text-xs text-slate-400 mb-4">
                      Check Core Web Vitals, INP, SEO, accessibility, and TLS security in one full report.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/audit-results?url=${encodeURIComponent(`https://${data.domain}`)}`)}
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-opacity hover:opacity-90"
                    style={{ background: 'linear-gradient(135deg, #00F2FE 0%, #6366F1 50%, #A855F7 100%)' }}
                  >
                    <Zap size={13} fill="white" />
                    Run Free Full Audit <ArrowRight size={13} />
                  </button>
                </div>
              </div>

              {/* Global Propagation Matrix */}
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Globe size={17} className="text-cyan-400" />
                  Global DNS Propagation (7 Resolvers)
                </h2>

                <div className="space-y-4">
                  {data.propagation.map((entry) => (
                    <div
                      key={entry.type}
                      className="bg-[#0D121F] border border-white/10 rounded-2xl overflow-hidden"
                    >
                      <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 font-mono text-xs font-bold">
                            {entry.type}
                          </span>
                          <span className="text-xs text-slate-300 font-medium">
                            {RECORD_HINTS[entry.type] ?? `${entry.type} DNS records`}
                          </span>
                          <span className="text-xs text-slate-500">
                            · {entry.propagationPct}% propagated ({entry.resolvers.length} resolvers)
                          </span>
                        </div>
                        <div className="w-24 h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${entry.propagationPct}%`,
                              background: 'linear-gradient(90deg, #00F2FE, #A855F7)',
                            }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/10">
                        {entry.resolvers.map((res) => (
                          <div key={res.resolverId} className="p-4 flex flex-col gap-1.5 border-b border-white/5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <span className="text-xs font-bold text-white">{res.resolverName}</span>
                                <span className="text-[11px] text-slate-500 ml-2">{res.location}</span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-slate-400">{res.region}</span>
                                <span className="text-[11px] font-mono text-slate-400">{res.latencyMs}ms</span>
                              </div>
                            </div>

                            {res.records.length > 0 ? (
                              <div className="space-y-1 mt-1">
                                {res.records.slice(0, 4).map((rec, idx) => (
                                  <div
                                    key={idx}
                                    className="flex items-center justify-between gap-2 text-xs font-mono bg-[#080B11] px-2.5 py-1.5 rounded-lg border border-white/5"
                                  >
                                    <span className="text-emerald-300 truncate">{rec.data}</span>
                                    <span className="text-slate-500 shrink-0">TTL {rec.ttl}s</span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-xs text-slate-500 italic mt-1">
                                {res.status === 'error' ? 'Resolver timeout / unreachable' : 'No records found'}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* WHOIS / RDAP Registration & Nameservers */}
              {data.history.rdap && (
                <div className="bg-[#0D121F] border border-white/10 rounded-2xl p-5 sm:p-6">
                  <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
                    <Calendar size={17} className="text-cyan-400" />
                    Domain Registration &amp; Nameserver History (RDAP)
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 text-xs">
                    <div className="p-3 rounded-xl bg-[#080B11] border border-white/5">
                      <div className="text-slate-500 mb-1">Registrar</div>
                      <div className="font-semibold text-white truncate">{data.history.rdap.registrar ?? 'Registry Protected'}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#080B11] border border-white/5">
                      <div className="text-slate-500 mb-1">Registered</div>
                      <div className="font-mono font-semibold text-cyan-300">{data.history.rdap.createdAt ?? '—'}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#080B11] border border-white/5">
                      <div className="text-slate-500 mb-1">Last Updated</div>
                      <div className="font-mono font-semibold text-white">{data.history.rdap.updatedAt ?? '—'}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#080B11] border border-white/5">
                      <div className="text-slate-500 mb-1">Expires</div>
                      <div className="font-mono font-semibold text-emerald-300">{data.history.rdap.expiresAt ?? '—'}</div>
                    </div>
                  </div>
                  {data.history.rdap.nameservers.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-slate-400 font-semibold">Authoritative Nameservers:</span>
                      {data.history.rdap.nameservers.map((ns) => (
                        <span key={ns} className="px-2.5 py-1 rounded-lg bg-[#080B11] border border-white/10 font-mono text-slate-300">
                          {ns}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Subdomains & Historical IP Map */}
              {data.history.subdomains.length > 0 && (
                <div className="bg-[#0D121F] border border-white/10 rounded-2xl p-5 sm:p-6">
                  <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
                    <Server size={17} className="text-cyan-400" />
                    Discovered Subdomains &amp; IP Mapping ({data.history.subdomains.length})
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {data.history.subdomains.map((sub) => (
                      <div
                        key={`${sub.host}-${sub.ip}`}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#080B11] border border-white/5 text-xs font-mono"
                      >
                        <span className="text-slate-200 truncate">{sub.host}</span>
                        <span className="text-cyan-300 shrink-0">{sub.ip}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Certificate Transparency & Wayback History */}
              <div className="bg-[#0D121F] border border-white/10 rounded-2xl p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Clock size={17} className="text-purple-400" />
                    SSL Certificate &amp; Archive History
                  </h2>
                  {data.history.waybackFirstSeen && (
                    <span className="text-xs font-mono text-slate-400">
                      First archived: <strong className="text-white">{data.history.waybackFirstSeen}</strong>
                      {data.history.waybackLastSeen ? ` · Latest: ${data.history.waybackLastSeen}` : ''}
                    </span>
                  )}
                </div>

                {data.history.certificates.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="text-slate-400 border-b border-white/10">
                          <th className="py-2.5 pr-4 font-semibold">Issued</th>
                          <th className="py-2.5 pr-4 font-semibold">Expires</th>
                          <th className="py-2.5 pr-4 font-semibold">Certificate Authority</th>
                          <th className="py-2.5 font-semibold">Common Name</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {data.history.certificates.map((cert, i) => (
                          <tr key={i}>
                            <td className="py-2.5 pr-4 font-mono text-cyan-300">{cert.notBefore}</td>
                            <td className="py-2.5 pr-4 font-mono text-slate-400">{cert.notAfter}</td>
                            <td className="py-2.5 pr-4 text-white">{cert.issuer}</td>
                            <td className="py-2.5 font-mono text-slate-300">{cert.commonName}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    No historical Certificate Transparency records returned for {data.domain} right now.
                  </p>
                )}
              </div>

              {/* Lead-Gen Capture + Weekly Shield Upsell */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#0D121F] border border-white/10 rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-1.5">
                    <Mail size={15} className="text-cyan-400" />
                    Get DNS &amp; Propagation Alerts
                  </h3>
                  <p className="text-xs text-slate-400 mb-4">
                    Migrating servers? Enter your email to receive a full DNS + security snapshot and weekly domain health tips.
                  </p>
                  {watchSubmitted ? (
                    <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                      <CheckCircle2 size={14} />
                      Saved! We&apos;ll watch {data.domain} and send your report.
                    </div>
                  ) : (
                    <form onSubmit={handleWatchSubmit} className="flex gap-2">
                      <input
                        type="email"
                        required
                        value={watchEmail}
                        onChange={(e) => setWatchEmail(e.target.value)}
                        placeholder="you@company.com"
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#080B11] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                      />
                      <button
                        type="submit"
                        disabled={watchLoading}
                        className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-white/10 hover:bg-white/15 border border-white/15 transition-colors"
                      >
                        {watchLoading ? 'Saving…' : 'Notify Me'}
                      </button>
                    </form>
                  )}
                </div>

                <div className="bg-[#0D121F] border border-purple-500/25 rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-1.5">
                      <Lock size={15} className="text-purple-400" />
                      Weekly Score Shield + Agency Pass ($29/mo)
                    </h3>
                    <p className="text-xs text-slate-400 mb-4">
                      Automated weekly audits, Core Web Vitals regression alerts, and unlimited white-label PDF reports for clients.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleUpgradeShield}
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-white transition-opacity hover:opacity-90"
                    style={{ background: 'linear-gradient(135deg, #00F2FE 0%, #6366F1 50%, #A855F7 100%)' }}
                  >
                    Start Weekly Shield ($29/mo) →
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
