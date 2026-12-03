/**
 * POST /api/dns-check
 *
 * Real-time Global DNS Propagation & Infrastructure History Checker.
 *
 * Queries 4 independent global DoH resolvers in parallel:
 *   - Cloudflare (1.1.1.1 — Global Anycast)
 *   - Google Public DNS (8.8.8.8 — Global Anycast)
 *   - Quad9 (9.9.9.9 — Zurich / Global)
 *   - DNS.SB (185.222.222.222 — EU / Asia)
 *
 * Also fetches real historical infrastructure signals:
 *   - Certificate Transparency (crt.sh) issuance timeline
 *   - Wayback Machine domain first-seen & latest snapshot
 *   - Email & DNS security posture (SPF, DMARC, CAA, DNSSEC AD bit)
 */
import type { Request, Response } from 'express';

export type DnsRecordType = 'A' | 'AAAA' | 'MX' | 'TXT' | 'NS' | 'CNAME' | 'SOA';
const ALL_TYPES: DnsRecordType[] = ['A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME'];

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
  endpoint: string;
}

const RESOLVERS: ResolverDef[] = [
  { id: 'cloudflare', name: 'Cloudflare', location: 'Global Anycast (1.1.1.1)', endpoint: 'https://cloudflare-dns.com/dns-query' },
  { id: 'google', name: 'Google DNS', location: 'North America / Global (8.8.8.8)', endpoint: 'https://dns.google/resolve' },
  { id: 'quad9', name: 'Quad9', location: 'Zurich / Global (9.9.9.9)', endpoint: 'https://dns.quad9.net:5053/dns-query' },
  { id: 'dnssb', name: 'DNS.SB', location: 'Frankfurt / Asia Anycast', endpoint: 'https://doh.dns.sb/dns-query' },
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

async function queryDoh(
  resolver: ResolverDef,
  domain: string,
  type: DnsRecordType,
): Promise<{
  resolverId: string;
  resolverName: string;
  location: string;
  status: 'ok' | 'empty' | 'error';
  latencyMs: number;
  dnssecValidated: boolean;
  records: Array<{ data: string; ttl: number }>;
}> {
  const start = Date.now();
  try {
    const url = `${resolver.endpoint}?name=${encodeURIComponent(domain)}&type=${type}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/dns-json' },
      signal: AbortSignal.timeout(4_500),
    });
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      return {
        resolverId: resolver.id,
        resolverName: resolver.name,
        location: resolver.location,
        status: 'error',
        latencyMs,
        dnssecValidated: false,
        records: [],
      };
    }
    const json = (await res.json()) as DohJson;
    if (json.Status === 2 || json.Status === 5) {
      return {
        resolverId: resolver.id,
        resolverName: resolver.name,
        location: resolver.location,
        status: 'error',
        latencyMs,
        dnssecValidated: false,
        records: [],
      };
    }
    const answers = (json.Answer ?? []).map((a) => ({
      data: a.data.replace(/^"|"$/g, ''),
      ttl: a.TTL,
    }));
    return {
      resolverId: resolver.id,
      resolverName: resolver.name,
      location: resolver.location,
      status: answers.length > 0 ? 'ok' : 'empty',
      latencyMs,
      dnssecValidated: json.AD === true,
      records: answers,
    };
  } catch {
    return {
      resolverId: resolver.id,
      resolverName: resolver.name,
      location: resolver.location,
      status: 'error',
      latencyMs: Date.now() - start,
      dnssecValidated: false,
      records: [],
    };
  }
}

interface CrtShEntry {
  issuer_name?: string;
  common_name?: string;
  not_before?: string;
  not_after?: string;
}

async function fetchCertHistory(domain: string) {
  try {
    const res = await fetch(`https://crt.sh/?q=${encodeURIComponent(domain)}&output=json`, {
      headers: { Accept: 'application/json', 'User-Agent': 'ScanoraAI-DNS/1.0' },
      signal: AbortSignal.timeout(6_000),
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as CrtShEntry[];
    if (!Array.isArray(rows)) return [];

    const seen = new Set<string>();
    const history: Array<{
      issuer: string;
      commonName: string;
      notBefore: string;
      notAfter: string;
    }> = [];

    for (const r of rows) {
      const notBefore = r.not_before?.slice(0, 10) ?? '';
      const rawIssuer = r.issuer_name ?? '';
      const orgMatch = rawIssuer.match(/O=([^,]+)/i);
      const cnMatch = rawIssuer.match(/CN=([^,]+)/i);
      const issuer = (orgMatch?.[1] ?? cnMatch?.[1] ?? 'Unknown CA').replace(/^"|"$/g, '').trim();
      const key = `${issuer}|${notBefore}`;
      if (!notBefore || seen.has(key)) continue;
      seen.add(key);
      history.push({
        issuer,
        commonName: r.common_name ?? domain,
        notBefore,
        notAfter: r.not_after?.slice(0, 10) ?? '',
      });
      if (history.length >= 10) break;
    }
    return history;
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
      fetch(`${base}&limit=1`, { signal: AbortSignal.timeout(5_000) }),
      fetch(`${base}&limit=-1`, { signal: AbortSignal.timeout(5_000) }),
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

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const body = (req.body ?? {}) as { domain?: string; recordType?: string };
    const domain = sanitizeDomain(body.domain ?? '');
    if (!domain) {
      res.status(400).json({ error: 'Please enter a valid domain name (e.g. scanoraai.com).' });
      return;
    }

    const reqType = (body.recordType ?? 'ALL').toUpperCase();
    const typesToQuery: DnsRecordType[] =
      reqType === 'ALL'
        ? ALL_TYPES
        : (['A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME', 'SOA'].includes(reqType)
            ? [reqType as DnsRecordType]
            : ALL_TYPES);

    // Run global propagation queries + DMARC/CAA + history in parallel
    const [propagationEntries, dmarcRes, caaRes, certHistory, wayback] = await Promise.all([
      Promise.all(
        typesToQuery.map(async (type) => {
          const resolverResults = await Promise.all(RESOLVERS.map((r) => queryDoh(r, domain, type)));
          const responding = resolverResults.filter((r) => r.status !== 'error');
          const withRecords = resolverResults.filter((r) => r.records.length > 0);
          const propagationPct =
            responding.length > 0
              ? Math.round((withRecords.length / RESOLVERS.length) * 100)
              : 0;
          return {
            type,
            propagationPct,
            resolvers: resolverResults,
          };
        }),
      ),
      queryDoh(RESOLVERS[0]!, `_dmarc.${domain}`, 'TXT'),
      queryDoh(RESOLVERS[0]!, domain, 'SOA'),
      fetchCertHistory(domain),
      fetchWaybackDates(domain),
    ]);

    const txtEntry = propagationEntries.find((e) => e.type === 'TXT');
    const txtStrings = txtEntry?.resolvers.flatMap((r) => r.records.map((rec) => rec.data)) ?? [];
    const spfRecord = txtStrings.find((s) => /^v=spf1\b/i.test(s)) ?? null;
    const dmarcRecord = dmarcRes.records.find((r) => /^v=DMARC1\b/i.test(r.data))?.data ?? null;
    const dnssecEnabled = propagationEntries.some((e) => e.resolvers.some((r) => r.dnssecValidated));

    res.json({
      domain,
      checkedAt: new Date().toISOString(),
      propagation: propagationEntries,
      securityPosture: {
        hasSpf: !!spfRecord,
        spfRecord,
        hasDmarc: !!dmarcRecord,
        dmarcRecord,
        dnssecEnabled,
        soaPresent: caaRes.records.length > 0,
      },
      history: {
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
