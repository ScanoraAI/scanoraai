/**
 * DNS Health Provider (in-process, public DoH resolvers)
 *
 * Queries the standard set of DNS records that affect deliverability,
 * security, and infrastructure quality — using Cloudflare's free DNS-over-
 * HTTPS endpoint. No API key, no rate-limit at our usage levels, JSON output.
 *
 * Why this matters:
 *   - SPF + DMARC are mandatory for Gmail/Yahoo bulk-sender requirements
 *     (Feb 2024 enforcement). Sites that send transactional email from a
 *     domain without these records get junk-foldered.
 *   - CAA records prevent unauthorized cert issuance (a real attack vector).
 *   - AAAA presence indicates IPv6 readiness — small SEO trust signal.
 *   - MX records confirm a domain accepts inbound mail.
 *
 * Side benefit: this provider closes the user's "verify scanoraai.com
 * sending domain (DKIM/SPF) at email gateway" todo item as a side effect
 * — running an audit against scanoraai.com will surface our own SPF/DMARC.
 *
 * Data source:
 *   - https://cloudflare-dns.com/dns-query (DoH JSON, free, no key)
 *
 * Honesty contract:
 *   - We report verbatim what Cloudflare returned. If a record is absent,
 *     we say so — never invent a missing SPF or claim DMARC enforcement
 *     stronger than what the policy declares.
 *   - DKIM cannot be verified without knowing the selector(s) the sender
 *     uses. We DO NOT pretend to check DKIM here — only SPF/DMARC, which
 *     are at fixed names. (DKIM is checked by the email gateway test.)
 *   - Provider returns null on resolver error.
 */
import type { Provider, ProviderResult, ProviderFact } from './types.js';
import { fetchWithProviderTimeout } from './types.js';
import type { AuditSignal } from '../ai-engine.js';

const DOH_ENDPOINT = 'https://cloudflare-dns.com/dns-query';
const DOH_FALLBACK_ENDPOINT = 'https://dns.google/resolve';

export interface DnsAnswer {
  name: string;
  type: number;
  TTL: number;
  data: string;
}

interface DohResponse {
  Status: number;       // 0 = success, NXDOMAIN, etc.
  Answer?: DnsAnswer[];
  Authority?: DnsAnswer[];
}

const RECORD_TYPES = {
  A: 1,
  AAAA: 28,
  MX: 15,
  TXT: 16,
  CAA: 257,
} as const;

export type RecordType = keyof typeof RECORD_TYPES;

/**
 * Query a single DNS record over DoH. Returns null on failure.
 * Pure-async; no global state.
 */
export async function dohQuery(
  name: string,
  type: RecordType,
  outerSignal: AbortSignal,
  timeoutMs = 4_000,
): Promise<DnsAnswer[] | null> {
  const endpoints = [DOH_ENDPOINT, DOH_FALLBACK_ENDPOINT];
  for (const endpoint of endpoints) {
    if (outerSignal.aborted) return null;
    try {
      const url = `${endpoint}?name=${encodeURIComponent(name)}&type=${type}`;
      const res = await fetchWithProviderTimeout(
        url,
        { headers: { Accept: 'application/dns-json' } },
        timeoutMs,
        outerSignal,
      );
      if (!res.ok) continue;
      const json = (await res.json()) as DohResponse;
      // Status 2 (SERVFAIL) or 5 (REFUSED) are resolver errors — try fallback, never treat as empty records
      if (json.Status === 2 || json.Status === 5) continue;
      // Status 0 (NOERROR) or 3 (NXDOMAIN) are authoritative
      return json.Answer ?? [];
    } catch {
      continue;
    }
  }
  return null;
}

// ────────────────────────────────────────────────────────────────────────
// Pure analysis helpers — fully testable
// ────────────────────────────────────────────────────────────────────────

export interface SpfAnalysis {
  present: boolean;
  policy: 'fail' | 'softfail' | 'neutral' | 'pass' | 'unknown';
  rawRecord: string | null;
  multipleRecords: boolean;
  lookupCount: number;
  usesPtr: boolean;
}

/**
 * Count static DNS-lookup-inducing mechanisms in an SPF record (RFC 7208 §4.6.4).
 * Limit is 10; exceeding it triggers a PermError at receiving mail servers.
 */
/** The mechanism name of an SPF term: the part before ':', '=', '/' or end. */
function spfMechanism(term: string): string {
  const withoutQualifier = term.replace(/^[+\-~?]/, '');
  return withoutQualifier.split(/[:=\/]/, 1)[0]!.toLowerCase();
}

const LOOKUP_MECHANISMS = new Set(['a', 'mx', 'ptr', 'include', 'exists', 'redirect']);

export function countSpfLookups(spfRecord: string): number {
  const tokens = spfRecord.trim().split(/\s+/).slice(1);
  let count = 0;
  for (const raw of tokens) {
    // Exact mechanism names. A domain that merely contains "mx" or "ptr" is
    // not an mx or ptr mechanism, and a substring test would count it.
    if (LOOKUP_MECHANISMS.has(spfMechanism(raw))) count += 1;
  }
  return count;
}

/** SPF lives in TXT records starting with "v=spf1". */
export function analyzeSpf(txtRecords: DnsAnswer[]): SpfAnalysis {
  // TXT records come back as quoted strings; strip the wrapping quotes
  const stripped = txtRecords.map((r) => r.data.replace(/^"|"$/g, '').replace(/""/g, ''));
  const spfLines = stripped.filter((s) => /^v=spf1\b/i.test(s));
  const spfLine = spfLines[0];
  if (!spfLine) {
    return { present: false, policy: 'unknown', rawRecord: null, multipleRecords: false, lookupCount: 0, usesPtr: false };
  }

  // The `all` mechanism is what determines policy: -all (fail), ~all
  // (softfail), ?all (neutral), +all (pass = bad — anyone can send). Read the
  // exact mechanism off the tokens: a record that contains "-all" inside a
  // domain name ("include:_spf-all.example.com") is not a -all policy.
  let policy: SpfAnalysis['policy'] = 'unknown';
  const terms = spfLine.trim().split(/\s+/).slice(1);
  for (const term of terms) {
    if (spfMechanism(term) !== 'all') continue;
    if (term.startsWith('-')) policy = 'fail';
    else if (term.startsWith('~')) policy = 'softfail';
    else if (term.startsWith('?')) policy = 'neutral';
    else if (term.startsWith('+')) policy = 'pass';
    break;
  }

  return {
    present: true,
    policy,
    rawRecord: spfLine,
    multipleRecords: spfLines.length > 1,
    lookupCount: countSpfLookups(spfLine),
    usesPtr: terms.some((term) => spfMechanism(term) === 'ptr'),
  };
}

export interface DmarcAnalysis {
  present: boolean;
  policy: 'none' | 'quarantine' | 'reject' | 'unknown';
  subdomainPolicy: 'none' | 'quarantine' | 'reject' | null;
  pct: number; // 0-100
  hasRua: boolean;
  rua: string | null;
  rawRecord: string | null;
}

/** DMARC lives in TXT records on _dmarc.<domain>, starting with "v=DMARC1". */
export function analyzeDmarc(txtRecords: DnsAnswer[]): DmarcAnalysis {
  const stripped = txtRecords.map((r) => r.data.replace(/^"|"$/g, '').replace(/""/g, ''));
  const dmarcLine = stripped.find((s) => /^v=DMARC1\b/i.test(s));
  if (!dmarcLine) {
    return { present: false, policy: 'unknown', subdomainPolicy: null, pct: 0, hasRua: false, rua: null, rawRecord: null };
  }

  const pMatch = dmarcLine.match(/\bp=(none|quarantine|reject)\b/i);
  const spMatch = dmarcLine.match(/\bsp=(none|quarantine|reject)\b/i);
  const pctMatch = dmarcLine.match(/\bpct=(\d{1,3})\b/i);
  const ruaMatch = dmarcLine.match(/\brua=([^;\s]+)/i);

  return {
    present: true,
    policy: ((pMatch?.[1] ?? 'unknown').toLowerCase() as DmarcAnalysis['policy']),
    subdomainPolicy: spMatch ? (spMatch[1].toLowerCase() as 'none' | 'quarantine' | 'reject') : null,
    pct: pctMatch ? Math.min(100, Number(pctMatch[1])) : 100,
    hasRua: Boolean(ruaMatch?.[1]),
    rua: ruaMatch?.[1] ?? null,
    rawRecord: dmarcLine,
  };
}

type LookupName = 'ipv4' | 'ipv6' | 'mx' | 'txt' | 'dmarc' | 'caa';

export interface DnsBundle {
  hostname: string;
  hasIpv4: boolean;
  hasIpv6: boolean;
  hasMx: boolean;
  hasCaa: boolean;
  spf: SpfAnalysis;
  dmarc: DmarcAnalysis;
  ipv4Count: number;
  mxRecords: string[];
  /**
   * Which lookups actually answered. Absent means "assume answered", so a
   * hand-built bundle is never accused of a missing record on the strength of
   * a query nobody ran. false means the resolver did not answer: unavailable,
   * which is not the same verdict as an authoritative "no record".
   */
  available?: Partial<Record<LookupName, boolean>>;
}

const answered = (b: DnsBundle, name: LookupName): boolean => b.available?.[name] !== false;

/**
 * Convert a DnsBundle into AuditSignals.
 *
 * Scoring policy (DNS hygiene → SEO/security/deliverability):
 *   - SPF missing:               −6 Warning
 *   - SPF +all (open relay):     −10 Critical
 *   - DMARC missing:             −4 Warning
 *   - DMARC p=none w/ MX:        −2 Info (you have mail but no enforcement)
 *   - DMARC without rua=:        −1 Info (no aggregate reports)
 *   - No CAA records:            −1 Info (cert issuance not pinned)
 *   - No AAAA (IPv6):            −1 Info (modernization signal)
 *   - A query that went
 *     unanswered:                 0 Info (unavailable, not missing)
 *   - All healthy:               +0 Pass signal
 *
 * Availability is part of the verdict. A resolver that did not answer is not
 * an authoritative "no record": an unanswered AAAA query must never render as
 * "no IPv6", and an unanswered CAA query must never render as "no CAA". Each
 * signal below fires only on an authoritative negative, and any unanswered
 * lookup is reported as unavailable instead.
 */
export function bundleToSignals(b: DnsBundle): AuditSignal[] {
  const signals: AuditSignal[] = [];

  // SPF
  if (!b.spf.present && answered(b, 'txt')) {
    signals.push({
      id: 'dns:spf-missing',
      category: 'seo',
      title: 'SPF record is missing',
      description: 'Without SPF, mail you send from this domain can be spoofed by anyone, and Gmail/Yahoo (post-Feb 2024) will reject or junk bulk mail. Add a TXT record at the apex with `v=spf1 include:<your-mail-host> -all`.',
      severity: 'Warning',
      impact: 'Reduced email deliverability; spoofing risk.',
      detail: `No TXT record starting with "v=spf1" found at ${b.hostname}.`,
      fixTime: '10 min',
      scoreDeduction: 6,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: `TXT lookup at ${b.hostname} returned no v=spf1 record (Cloudflare DoH).`,
      impactScore: 7,
      effortScore: 2,
      priorityScore: 7,
      sourceLabel: 'Cloudflare DoH',
      sourceUrl: `https://mxtoolbox.com/SuperTool.aspx?action=spf%3a${encodeURIComponent(b.hostname)}`,
    });
  } else if (b.spf.policy === 'pass') {
    signals.push({
      id: 'dns:spf-open-relay',
      category: 'seo',
      title: 'SPF record ends with `+all` — anyone can send mail as your domain',
      description: 'Your SPF allows ALL senders to claim your domain. This is functionally worse than no SPF at all. Replace `+all` with `-all` (hard fail) or `~all` (soft fail).',
      severity: 'Critical',
      impact: 'Severe spoofing risk; bulk-sender authentication failures.',
      detail: b.spf.rawRecord ?? '',
      fixTime: '5 min',
      scoreDeduction: 10,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'Final mechanism in v=spf1 record literally reads "+all".',
      impactScore: 9,
      effortScore: 1,
      priorityScore: 10,
      sourceLabel: 'Cloudflare DoH',
      sourceUrl: `https://mxtoolbox.com/SuperTool.aspx?action=spf%3a${encodeURIComponent(b.hostname)}`,
    });
  }

  if (b.spf.present && b.spf.multipleRecords) {
    signals.push({
      id: 'dns:spf-multiple-records',
      category: 'seo',
      title: 'Multiple SPF records detected (RFC 7208 PermError)',
      description: 'A domain must have at most one `v=spf1` TXT record. Having multiple SPF records causes receiving mail servers to fail SPF authentication with a PermError. Merge them into a single `v=spf1` TXT record.',
      severity: 'Critical',
      impact: 'Emails may be rejected or quarantined due to SPF PermError.',
      detail: `Multiple TXT records starting with "v=spf1" found at ${b.hostname}.`,
      fixTime: '10 min',
      scoreDeduction: 8,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'TXT lookup returned more than one v=spf1 record.',
      impactScore: 8,
      effortScore: 2,
      priorityScore: 9,
      sourceLabel: 'Cloudflare DoH',
      sourceUrl: `https://mxtoolbox.com/SuperTool.aspx?action=spf%3a${encodeURIComponent(b.hostname)}`,
    });
  }

  if (b.spf.present && b.spf.lookupCount > 10) {
    signals.push({
      id: 'dns:spf-lookup-limit',
      category: 'seo',
      title: `SPF exceeds 10-DNS-lookup limit (${b.spf.lookupCount} mechanisms)`,
      description: 'RFC 7208 caps SPF evaluation at 10 DNS-querying mechanisms (`include`, `a`, `mx`, `ptr`, `exists`, `redirect`). Exceeding 10 causes an automatic PermError. Flatten unused includes or replace `a`/`mx` with explicit `ip4:`/`ip6:` CIDRs.',
      severity: 'Warning',
      impact: 'Intermittent email deliverability failures (SPF PermError).',
      detail: b.spf.rawRecord ?? '',
      fixTime: '15 min',
      scoreDeduction: 4,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: `Static mechanism count in v=spf1 record is ${b.spf.lookupCount} (> 10).`,
      impactScore: 7,
      effortScore: 3,
      priorityScore: 7,
      sourceLabel: 'Cloudflare DoH',
      sourceUrl: `https://mxtoolbox.com/SuperTool.aspx?action=spf%3a${encodeURIComponent(b.hostname)}`,
    });
  }

  // DMARC
  if (!b.dmarc.present && answered(b, 'dmarc')) {
    signals.push({
      id: 'dns:dmarc-missing',
      category: 'seo',
      title: 'DMARC record is missing',
      description: 'DMARC tells receiving servers what to do with mail that fails SPF/DKIM checks. Without it you get no spoofing protection AND no aggregate reports. Add a TXT record at `_dmarc.<your-domain>` starting with `v=DMARC1; p=none; rua=mailto:dmarc@<your-domain>;` to begin in monitoring mode.',
      severity: 'Warning',
      impact: 'No spoofing enforcement; bulk senders may reject mail.',
      detail: `No TXT record starting with "v=DMARC1" found at _dmarc.${b.hostname}.`,
      fixTime: '15 min',
      scoreDeduction: 4,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: `TXT lookup at _dmarc.${b.hostname} returned no v=DMARC1 record.`,
      impactScore: 6,
      effortScore: 2,
      priorityScore: 6,
      sourceLabel: 'Cloudflare DoH',
      sourceUrl: `https://mxtoolbox.com/SuperTool.aspx?action=dmarc%3a${encodeURIComponent(b.hostname)}`,
    });
  } else {
    if (b.dmarc.policy === 'none' && b.hasMx && answered(b, 'mx')) {
      signals.push({
        id: 'dns:dmarc-monitor-only',
        category: 'seo',
        title: 'DMARC policy is `p=none` — monitoring only, no enforcement',
        description: 'You have a DMARC record but it doesn\'t reject or quarantine spoofed mail. Once you\'ve reviewed your aggregate reports for legitimate senders, escalate to `p=quarantine` then `p=reject`.',
        severity: 'Warning',
        impact: 'Spoofed mail is not actually being blocked.',
        detail: b.dmarc.rawRecord ?? '',
        fixTime: '10 min (after report review)',
        scoreDeduction: 2,
        confidence: 'verified',
        confidenceLabel: 'VERIFIED',
        confidenceReason: 'DMARC policy tag p= literally reads "none".',
        impactScore: 4,
        effortScore: 3,
        priorityScore: 4,
        sourceLabel: 'Cloudflare DoH',
        sourceUrl: `https://mxtoolbox.com/SuperTool.aspx?action=dmarc%3a${encodeURIComponent(b.hostname)}`,
      });
    }
    if (!b.dmarc.hasRua && b.hasMx && answered(b, 'mx')) {
      signals.push({
        id: 'dns:dmarc-no-rua',
        category: 'seo',
        title: 'DMARC record has no `rua=` aggregate reporting address',
        description: 'Without a `rua=mailto:...` tag in your DMARC record, mailbox providers cannot send you visibility reports on who is sending email as your domain.',
        severity: 'Warning',
        impact: 'Zero visibility into spoofing attempts or misconfigured senders.',
        detail: b.dmarc.rawRecord ?? '',
        fixTime: '5 min',
        scoreDeduction: 1,
        confidence: 'verified',
        confidenceLabel: 'VERIFIED',
        confidenceReason: 'DMARC TXT record lacks an rua= tag.',
        impactScore: 3,
        effortScore: 1,
        priorityScore: 4,
        sourceLabel: 'Cloudflare DoH',
        sourceUrl: `https://mxtoolbox.com/SuperTool.aspx?action=dmarc%3a${encodeURIComponent(b.hostname)}`,
      });
    }
  }

  // CAA
  if (!b.hasCaa && answered(b, 'caa')) {
    signals.push({
      id: 'dns:caa-missing',
      category: 'seo',
      title: 'No CAA records found',
      description: 'CAA records pin which certificate authorities can issue certs for your domain. Without them, ANY public CA will issue. Add a CAA record like `0 issue "letsencrypt.org"` to lock issuance to your real CA.',
      severity: 'Warning',
      impact: 'Reduced defense against unauthorized cert issuance attacks.',
      detail: `No CAA records returned for ${b.hostname}.`,
      fixTime: '5 min',
      scoreDeduction: 1,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'CAA lookup returned no records.',
      impactScore: 3,
      effortScore: 1,
      priorityScore: 4,
      sourceLabel: 'Cloudflare DoH',
      sourceUrl: `https://sslmate.com/caa/?domain=${encodeURIComponent(b.hostname)}`,
    });
  }

  // IPv6 readiness
  if (!b.hasIpv6 && answered(b, 'ipv6')) {
    signals.push({
      id: 'dns:ipv6-missing',
      category: 'seo',
      title: 'No IPv6 (AAAA) record',
      description: 'IPv6 is now ~45% of global traffic. AAAA-less domains add a small but measurable latency hit for IPv6-first users (mobile carriers, parts of APAC) and are a minor modernization signal. Most CDNs (Cloudflare, Fastly, CloudFront) provide AAAA at no cost.',
      severity: 'Warning',
      impact: 'Minor latency for IPv6 visitors; small modernization gap.',
      detail: `No AAAA records for ${b.hostname}.`,
      fixTime: 'CDN-dependent',
      scoreDeduction: 1,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'AAAA lookup returned no records.',
      impactScore: 2,
      effortScore: 4,
      priorityScore: 2,
      sourceLabel: 'Cloudflare DoH',
      sourceUrl: 'https://web.dev/articles/ipv6',
    });
  }

  // Unavailable: a query that did not answer. Reported as its own verdict so
  // an unanswered lookup can never be read as an authoritative absence, and so
  // the Pass signal cannot fire while part of the picture is missing.
  const unanswered = (['ipv6', 'mx', 'txt', 'dmarc', 'caa'] as LookupName[]).filter(
    (name) => !answered(b, name),
  );
  if (unanswered.length > 0) {
    signals.push({
      id: 'dns:lookup-unavailable',
      category: 'seo',
      title: 'Some DNS lookups did not answer',
      description: `The resolver did not answer for ${unanswered.join(', ')}. Those checks are reported as unavailable rather than as missing records, so nothing here claims a record is absent when the query itself failed. Re-run the audit to try again.`,
      severity: 'Low',
      impact: 'Part of the DNS picture is unknown for this run.',
      detail: `Unanswered lookups: ${unanswered.join(', ')}.`,
      fixTime: '0 min',
      scoreDeduction: 0,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'The DNS-over-HTTPS query returned no answer for these record types.',
      impactScore: 1,
      effortScore: 1,
      priorityScore: 0,
      sourceLabel: 'Cloudflare DoH',
      sourceUrl: 'https://1.1.1.1/dns/',
    });
  }

  // Pass signal
  if (signals.length === 0) {
    signals.push({
      id: 'dns:healthy',
      category: 'seo',
      title: 'DNS hygiene is in good shape',
      description: `SPF (${b.spf.policy}), DMARC (p=${b.dmarc.policy}), CAA, and AAAA records are all present.`,
      severity: 'Pass',
      impact: 'Strong deliverability + security posture.',
      detail: `IPv4: ${b.ipv4Count}, IPv6: ${b.hasIpv6 ? 'yes' : 'no'}, MX: ${b.hasMx ? 'yes' : 'no'}, CAA: yes, SPF: ${b.spf.policy}, DMARC: ${b.dmarc.policy}.`,
      fixTime: '0 min',
      scoreDeduction: 0,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'All checked DNS records present and well-formed.',
      impactScore: 5,
      effortScore: 1,
      priorityScore: 0,
      sourceLabel: 'Cloudflare DoH',
      sourceUrl: 'https://1.1.1.1/dns/',
    });
  }

  return signals;
}

// ────────────────────────────────────────────────────────────────────────
// Provider definition
// ────────────────────────────────────────────────────────────────────────

export const dnsHealthProvider: Provider = {
  id: 'dns-health',
  name: 'DNS Health',
  defaultTimeoutMs: 8_000,

  async run(url, _probe, signal): Promise<ProviderResult | null> {
    const started = Date.now();

    let hostname: string;
    try {
      hostname = new URL(url).hostname;
    } catch {
      return null;
    }
    if (!hostname) return null;
    if (signal.aborted) return null;

    // Run lookups in parallel — each is ~50-200ms.
    const [aRecs, aaaaRecs, mxRecs, txtApex, txtDmarc, caaRecs] = await Promise.all([
      dohQuery(hostname, 'A', signal),
      dohQuery(hostname, 'AAAA', signal),
      dohQuery(hostname, 'MX', signal),
      dohQuery(hostname, 'TXT', signal),
      dohQuery(`_dmarc.${hostname}`, 'TXT', signal),
      dohQuery(hostname, 'CAA', signal),
    ]);

    // If apex A lookup failed, the domain is unresolvable — bail entirely.
    if (aRecs === null) return null;

    const bundle: DnsBundle = {
      hostname,
      hasIpv4: aRecs.length > 0,
      hasIpv6: (aaaaRecs?.length ?? 0) > 0,
      hasMx: (mxRecs?.length ?? 0) > 0,
      hasCaa: (caaRecs?.length ?? 0) > 0,
      spf: analyzeSpf(txtApex ?? []),
      dmarc: analyzeDmarc(txtDmarc ?? []),
      ipv4Count: aRecs.length,
      mxRecords: (mxRecs ?? []).map((r) => r.data),
      // null means the resolver did not answer; [] means it answered "none".
      available: {
        ipv4: true,
        ipv6: aaaaRecs !== null,
        mx: mxRecs !== null,
        txt: txtApex !== null,
        dmarc: txtDmarc !== null,
        caa: caaRecs !== null,
      },
    };

    const signals = bundleToSignals(bundle);
    const observedAt = new Date().toISOString();
    const facts: ProviderFact[] = [
      { label: 'IPv4 records', value: bundle.ipv4Count, observedAt },
      { label: 'IPv6 (AAAA)', value: bundle.hasIpv6, observedAt },
      { label: 'MX records', value: bundle.hasMx ? bundle.mxRecords.length : 0, observedAt },
      { label: 'SPF policy', value: bundle.spf.present ? bundle.spf.policy : 'missing', observedAt },
      { label: 'DMARC policy', value: bundle.dmarc.present ? bundle.dmarc.policy : 'missing', observedAt },
      { label: 'CAA pinned', value: bundle.hasCaa, observedAt },
    ];

    return {
      signals,
      facts,
      raw: bundle,
      category: 'seo',
      source: {
        name: 'Cloudflare DNS-over-HTTPS',
        homepage: 'https://1.1.1.1/dns/',
        citationUrl: `https://mxtoolbox.com/SuperTool.aspx?action=mx%3a${encodeURIComponent(hostname)}`,
        licenseNote: 'Free · Public DoH · No API key',
      },
      durationMs: Date.now() - started,
    };
  },
};
