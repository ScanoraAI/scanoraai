/**
 * POST /api/dns-check
 *
 * dnschecker.org-grade Global DNS Propagation + SecurityTrails-grade DNS History.
 *
 * Global Propagation (7 independent resolvers across 4 regions):
 *   - Cloudflare (1.1.1.1 — Global Anycast) [DoH JSON]
 *   - Google Public DNS (8.8.8.8 — Mountain View, US) [DoH JSON]
 *   - DNS.SB (185.222.222.222 — Frankfurt, DE) [DoH JSON]
 *   - AliDNS (223.5.5.5 — Hangzhou, CN / Asia) [DoH JSON]
 *   - Quad9 (9.9.9.9 — Zurich, CH) [UDP + DoH fallback]
 *   - OpenDNS (208.67.222.222 — San Francisco, US) [UDP + DoH fallback]
 *   - AdGuard DNS (94.140.14.14 — Limassol, CY / EU) [UDP + DoH fallback]
 *
 * DNS History & Domain Intelligence (SecurityTrails-style):
 *   - WHOIS / RDAP Registration, Registrar, Nameservers & Dates
 *   - Subdomain & IP Mapping (HackerTarget HostSearch)
 *   - Certificate Transparency Timeline (CertSpotter + crt.sh fallback)
 *   - Wayback Machine Domain Archive Timeline
 *   - Email & DNS Security Posture (SPF, DMARC, CAA, DNSSEC AD bit)
 */
import type { Request, Response } from 'express';
import { Resolver } from 'node:dns/promises';
import { analyzeSpf, analyzeDmarc, type DnsAnswer } from '../../../lib/providers/dns-health.js';
import { checkRateLimit } from '../../lib/rate-limiter.js';

export type DnsRecordType = 'A' | 'AAAA' | 'MX' | 'TXT' | 'NS' | 'CNAME' | 'SOA' | 'CAA' | 'DS';
const ALL_TYPES: DnsRecordType[] = ['A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME', 'SOA', 'CAA'];

interface DohAnswer {
  name: string;
  type: number;
  TTL: number;
  data: string;
}

interface DohJson {
  Status: number;
  AD?: boolean;
  Answer?: DohAnswer[];
}

interface ResolverDef {
  id: string;
  name: string;
  location: string;
  region: string;
  ip: string;
  dohEndpoint?: string;
}

const RESOLVERS: ResolverDef[] = [
  { id: 'cloudflare', name: 'Cloudflare', location: 'Global Anycast (1.1.1.1)', region: 'Global', ip: '1.1.1.1', dohEndpoint: 'https://cloudflare-dns.com/dns-query' },
  { id: 'google', name: 'Google DNS', location: 'Mountain View, US (8.8.8.8)', region: 'North America', ip: '8.8.8.8', dohEndpoint: 'https://dns.google/resolve' },
  { id: 'opendns', name: 'OpenDNS', location: 'San Francisco, US (208.67.222.222)', region: 'North America', ip: '208.67.222.222', dohEndpoint: 'https://doh.opendns.com/dns-query' },
  { id: 'quad9', name: 'Quad9', location: 'Zurich, CH (9.9.9.9)', region: 'Europe', ip: '9.9.9.9', dohEndpoint: 'https://dns.quad9.net:5053/dns-query' },
  { id: 'dnssb', name: 'DNS.SB', location: 'Frankfurt, DE (185.222.222.222)', region: 'Europe', ip: '185.222.222.222', dohEndpoint: 'https://doh.dns.sb/dns-query' },
  { id: 'adguard', name: 'AdGuard DNS', location: 'Limassol, CY (94.140.14.14)', region: 'Europe', ip: '94.140.14.14', dohEndpoint: 'https://dns.adguard-dns.com/resolve' },
  { id: 'alidns', name: 'AliDNS', location: 'Hangzhou, CN (223.5.5.5)', region: 'Asia', ip: '223.5.5.5', dohEndpoint: 'https://dns.alidns.com/resolve' },
];

function sanitizeDomain(input: string): string | null {
  let clean = input.trim().toLowerCase();
  clean = clean.replace(/^https?:\/\//, '');
  clean = clean.split('/')[0] ?? '';
  clean = clean.split(':')[0] ?? '';
  clean = clean.replace(/\.+$/, '');
  if (!clean || clean.length > 253) return null;
  if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(clean)) {
    return null;
  }
  return clean;
}

interface QueryResult {
  resolverId: string;
  resolverName: string;
  location: string;
  region: string;
  status: 'ok' | 'empty' | 'error';
  latencyMs: number;
  dnssecValidated: boolean;
  records: Array<{ data: string; ttl: number }>;
}

async function queryDohJson(
  endpoint: string,
  domain: string,
  type: DnsRecordType,
): Promise<{ status: 'ok' | 'empty' | 'error'; dnssecValidated: boolean; records: Array<{ data: string; ttl: number }> }> {
  try {
    const url = `${endpoint}?name=${encodeURIComponent(domain)}&type=${type}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/dns-json' },
      signal: AbortSignal.timeout(4_000),
    });
    if (!res.ok) return { status: 'error', dnssecValidated: false, records: [] };
    const json = (await res.json()) as DohJson;
    if (json.Status === 2 || json.Status === 5) {
      return { status: 'error', dnssecValidated: false, records: [] };
    }
    const answers = (json.Answer ?? []).map((a) => ({
      data: a.data.replace(/^"|"$/g, ''),
      ttl: a.TTL,
    }));
    return {
      status: answers.length > 0 ? 'ok' : 'empty',
      dnssecValidated: json.AD === true,
      records: answers,
    };
  } catch {
    return { status: 'error', dnssecValidated: false, records: [] };
  }
}

async function queryUdpResolver(
  ip: string,
  domain: string,
  type: DnsRecordType,
): Promise<{ status: 'ok' | 'empty' | 'error'; records: Array<{ data: string; ttl: number }> }> {
  const resolver = new Resolver({ timeout: 3_000, tries: 1 });
  resolver.setServers([ip]);
  try {
    let records: Array<{ data: string; ttl: number }> = [];
    if (type === 'A') {
      const res = await resolver.resolve4(domain, { ttl: true });
      records = res.map((r) => ({ data: r.address, ttl: r.ttl }));
    } else if (type === 'AAAA') {
      const res = await resolver.resolve6(domain, { ttl: true });
      records = res.map((r) => ({ data: r.address, ttl: r.ttl }));
    } else if (type === 'MX') {
      const res = await resolver.resolveMx(domain);
      records = res.map((r) => ({ data: `${r.priority} ${r.exchange}`, ttl: 300 }));
    } else if (type === 'TXT') {
      const res = await resolver.resolveTxt(domain);
      records = res.map((chunks) => ({ data: chunks.join(''), ttl: 300 }));
    } else if (type === 'NS') {
      const res = await resolver.resolveNs(domain);
      records = res.map((ns) => ({ data: ns, ttl: 300 }));
    } else if (type === 'CNAME') {
      const res = await resolver.resolveCname(domain);
      records = res.map((c) => ({ data: c, ttl: 300 }));
    } else if (type === 'SOA') {
      const res = await resolver.resolveSoa(domain);
      records = [{ data: `${res.nsname} ${res.hostmaster} (serial ${res.serial})`, ttl: res.minttl }];
    } else if (type === 'CAA') {
      const res = await resolver.resolveCaa(domain);
      records = res.map((r) => ({ data: `${r.critical} ${r.issue ?? r.issuewild ?? r.iodef ?? ''}`.trim(), ttl: 300 }));
    }
    return { status: records.length > 0 ? 'ok' : 'empty', records };
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === 'ENODATA' || code === 'ENOTFOUND') {
      return { status: 'empty', records: [] };
    }
    return { status: 'error', records: [] };
  }
}

async function queryResolver(resolver: ResolverDef, domain: string, type: DnsRecordType): Promise<QueryResult> {
  const start = Date.now();
  if (resolver.dohEndpoint) {
    const doh = await queryDohJson(resolver.dohEndpoint, domain, type);
    if (doh.status !== 'error') {
      return {
        resolverId: resolver.id,
        resolverName: resolver.name,
        location: resolver.location,
        region: resolver.region,
        status: doh.status,
        latencyMs: Date.now() - start,
        dnssecValidated: doh.dnssecValidated,
        records: doh.records,
      };
    }
  }

  // Fallback to direct UDP DNS when DoH endpoint is absent or unreachable (skip DS which node:dns lacks)
  if (type !== 'DS') {
    const udp = await queryUdpResolver(resolver.ip, domain, type);
    return {
      resolverId: resolver.id,
      resolverName: resolver.name,
      location: resolver.location,
      region: resolver.region,
      status: udp.status,
      latencyMs: Date.now() - start,
      dnssecValidated: false,
      records: udp.records,
    };
  }

  return {
    resolverId: resolver.id,
    resolverName: resolver.name,
    location: resolver.location,
    region: resolver.region,
    status: 'error',
    latencyMs: Date.now() - start,
    dnssecValidated: false,
    records: [],
  };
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

async function fetchRdap(domain: string): Promise<RdapSummary | null> {
  const tld = domain.split('.').pop() ?? '';
  const endpoints =
    tld === 'com' || tld === 'net'
      ? [`https://rdap.verisign.com/${tld}/v1/domain/${encodeURIComponent(domain)}`, `https://rdap.org/domain/${encodeURIComponent(domain)}`]
      : [`https://rdap.org/domain/${encodeURIComponent(domain)}`];

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, {
        headers: { Accept: 'application/rdap+json, application/json', 'User-Agent': 'ScanoraAI-DNS/1.0 (+https://scanoraai.com)' },
        signal: AbortSignal.timeout(4_500),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as {
        events?: Array<{ eventAction?: string; eventDate?: string }>;
        nameservers?: Array<{ ldhName?: string }>;
        status?: string[];
        secureDNS?: { delegationSigned?: boolean };
        entities?: Array<{ roles?: string[]; vcardArray?: [string, Array<[string, unknown, string, unknown]>] }>;
      };

      const findEvent = (action: string) =>
        json.events?.find((e) => e.eventAction === action)?.eventDate?.slice(0, 10) ?? null;

      let registrar: string | null = null;
      const regEntity = json.entities?.find((e) => e.roles?.includes('registrar'));
      if (regEntity?.vcardArray?.[1]) {
        const fnRow = regEntity.vcardArray[1].find((row) => row[0] === 'fn');
        if (fnRow && typeof fnRow[3] === 'string') registrar = fnRow[3];
      }

      return {
        registrar,
        createdAt: findEvent('registration'),
        updatedAt: findEvent('last changed'),
        expiresAt: findEvent('expiration'),
        nameservers: (json.nameservers ?? []).map((n) => n.ldhName ?? '').filter(Boolean),
        statuses: json.status ?? [],
        dnssecSigned: json.secureDNS?.delegationSigned === true,
      };
    } catch {
      continue;
    }
  }
  return null;
}

interface CertHistoryItem {
  issuer: string;
  commonName: string;
  notBefore: string;
  notAfter: string;
  dnsNames: string[];
}

async function fetchCertHistory(domain: string): Promise<CertHistoryItem[]> {
  // Primary: CertSpotter API (fast, reliable JSON)
  try {
    const res = await fetch(
      `https://api.certspotter.com/v1/issuances?domain=${encodeURIComponent(domain)}&include_subdomains=true&expand=dns_names&expand=issuer`,
      {
        headers: { Accept: 'application/json', 'User-Agent': 'ScanoraAI-DNS/1.0' },
        signal: AbortSignal.timeout(5_500),
      },
    );
    if (res.ok) {
      const rows = (await res.json()) as Array<{
        not_before?: string;
        not_after?: string;
        dns_names?: string[];
        issuer?: { name?: string };
      }>;
      if (Array.isArray(rows) && rows.length > 0) {
        const seen = new Set<string>();
        const out: CertHistoryItem[] = [];
        for (const r of rows) {
          const notBefore = r.not_before?.slice(0, 10) ?? '';
          const rawIssuer = r.issuer?.name ?? '';
          const oMatch = rawIssuer.match(/O=([^,]+)/i);
          const cnMatch = rawIssuer.match(/CN=([^,]+)/i);
          const issuer = (oMatch?.[1] ?? cnMatch?.[1] ?? 'Unknown CA').replace(/^"|"$/g, '').trim();
          const key = `${issuer}|${notBefore}`;
          if (!notBefore || seen.has(key)) continue;
          seen.add(key);
          out.push({
            issuer,
            commonName: r.dns_names?.[0] ?? domain,
            notBefore,
            notAfter: r.not_after?.slice(0, 10) ?? '',
            dnsNames: (r.dns_names ?? []).slice(0, 6),
          });
          if (out.length >= 12) break;
        }
        return out;
      }
    }
  } catch {
    // fall through to crt.sh
  }

  // Secondary: crt.sh (with deduplicate=Y for faster response on large domains like cloudflare.com)
  try {
    const res = await fetch(`https://crt.sh/?q=${encodeURIComponent(domain)}&deduplicate=Y&output=json`, {
      headers: { Accept: 'application/json', 'User-Agent': 'ScanoraAI-DNS/1.0' },
      signal: AbortSignal.timeout(6_500),
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{
      issuer_name?: string;
      common_name?: string;
      not_before?: string;
      not_after?: string;
    }>;
    if (!Array.isArray(rows)) return [];
    const seen = new Set<string>();
    const out: CertHistoryItem[] = [];
    for (const r of rows) {
      const notBefore = r.not_before?.slice(0, 10) ?? '';
      const rawIssuer = r.issuer_name ?? '';
      const oMatch = rawIssuer.match(/O=([^,]+)/i);
      const cnMatch = rawIssuer.match(/CN=([^,]+)/i);
      const issuer = (oMatch?.[1] ?? cnMatch?.[1] ?? 'Unknown CA').replace(/^"|"$/g, '').trim();
      const key = `${issuer}|${notBefore}`;
      if (!notBefore || seen.has(key)) continue;
      seen.add(key);
      out.push({
        issuer,
        commonName: r.common_name ?? domain,
        notBefore,
        notAfter: r.not_after?.slice(0, 10) ?? '',
        dnsNames: r.common_name ? [r.common_name] : [],
      });
      if (out.length >= 12) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchSubdomains(domain: string): Promise<Array<{ host: string; ip: string }>> {
  try {
    const res = await fetch(`https://api.hackertarget.com/hostsearch/?q=${encodeURIComponent(domain)}`, {
      headers: { 'User-Agent': 'ScanoraAI-DNS/1.0' },
      signal: AbortSignal.timeout(4_500),
    });
    if (!res.ok) return [];
    const text = await res.text();
    if (!text || /error|API count exceeded/i.test(text)) return [];
    return text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [host, ip] = line.split(',');
        return { host: (host ?? '').trim(), ip: (ip ?? '').trim() };
      })
      .filter((r) => r.host && r.ip)
      .slice(0, 25);
  } catch {
    return [];
  }
}

async function fetchWaybackDates(domain: string): Promise<{ firstSeen: string | null; lastSeen: string | null }> {
  const parseTs = (raw: unknown): string | null => {
    if (!Array.isArray(raw) || raw.length < 2 || !Array.isArray(raw[1])) return null;
    const ts = String(raw[1][0] ?? '');
    if (ts.length < 8) return null;
    return `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`;
  };
  try {
    const base = `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(domain)}&output=json&fl=timestamp&filter=statuscode:200`;
    const [firstRes, lastRes] = await Promise.allSettled([
      fetch(`${base}&limit=1`, { signal: AbortSignal.timeout(4_500) }),
      fetch(`${base}&limit=-1`, { signal: AbortSignal.timeout(4_500) }),
    ]);
    const firstSeen =
      firstRes.status === 'fulfilled' && firstRes.value.ok
        ? parseTs(await firstRes.value.json())
        : null;
    const lastSeen =
      lastRes.status === 'fulfilled' && lastRes.value.ok
        ? parseTs(await lastRes.value.json())
        : null;
    return { firstSeen, lastSeen };
  } catch {
    return { firstSeen: null, lastSeen: null };
  }
}

const COMMON_DKIM_SELECTORS = [
  'google',
  'selector1',
  'selector2',
  'default',
  'k1',
  's1',
  's2',
  'dkim',
  'mail',
  'resend',
  'protonmail',
] as const;

interface DkimFinding {
  selector: string;
  record: string;
  keyType: string;
  keyLengthBits: number | null;
}

async function probeDkimSelectors(domain: string, customSelector?: string): Promise<{ checkedSelectors: string[]; found: DkimFinding[] }> {
  const selectors = Array.from(
    new Set([
      ...(customSelector && /^[a-z0-9._-]{1,63}$/i.test(customSelector.trim()) ? [customSelector.trim()] : []),
      ...COMMON_DKIM_SELECTORS,
    ]),
  );
  const endpoint = RESOLVERS[0]!.dohEndpoint!;
  const results = await Promise.all(
    selectors.map(async (selector) => {
      const res = await queryDohJson(endpoint, `${selector}._domainkey.${domain}`, 'TXT');
      const rec = res.records.find((r) => /v=DKIM1|k=rsa|k=ed25519|p=/i.test(r.data));
      if (!rec) return null;
      const kMatch = rec.data.match(/\bk=([a-z0-9]+)/i);
      const pMatch = rec.data.match(/\bp=([A-Za-z0-9+/=]+)/);
      let keyLengthBits: number | null = null;
      if (pMatch?.[1]) {
        const keyBytes = Math.floor((pMatch[1].replace(/=+$/, '').length * 3) / 4);
        // Approximate RSA modulus bits from DER SubjectPublicKeyInfo length
        if (keyBytes >= 250) keyLengthBits = 2048;
        else if (keyBytes >= 140) keyLengthBits = 1024;
        else if (keyBytes >= 40) keyLengthBits = 256;
      }
      return {
        selector,
        record: rec.data,
        keyType: (kMatch?.[1] ?? 'rsa').toLowerCase(),
        keyLengthBits,
      } satisfies DkimFinding;
    }),
  );
  return {
    checkedSelectors: selectors,
    found: results.filter((r): r is DkimFinding => r !== null),
  };
}

function computePropagationConsensus(type: DnsRecordType, resolverResults: QueryResult[]): {
  propagationPct: number;
  consensusPct: number;
  hasConflict: boolean;
  isGeoRouted: boolean;
} {
  const responding = resolverResults.filter((r) => r.status !== 'error');
  const withRecords = resolverResults.filter((r) => r.records.length > 0);
  if (responding.length === 0) {
    return { propagationPct: 0, consensusPct: 0, hasConflict: false, isGeoRouted: false };
  }
  const propagationPct = Math.round((withRecords.length / responding.length) * 100);
  if (withRecords.length === 0) {
    return { propagationPct: 0, consensusPct: 100, hasConflict: false, isGeoRouted: false };
  }
  const freq = new Map<string, number>();
  for (const r of withRecords) {
    const sig = r.records
      .map((rec) => rec.data.trim().toLowerCase())
      .sort()
      .join('|');
    freq.set(sig, (freq.get(sig) ?? 0) + 1);
  }
  const maxAgree = Math.max(...freq.values());
  const consensusPct = Math.round((maxAgree / responding.length) * 100);
  const differs = freq.size > 1;
  const isGeoRouted = (type === 'A' || type === 'AAAA') && propagationPct === 100 && differs;
  return {
    propagationPct,
    consensusPct,
    hasConflict: differs && !isGeoRouted,
    isGeoRouted,
  };
}

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim()
      ?? req.socket?.remoteAddress
      ?? 'unknown';
    const rl = checkRateLimit(ip, 30, 10 * 60 * 1000, 'dns-check');
    if (!rl.allowed) {
      res.status(429).json({ error: `Rate limit reached. Please wait ${rl.retryAfterSecs} seconds.` });
      return;
    }

    const body = (req.body ?? {}) as { domain?: string; recordType?: string; dkimSelector?: string };
    const domain = sanitizeDomain(body.domain ?? '');
    if (!domain) {
      res.status(400).json({ error: 'Please enter a valid domain name (e.g. scanoraai.com).' });
      return;
    }

    const reqType = (body.recordType ?? 'ALL').toUpperCase();
    const typesToQuery: DnsRecordType[] =
      reqType === 'ALL'
        ? ALL_TYPES
        : (['A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME', 'SOA', 'CAA', 'DS'].includes(reqType)
            ? [reqType as DnsRecordType]
            : ALL_TYPES);

    const primaryDoh = RESOLVERS[0]!.dohEndpoint!;

    const [
      propagationEntries,
      dmarcRes,
      soaRes,
      dsRes,
      mtaStsRes,
      tlsRptRes,
      bimiRes,
      dkimProbe,
      rdap,
      certHistory,
      subdomains,
      wayback,
    ] = await Promise.all([
      Promise.all(
        typesToQuery.map(async (type) => {
          const resolverResults = await Promise.all(RESOLVERS.map((r) => queryResolver(r, domain, type)));
          const { propagationPct, consensusPct, hasConflict, isGeoRouted } = computePropagationConsensus(type, resolverResults);
          return {
            type,
            propagationPct,
            consensusPct,
            hasConflict,
            isGeoRouted,
            resolvers: resolverResults,
          };
        }),
      ),
      queryDohJson(primaryDoh, `_dmarc.${domain}`, 'TXT'),
      queryDohJson(primaryDoh, domain, 'SOA'),
      queryDohJson(primaryDoh, domain, 'DS'),
      queryDohJson(primaryDoh, `_mta-sts.${domain}`, 'TXT'),
      queryDohJson(primaryDoh, `_smtp._tls.${domain}`, 'TXT'),
      queryDohJson(primaryDoh, `default._bimi.${domain}`, 'TXT'),
      probeDkimSelectors(domain, body.dkimSelector),
      fetchRdap(domain),
      fetchCertHistory(domain),
      fetchSubdomains(domain),
      fetchWaybackDates(domain),
    ]);

    // Analyze SPF & DMARC via shared helpers from dns-health.ts
    const txtEntry = propagationEntries.find((e) => e.type === 'TXT');
    const primaryTxt =
      txtEntry?.resolvers.find((r) => r.records.length > 0)?.records ??
      (await queryDohJson(primaryDoh, domain, 'TXT')).records;
    const spfAnswers: DnsAnswer[] = primaryTxt.map((r) => ({ name: domain, type: 16, TTL: r.ttl, data: r.data }));
    const spfAnalysis = analyzeSpf(spfAnswers);

    const dmarcAnswers: DnsAnswer[] = dmarcRes.records.map((r) => ({ name: `_dmarc.${domain}`, type: 16, TTL: r.ttl, data: r.data }));
    const dmarcAnalysis = analyzeDmarc(dmarcAnswers);

    const nsEntry = propagationEntries.find((e) => e.type === 'NS');
    const nsRecords =
      nsEntry?.resolvers.find((r) => r.records.length > 0)?.records ??
      (await queryDohJson(primaryDoh, domain, 'NS')).records;
    const mxEntry = propagationEntries.find((e) => e.type === 'MX');
    const mxRecords =
      mxEntry?.resolvers.find((r) => r.records.length > 0)?.records ??
      (await queryDohJson(primaryDoh, domain, 'MX')).records;
    const caaEntry = propagationEntries.find((e) => e.type === 'CAA');
    const caaRecords =
      caaEntry?.resolvers.find((r) => r.records.length > 0)?.records ??
      (await queryDohJson(primaryDoh, domain, 'CAA')).records;
    const aaaaEntry = propagationEntries.find((e) => e.type === 'AAAA');
    const aaaaRecords =
      aaaaEntry?.resolvers.find((r) => r.records.length > 0)?.records ??
      (await queryDohJson(primaryDoh, domain, 'AAAA')).records;

    const dnssecEnabled =
      rdap?.dnssecSigned === true ||
      dsRes.records.length > 0 ||
      propagationEntries.some((e) => e.resolvers.some((r) => r.dnssecValidated));

    const mtaStsRecord = mtaStsRes.records.find((r) => /v=STSv1/i.test(r.data))?.data ?? null;
    const tlsRptRecord = tlsRptRes.records.find((r) => /v=TLSRPTv1/i.test(r.data))?.data ?? null;
    const bimiRecord = bimiRes.records.find((r) => /v=BIMI1/i.test(r.data))?.data ?? null;

    const aEntry = propagationEntries.find((e) => e.type === 'A');
    const aPresent = Boolean(aEntry?.resolvers.some((r) => r.records.length > 0));
    const spfValid =
      spfAnalysis.present &&
      !spfAnalysis.multipleRecords &&
      spfAnalysis.lookupCount <= 10 &&
      spfAnalysis.policy !== 'pass';

    let healthScore = 0;
    if (aPresent) healthScore += 15;
    if (nsRecords.length >= 2) healthScore += 10;
    if (soaRes.records.length > 0) healthScore += 5;
    if (aaaaRecords.length > 0) healthScore += 5;
    if (spfValid) healthScore += 15;
    if (dmarcAnalysis.present) healthScore += 10;
    if (dmarcAnalysis.policy === 'quarantine' || dmarcAnalysis.policy === 'reject') healthScore += 10;
    if (dmarcAnalysis.hasRua) healthScore += 5;
    if (dkimProbe.found.length > 0 || Boolean(mtaStsRecord)) healthScore += 5;
    if (dnssecEnabled) healthScore += 10;
    if (caaRecords.length > 0) healthScore += 10;

    const healthGrade =
      healthScore >= 90 ? 'A+' :
      healthScore >= 80 ? 'A' :
      healthScore >= 65 ? 'B' :
      healthScore >= 50 ? 'C' :
      healthScore >= 35 ? 'D' : 'F';

    res.json({
      domain,
      checkedAt: new Date().toISOString(),
      healthScore,
      healthGrade,
      propagation: propagationEntries,
      securityPosture: {
        hasSpf: spfAnalysis.present,
        spfRecord: spfAnalysis.rawRecord,
        spfPolicy: spfAnalysis.policy,
        spfLookupCount: spfAnalysis.lookupCount,
        spfMultipleRecords: spfAnalysis.multipleRecords,
        spfUsesPtr: spfAnalysis.usesPtr,
        hasDmarc: dmarcAnalysis.present,
        dmarcRecord: dmarcAnalysis.rawRecord,
        dmarcPolicy: dmarcAnalysis.policy,
        dmarcSubdomainPolicy: dmarcAnalysis.subdomainPolicy,
        dmarcPct: dmarcAnalysis.pct,
        dmarcRua: dmarcAnalysis.rua,
        dkim: dkimProbe,
        hasMtaSts: Boolean(mtaStsRecord),
        mtaStsRecord,
        hasTlsRpt: Boolean(tlsRptRecord),
        tlsRptRecord,
        hasBimi: Boolean(bimiRecord),
        bimiRecord,
        dnssecEnabled,
        dsPresent: dsRes.records.length > 0,
        soaPresent: soaRes.records.length > 0,
        caaPresent: caaRecords.length > 0,
        nsCount: nsRecords.length,
        nsRedundant: nsRecords.length >= 2,
        mxCount: mxRecords.length,
        ipv6Ready: aaaaRecords.length > 0,
      },
      history: {
        rdap,
        subdomains,
        certificates: certHistory,
        waybackFirstSeen: wayback.firstSeen,
        waybackLastSeen: wayback.lastSeen,
      },
    });
  } catch (err) {
    console.error('[dns-check.error]', err instanceof Error ? err.message : err);
    res.status(500).json({ error: 'DNS check failed. Please try again.' });
  }
}
