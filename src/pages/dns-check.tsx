import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
  Copy,
  Check,
  Download,
  KeyRound,
} from 'lucide-react';
import { useCart } from '@/contexts/use-cart';
import { WEEKLY_AGENCY_SHIELD_PRODUCT } from '@/lib/evidence-labels';
import DomainToolsBar from '@/components/DomainToolsBar';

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
  consensusPct?: number;
  hasConflict?: boolean;
  isGeoRouted?: boolean;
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

interface DkimFinding {
  selector: string;
  record: string;
  keyType: string;
  keyLengthBits: number | null;
}

interface DnsCheckResponse {
  domain: string;
  checkedAt: string;
  healthScore?: number;
  healthGrade?: string;
  propagation: PropagationEntry[];
  securityPosture: {
    hasSpf: boolean;
    spfRecord: string | null;
    spfPolicy?: string;
    spfLookupCount?: number;
    spfMultipleRecords?: boolean;
    spfUsesPtr?: boolean;
    hasDmarc: boolean;
    dmarcRecord: string | null;
    dmarcPolicy?: string;
    dmarcSubdomainPolicy?: string | null;
    dmarcPct?: number;
    dmarcRua?: string | null;
    dkim?: {
      checkedSelectors: string[];
      found: DkimFinding[];
    };
    hasMtaSts?: boolean;
    mtaStsRecord?: string | null;
    hasTlsRpt?: boolean;
    tlsRptRecord?: string | null;
    hasBimi?: boolean;
    bimiRecord?: string | null;
    dnssecEnabled: boolean;
    dsPresent?: boolean;
    soaPresent: boolean;
    caaPresent?: boolean;
    nsCount?: number;
    nsRedundant?: boolean;
    mxCount?: number;
    ipv6Ready?: boolean;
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

const RECORD_TYPES = ['ALL', 'A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME', 'SOA', 'CAA', 'DS'] as const;

const RECORD_HINTS: Record<string, string> = {
  A: 'Main website IPv4 address (where visitors go)',
  AAAA: 'IPv6 address for modern networks',
  MX: 'Mail servers that receive your domain’s email',
  TXT: 'Verification & anti-spam rules (SPF, Google, etc.)',
  NS: 'Nameservers (the company managing your DNS)',
  CNAME: 'Alias pointing one domain name to another',
  SOA: 'Primary DNS zone authority & refresh timers',
  CAA: 'Certificate authorities allowed to issue SSL for you',
  DS: 'Delegation Signer record for DNSSEC chain of trust',
};

export default function DnsCheckPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { clearCart, addItem } = useCart();

  const [domainInput, setDomainInput] = useState('');
  const [recordType, setRecordType] = useState<string>('ALL');
  const [dkimSelector, setDkimSelector] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DnsCheckResponse | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [subdomainFilter, setSubdomainFilter] = useState('');

  const [watchEmail, setWatchEmail] = useState('');
  const [watchSubmitted, setWatchSubmitted] = useState(false);
  const [watchLoading, setWatchLoading] = useState(false);

  async function runCheck(targetDomain?: string, targetType?: string, targetSelector?: string) {
    const d = (targetDomain ?? domainInput).trim();
    const rt = targetType ?? recordType;
    const sel = (targetSelector ?? dkimSelector).trim();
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
        body: JSON.stringify({ domain: d, recordType: rt, ...(sel ? { dkimSelector: sel } : {}) }),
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

  useEffect(() => {
    const qDomain = searchParams.get('domain');
    if (qDomain && !data && !loading) {
      setDomainInput(qDomain);
      void runCheck(qDomain, 'ALL');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  function copyValue(key: string, value: string) {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  }

  function exportJson() {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.domain}-dns-report.json`;
    a.click();
    URL.revokeObjectURL(url);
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

  const filteredSubdomains = data?.history.subdomains.filter((s) =>
    !subdomainFilter.trim()
      ? true
      : s.host.toLowerCase().includes(subdomainFilter.toLowerCase()) || s.ip.includes(subdomainFilter.trim()),
  ) ?? [];

  return (
    <>
      <Helmet>
        <title>DNS Propagation, Email Auth &amp; History Checker | ScanoraAI</title>
        <meta
          name="description"
          content="Check global DNS propagation across 7 regional resolvers, SPF/DKIM/DMARC/MTA-STS email security, DNSSEC, WHOIS/RDAP, subdomains, and SSL certificate history."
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
          description: 'Free global DNS propagation checker (A, AAAA, MX, TXT, NS, CNAME, SOA, CAA, DS) with SPF/DKIM/DMARC validation, WHOIS/RDAP, subdomain discovery, and SSL certificate history.',
        })}</script>
      </Helmet>

      <main className="min-h-screen pt-12 pb-20 px-4 sm:px-6" style={{ background: 'var(--color-paper)', color: 'var(--color-ink)' }}>
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="mb-10 border-b pb-8" style={{ borderColor: 'var(--color-rule)' }}>
            <p className="text-xs uppercase tracking-[0.16em] mb-3 font-semibold" style={{ color: 'var(--color-accent)' }}>
              Global DNS Resolvers · Email Security · Zone Health · CT Logs
            </p>
            <h1 className="hm-display text-5xl sm:text-7xl mb-3" style={{ color: 'var(--color-ink)' }}>
              DNS Propagation and History
            </h1>
            <p className="text-base max-w-2xl" style={{ color: 'var(--color-ink-2)' }}>
              Verify global record consensus across 7 resolvers, audit SPF (10-lookup limit), DKIM selectors, DMARC, MTA-STS, DNSSEC, WHOIS/RDAP, subdomains, and SSL certificate history.
            </p>
          </div>

          {/* Search Form */}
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

              <select
                value={recordType}
                onChange={(e) => setRecordType(e.target.value)}
                aria-label="DNS Record Type"
                className="hm-input sm:w-40"
              >
                {RECORD_TYPES.map((rt) => (
                  <option key={rt} value={rt}>
                    {rt === 'ALL' ? 'All Records' : `${rt} Record`}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={dkimSelector}
                onChange={(e) => setDkimSelector(e.target.value)}
                placeholder="DKIM selector (opt.)"
                aria-label="Optional DKIM selector"
                className="hm-input sm:w-44"
              />

              <button
                type="submit"
                disabled={loading}
                className="hm-btn hm-btn-primary px-6 whitespace-nowrap disabled:opacity-60"
              >
                {loading ? 'Checking…' : 'Check DNS'}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 mt-3 text-xs" style={{ color: 'var(--color-muted)' }}>
              <div className="flex flex-wrap items-center gap-2">
                <span>Try:</span>
                {['scanoraai.com', 'stripe.com', 'vercel.com', 'github.com'].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setDomainInput(sample);
                      void runCheck(sample, recordType);
                    }}
                    className="px-2.5 py-1 border transition-colors hover:border-[var(--color-accent)]"
                    style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)', color: 'var(--color-ink-2)' }}
                  >
                    {sample}
                  </button>
                ))}
              </div>
              {data && (
                <button
                  type="button"
                  onClick={exportJson}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 border transition-colors hover:border-[var(--color-accent)]"
                  style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)', color: 'var(--color-ink-2)' }}
                >
                  <Download size={12} /> Export JSON
                </button>
              )}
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
              <DomainToolsBar domain={data.domain} activeTool="dns" />

              {/* Plain-English Summary + Health Grade */}
              {(() => {
                const aEntry = data.propagation.find((p) => p.type === 'A') ?? data.propagation[0];
                const pct = aEntry?.isGeoRouted ? aEntry.propagationPct : (aEntry?.consensusPct ?? aEntry?.propagationPct ?? 0);
                const spfOk = data.securityPosture.hasSpf && !data.securityPosture.spfMultipleRecords && (data.securityPosture.spfLookupCount ?? 0) <= 10;
                const dmarcOk = data.securityPosture.hasDmarc;
                const dkimCount = data.securityPosture.dkim?.found.length ?? 0;
                const score = data.healthScore;
                const grade = data.healthGrade;
                return (
                  <div className="sc-spotlight border p-5 flex flex-col sm:flex-row sm:items-center gap-5" style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-accent)' }}>
                    {score != null && grade && (
                      <div
                        className="w-16 h-16 shrink-0 border flex flex-col items-center justify-center"
                        style={{
                          background: 'var(--color-paper)',
                          borderColor: score >= 80 ? 'var(--color-success)' : score >= 50 ? 'var(--color-accent)' : 'var(--color-error)',
                        }}
                      >
                        <span className="hm-display text-2xl leading-none" style={{ color: score >= 80 ? 'var(--color-success)' : score >= 50 ? 'var(--color-accent)' : 'var(--color-error)' }}>
                          {grade}
                        </span>
                        <span className="text-[10px] font-mono num mt-0.5" style={{ color: 'var(--color-muted)' }}>{score}/100</span>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <div className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--color-accent)' }}>
                          Executive DNS Summary · {data.domain}
                        </div>
                        <span className="text-[11px] font-mono num" style={{ color: 'var(--color-muted)' }}>
                          Checked {new Date(data.checkedAt).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed" style={{ color: 'var(--color-ink)' }}>
                        {pct >= 80 ? (
                          <><strong>{data.domain}</strong> is live across <strong className="num">{pct}%</strong> of global DNS resolvers{aEntry?.isGeoRouted ? ' (Geo-routed / Anycast IPs)' : ''}.</>
                        ) : pct > 0 ? (
                          <><strong>{data.domain}</strong> is partially propagated (<strong className="num">{pct}%</strong>) — recent DNS changes may still be rolling out.</>
                        ) : (
                          <>No active <strong>{aEntry?.type ?? 'DNS'}</strong> records were found for <strong>{data.domain}</strong> on global resolvers.</>
                        )}{' '}
                        {spfOk && dmarcOk
                          ? `Email authentication is active (SPF${dkimCount > 0 ? `, ${dkimCount} DKIM key${dkimCount > 1 ? 's' : ''}` : ''}, DMARC p=${data.securityPosture.dmarcPolicy ?? 'set'}).`
                          : 'Addressing missing or misconfigured SPF/DMARC records will protect brand reputation and inbox placement.'}
                        {data.history.rdap?.registrar ? ` Registered with ${data.history.rdap.registrar}.` : ''}
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* Email Auth, Zone Health & Cross-Tool Actions */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 border p-5" style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-rule)' }}>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="hm-title text-lg flex items-center gap-2" style={{ color: 'var(--color-ink)' }}>
                      <Shield size={16} style={{ color: 'var(--color-accent)' }} />
                      Email &amp; Zone Security Posture
                    </h2>
                    <span className="text-xs font-mono num" style={{ color: 'var(--color-muted)' }}>
                      NS: {data.securityPosture.nsCount ?? 0} · MX: {data.securityPosture.mxCount ?? 0}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {[
                      {
                        label: 'SPF (RFC 7208)',
                        status: !data.securityPosture.hasSpf
                          ? 'Missing'
                          : data.securityPosture.spfMultipleRecords
                            ? 'Multiple SPF (Error)'
                            : (data.securityPosture.spfLookupCount ?? 0) > 10
                              ? `${data.securityPosture.spfLookupCount}/10 lookups (Over)`
                              : `${data.securityPosture.spfPolicy ?? 'present'} · ${data.securityPosture.spfLookupCount ?? 0}/10 lookups`,
                        ok: data.securityPosture.hasSpf && !data.securityPosture.spfMultipleRecords && (data.securityPosture.spfLookupCount ?? 0) <= 10 && data.securityPosture.spfPolicy !== 'pass',
                        hint: 'Prevents domain spoofing in outbound mail',
                      },
                      {
                        label: 'DMARC Policy',
                        status: data.securityPosture.hasDmarc
                          ? `p=${data.securityPosture.dmarcPolicy ?? 'set'}${data.securityPosture.dmarcRua ? ' · rua' : ''}`
                          : 'Missing',
                        ok: data.securityPosture.hasDmarc && data.securityPosture.dmarcPolicy !== 'none',
                        hint: data.securityPosture.dmarcRua ? `Reports: ${data.securityPosture.dmarcRua}` : 'Protects brand from phishing',
                      },
                      {
                        label: 'DKIM Keys',
                        status: (data.securityPosture.dkim?.found.length ?? 0) > 0
                          ? `${data.securityPosture.dkim!.found.length} selector${data.securityPosture.dkim!.found.length > 1 ? 's' : ''} found`
                          : 'None on common selectors',
                        ok: (data.securityPosture.dkim?.found.length ?? 0) > 0,
                        hint: (data.securityPosture.dkim?.found.length ?? 0) > 0
                          ? data.securityPosture.dkim!.found.map((d) => `${d.selector}${d.keyLengthBits ? ` (${d.keyLengthBits}b)` : ''}`).join(', ')
                          : 'Enter custom selector above if non-standard',
                      },
                      {
                        label: 'DNSSEC',
                        status: data.securityPosture.dnssecEnabled ? 'Signed / Validated' : 'Not Enabled',
                        ok: data.securityPosture.dnssecEnabled,
                        hint: 'Prevents DNS cache poisoning',
                      },
                      {
                        label: 'NS Redundancy & CAA',
                        status: `${data.securityPosture.nsRedundant ? '2+ NS' : 'Single/No NS'} · ${data.securityPosture.caaPresent ? 'CAA set' : 'No CAA'}`,
                        ok: Boolean(data.securityPosture.nsRedundant && data.securityPosture.caaPresent),
                        hint: 'Redundant nameservers + CA issuance lock',
                      },
                      {
                        label: 'MTA-STS / BIMI / IPv6',
                        status: [
                          data.securityPosture.hasMtaSts ? 'MTA-STS' : null,
                          data.securityPosture.hasBimi ? 'BIMI' : null,
                          data.securityPosture.ipv6Ready ? 'IPv6' : null,
                        ].filter(Boolean).join(' · ') || 'None detected',
                        ok: Boolean(data.securityPosture.hasMtaSts || data.securityPosture.ipv6Ready),
                        hint: 'Modern transport security & IPv6 readiness',
                      },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="p-3 border"
                        style={{
                          background: 'var(--color-paper)',
                          borderColor: item.ok ? 'var(--color-success)' : 'var(--color-accent-deep)',
                        }}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold mb-1">
                          {item.ok ? (
                            <CheckCircle2 size={13} style={{ color: 'var(--color-success)' }} />
                          ) : (
                            <AlertTriangle size={13} style={{ color: 'var(--color-accent)' }} />
                          )}
                          <span style={{ color: item.ok ? 'var(--color-success)' : 'var(--color-accent)' }}>
                            {item.status}
                          </span>
                        </div>
                        <div className="text-xs font-semibold" style={{ color: 'var(--color-ink)' }}>{item.label}</div>
                        <div className="text-[11px] mt-0.5 leading-snug truncate" title={item.hint} style={{ color: 'var(--color-muted)' }}>{item.hint}</div>
                      </div>
                    ))}
                  </div>

                  {/* Raw SPF / DMARC / DKIM records */}
                  {(data.securityPosture.spfRecord || data.securityPosture.dmarcRecord) && (
                    <div className="mt-4 pt-4 border-t space-y-2 text-xs font-mono" style={{ borderColor: 'var(--color-rule)' }}>
                      {data.securityPosture.spfRecord && (
                        <div className="flex items-center justify-between gap-2 p-2.5 border" style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>
                          <span className="truncate"><strong style={{ color: 'var(--color-accent)' }}>SPF:</strong> {data.securityPosture.spfRecord}</span>
                          <button type="button" onClick={() => copyValue('spf', data.securityPosture.spfRecord!)} className="shrink-0 p-1 hover:text-[var(--color-accent)]" aria-label="Copy SPF record">
                            {copiedKey === 'spf' ? <Check size={13} style={{ color: 'var(--color-success)' }} /> : <Copy size={13} />}
                          </button>
                        </div>
                      )}
                      {data.securityPosture.dmarcRecord && (
                        <div className="flex items-center justify-between gap-2 p-2.5 border" style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>
                          <span className="truncate"><strong style={{ color: 'var(--color-accent)' }}>DMARC:</strong> {data.securityPosture.dmarcRecord}</span>
                          <button type="button" onClick={() => copyValue('dmarc', data.securityPosture.dmarcRecord!)} className="shrink-0 p-1 hover:text-[var(--color-accent)]" aria-label="Copy DMARC record">
                            {copiedKey === 'dmarc' ? <Check size={13} style={{ color: 'var(--color-success)' }} /> : <Copy size={13} />}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Copy-Ready DNS Fix Snippets for missing/weak records */}
                  {(!data.securityPosture.hasSpf || !data.securityPosture.hasDmarc || data.securityPosture.dmarcPolicy === 'none' || !data.securityPosture.caaPresent) && (
                    <div className="mt-4 pt-4 border-t space-y-2 text-xs" style={{ borderColor: 'var(--color-rule)' }}>
                      <div className="font-semibold uppercase tracking-wider text-[11px]" style={{ color: 'var(--color-accent)' }}>
                        Copy-Ready DNS Fix Snippets
                      </div>
                      {!data.securityPosture.hasSpf && (
                        <div className="flex items-center justify-between gap-2 p-2.5 border font-mono" style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>
                          <span className="truncate"><strong>TXT @</strong> v=spf1 -all</span>
                          <button type="button" onClick={() => copyValue('fix-spf', 'v=spf1 -all')} className="shrink-0 p-1 hover:text-[var(--color-accent)]" aria-label="Copy SPF fix">
                            {copiedKey === 'fix-spf' ? <Check size={13} style={{ color: 'var(--color-success)' }} /> : <Copy size={13} />}
                          </button>
                        </div>
                      )}
                      {(!data.securityPosture.hasDmarc || data.securityPosture.dmarcPolicy === 'none') && (
                        <div className="flex items-center justify-between gap-2 p-2.5 border font-mono" style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>
                          <span className="truncate"><strong>TXT _dmarc</strong> v=DMARC1; p=quarantine; rua=mailto:dmarc@{data.domain}; pct=100</span>
                          <button type="button" onClick={() => copyValue('fix-dmarc', `v=DMARC1; p=quarantine; rua=mailto:dmarc@${data.domain}; pct=100`)} className="shrink-0 p-1 hover:text-[var(--color-accent)]" aria-label="Copy DMARC fix">
                            {copiedKey === 'fix-dmarc' ? <Check size={13} style={{ color: 'var(--color-success)' }} /> : <Copy size={13} />}
                          </button>
                        </div>
                      )}
                      {!data.securityPosture.caaPresent && (
                        <div className="flex items-center justify-between gap-2 p-2.5 border font-mono" style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>
                          <span className="truncate"><strong>CAA @</strong> 0 issue &quot;letsencrypt.org&quot;</span>
                          <button type="button" onClick={() => copyValue('fix-caa', '0 issue "letsencrypt.org"')} className="shrink-0 p-1 hover:text-[var(--color-accent)]" aria-label="Copy CAA fix">
                            {copiedKey === 'fix-caa' ? <Check size={13} style={{ color: 'var(--color-success)' }} /> : <Copy size={13} />}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* One-Stop Next Actions */}
                <div className="border p-5 flex flex-col justify-between" style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-rule)' }}>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--color-accent)' }}>
                      One-Stop Diagnostics
                    </div>
                    <h3 className="hm-title text-xl mb-2" style={{ color: 'var(--color-ink)' }}>
                      Full Stack Check for {data.domain}
                    </h3>
                    <p className="text-xs mb-4 leading-relaxed" style={{ color: 'var(--color-ink-2)' }}>
                      Inspect TLS certificates, HTTP security headers, Core Web Vitals, SEO, and accessibility in one unified workflow.
                    </p>
                  </div>
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => navigate(`/audit-results?url=${encodeURIComponent(`https://${data.domain}`)}`)}
                      className="hm-btn hm-btn-primary w-full text-sm"
                    >
                      <Zap size={14} /> Run 18-Signal Audit <ArrowRight size={14} />
                    </button>
                    <Link
                      to={`/ssl-check?domain=${encodeURIComponent(data.domain)}`}
                      className="hm-btn w-full text-sm"
                    >
                      <KeyRound size={14} /> Check SSL &amp; Headers
                    </Link>
                  </div>
                </div>
              </div>

              {/* Global Propagation Matrix */}
              <div className="space-y-4">
                <h2 className="hm-title text-2xl flex items-center gap-2" style={{ color: 'var(--color-ink)' }}>
                  <Globe size={18} style={{ color: 'var(--color-accent)' }} />
                  Global DNS Propagation (7 Resolvers)
                </h2>

                <div className="space-y-4">
                  {data.propagation.map((entry) => {
                    const pct = entry.isGeoRouted ? entry.propagationPct : (entry.consensusPct ?? entry.propagationPct);
                    return (
                      <div
                        key={entry.type}
                        className="border overflow-hidden"
                        style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-rule)' }}
                      >
                        <div className="px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-2" style={{ borderColor: 'var(--color-rule)' }}>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span
                              className="px-2.5 py-1 border font-mono text-xs font-bold"
                              style={{ background: 'var(--color-paper)', borderColor: 'var(--color-accent)', color: 'var(--color-accent)' }}
                            >
                              {entry.type}
                            </span>
                            <span className="text-xs font-medium" style={{ color: 'var(--color-ink)' }}>
                              {RECORD_HINTS[entry.type] ?? `${entry.type} DNS records`}
                            </span>
                            <span className="text-xs num" style={{ color: 'var(--color-muted)' }}>
                              · {pct}% {entry.isGeoRouted ? 'propagated' : 'consensus'} ({entry.resolvers.length} resolvers)
                            </span>
                            {entry.isGeoRouted && (
                              <span
                                className="text-[11px] px-2 py-0.5 border font-semibold"
                                style={{ borderColor: 'var(--color-success)', color: 'var(--color-success)' }}
                              >
                                Geo-routed / Anycast
                              </span>
                            )}
                            {entry.hasConflict && (
                              <span
                                className="text-[11px] px-2 py-0.5 border font-semibold"
                                style={{ borderColor: 'var(--color-accent)', color: 'var(--color-accent)' }}
                              >
                                Split propagation detected
                              </span>
                            )}
                          </div>
                          <div className="w-28 h-2 overflow-hidden" style={{ background: 'var(--color-paper)' }}>
                            <div
                              className="h-full"
                              style={{
                                width: `${pct}%`,
                                background: entry.hasConflict ? 'var(--color-accent)' : 'var(--color-success)',
                              }}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x" style={{ borderColor: 'var(--color-rule)' }}>
                          {entry.resolvers.map((res) => (
                            <div key={res.resolverId} className="p-4 flex flex-col gap-1.5 border-b" style={{ borderColor: 'var(--color-rule)' }}>
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <span className="text-xs font-bold" style={{ color: 'var(--color-ink)' }}>{res.resolverName}</span>
                                  <span className="text-[11px] ml-2" style={{ color: 'var(--color-muted)' }}>{res.location}</span>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  {res.dnssecValidated && (
                                    <span className="text-[10px] px-1.5 py-0.5 border font-mono" style={{ borderColor: 'var(--color-success)', color: 'var(--color-success)' }}>
                                      AD
                                    </span>
                                  )}
                                  <span className="text-[10px] px-1.5 py-0.5 border" style={{ borderColor: 'var(--color-rule)', color: 'var(--color-muted)' }}>{res.region}</span>
                                  <span className="text-[11px] font-mono num" style={{ color: 'var(--color-muted)' }}>{res.latencyMs}ms</span>
                                </div>
                              </div>

                              {res.records.length > 0 ? (
                                <div className="space-y-1 mt-1">
                                  {res.records.slice(0, 4).map((rec, idx) => (
                                    <div
                                      key={idx}
                                      className="flex items-center justify-between gap-2 text-xs font-mono px-2.5 py-1.5 border"
                                      style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}
                                    >
                                      <span className="truncate" style={{ color: 'var(--color-success)' }}>{rec.data}</span>
                                      <div className="flex items-center gap-2 shrink-0">
                                        <span className="num" style={{ color: 'var(--color-muted)' }}>TTL {rec.ttl}s</span>
                                        <button
                                          type="button"
                                          onClick={() => copyValue(`${entry.type}-${res.resolverId}-${idx}`, rec.data)}
                                          className="hover:text-[var(--color-accent)]"
                                          aria-label="Copy DNS record"
                                        >
                                          {copiedKey === `${entry.type}-${res.resolverId}-${idx}` ? <Check size={12} style={{ color: 'var(--color-success)' }} /> : <Copy size={12} />}
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="text-xs italic mt-1" style={{ color: 'var(--color-muted)' }}>
                                  {res.status === 'error' ? 'Resolver timeout / unreachable' : 'No records found'}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* WHOIS / RDAP Registration & Nameservers */}
              {data.history.rdap && (
                <div className="border p-5 sm:p-6" style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-rule)' }}>
                  <h2 className="hm-title text-xl flex items-center gap-2 mb-4" style={{ color: 'var(--color-ink)' }}>
                    <Calendar size={17} style={{ color: 'var(--color-accent)' }} />
                    Domain Registration &amp; Nameserver History (RDAP)
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 text-xs">
                    <div className="p-3 border" style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>
                      <div className="mb-1" style={{ color: 'var(--color-muted)' }}>Registrar</div>
                      <div className="font-semibold truncate" style={{ color: 'var(--color-ink)' }}>{data.history.rdap.registrar ?? 'Registry Protected'}</div>
                    </div>
                    <div className="p-3 border" style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>
                      <div className="mb-1" style={{ color: 'var(--color-muted)' }}>Registered</div>
                      <div className="font-mono font-semibold num" style={{ color: 'var(--color-accent)' }}>{data.history.rdap.createdAt ?? '—'}</div>
                    </div>
                    <div className="p-3 border" style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>
                      <div className="mb-1" style={{ color: 'var(--color-muted)' }}>Last Updated</div>
                      <div className="font-mono font-semibold num" style={{ color: 'var(--color-ink)' }}>{data.history.rdap.updatedAt ?? '—'}</div>
                    </div>
                    <div className="p-3 border" style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>
                      <div className="mb-1" style={{ color: 'var(--color-muted)' }}>Expires</div>
                      <div className="font-mono font-semibold num" style={{ color: 'var(--color-success)' }}>{data.history.rdap.expiresAt ?? '—'}</div>
                    </div>
                  </div>
                  {data.history.rdap.nameservers.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold" style={{ color: 'var(--color-ink-2)' }}>Authoritative Nameservers:</span>
                      {data.history.rdap.nameservers.map((ns) => (
                        <span key={ns} className="px-2.5 py-1 border font-mono" style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)', color: 'var(--color-ink)' }}>
                          {ns}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Subdomains & Historical IP Map */}
              {data.history.subdomains.length > 0 && (
                <div className="border p-5 sm:p-6" style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-rule)' }}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <h2 className="hm-title text-xl flex items-center gap-2" style={{ color: 'var(--color-ink)' }}>
                      <Server size={17} style={{ color: 'var(--color-accent)' }} />
                      Discovered Subdomains &amp; IP Mapping ({filteredSubdomains.length})
                    </h2>
                    <input
                      type="text"
                      value={subdomainFilter}
                      onChange={(e) => setSubdomainFilter(e.target.value)}
                      placeholder="Filter host or IP…"
                      aria-label="Filter discovered subdomains"
                      className="hm-input sm:w-56 !min-h-[38px] !py-1.5 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {filteredSubdomains.map((sub) => (
                      <div
                        key={`${sub.host}-${sub.ip}`}
                        className="flex items-center justify-between gap-2 px-3 py-2 border text-xs font-mono"
                        style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}
                      >
                        <span className="truncate" style={{ color: 'var(--color-ink)' }}>{sub.host}</span>
                        <span className="shrink-0 num" style={{ color: 'var(--color-accent)' }}>{sub.ip}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Certificate Transparency & Wayback History */}
              <div className="border p-5 sm:p-6" style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-rule)' }}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
                  <h2 className="hm-title text-xl flex items-center gap-2" style={{ color: 'var(--color-ink)' }}>
                    <Clock size={17} style={{ color: 'var(--color-accent)' }} />
                    SSL Certificate &amp; Archive History
                  </h2>
                  {data.history.waybackFirstSeen && (
                    <span className="text-xs font-mono num" style={{ color: 'var(--color-muted)' }}>
                      First archived: <strong style={{ color: 'var(--color-ink)' }}>{data.history.waybackFirstSeen}</strong>
                      {data.history.waybackLastSeen ? ` · Latest: ${data.history.waybackLastSeen}` : ''}
                    </span>
                  )}
                </div>

                {data.history.certificates.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b" style={{ color: 'var(--color-muted)', borderColor: 'var(--color-rule)' }}>
                          <th className="py-2.5 pr-4 font-semibold">Issued</th>
                          <th className="py-2.5 pr-4 font-semibold">Expires</th>
                          <th className="py-2.5 pr-4 font-semibold">Certificate Authority</th>
                          <th className="py-2.5 font-semibold">Common Name</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y" style={{ borderColor: 'var(--color-rule)' }}>
                        {data.history.certificates.map((cert, i) => (
                          <tr key={i}>
                            <td className="py-2.5 pr-4 font-mono num" style={{ color: 'var(--color-accent)' }}>{cert.notBefore}</td>
                            <td className="py-2.5 pr-4 font-mono num" style={{ color: 'var(--color-muted)' }}>{cert.notAfter}</td>
                            <td className="py-2.5 pr-4" style={{ color: 'var(--color-ink)' }}>{cert.issuer}</td>
                            <td className="py-2.5 font-mono" style={{ color: 'var(--color-ink-2)' }}>{cert.commonName}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs" style={{ color: 'var(--color-muted)' }}>
                    No historical Certificate Transparency records returned for {data.domain} right now.
                  </p>
                )}
              </div>

              {/* Lead-Gen Capture + Weekly Shield Upsell */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border p-5" style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-rule)' }}>
                  <h3 className="hm-title text-lg flex items-center gap-2 mb-1.5" style={{ color: 'var(--color-ink)' }}>
                    <Mail size={15} style={{ color: 'var(--color-accent)' }} />
                    Get DNS &amp; Propagation Alerts
                  </h3>
                  <p className="text-xs mb-4" style={{ color: 'var(--color-ink-2)' }}>
                    Migrating servers? Enter your email to receive a full DNS + security snapshot and weekly domain health tips.
                  </p>
                  {watchSubmitted ? (
                    <div className="px-3.5 py-2.5 border text-xs flex items-center gap-2" style={{ borderColor: 'var(--color-success)', color: 'var(--color-success)' }}>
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
                        className="hm-input flex-1 !min-h-[42px] text-xs"
                      />
                      <button
                        type="submit"
                        disabled={watchLoading}
                        className="hm-btn !min-h-[42px] px-4 text-xs"
                      >
                        {watchLoading ? 'Saving…' : 'Notify Me'}
                      </button>
                    </form>
                  )}
                </div>

                <div className="border p-5 flex flex-col justify-between" style={{ background: 'var(--color-paper-2)', borderColor: 'var(--color-accent)' }}>
                  <div>
                    <h3 className="hm-title text-lg flex items-center gap-2 mb-1.5" style={{ color: 'var(--color-ink)' }}>
                      <Lock size={15} style={{ color: 'var(--color-accent)' }} />
                      Weekly Score Shield + Agency Pass ($29/mo)
                    </h3>
                    <p className="text-xs mb-4" style={{ color: 'var(--color-ink-2)' }}>
                      Automated weekly audits, Core Web Vitals regression alerts, and unlimited white-label PDF reports for clients.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleUpgradeShield}
                    className="hm-btn hm-btn-primary w-full text-sm"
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
