/**
 * Parse the persisted full self-audit report only. Summary/pending responses
 * are not full reports, even when they contain a fresh response timestamp.
 * Do not substitute archive values, neutral zero defaults, or guessed sources.
 */
type RecordValue = Record<string, unknown>;
const PILLARS = ['seo', 'performance', 'ux', 'design'] as const;
type Pillar = typeof PILLARS[number];
type ScoreName = 'overall' | Pillar;
const EVIDENCE = ['measured', 'field', 'lab', 'observed', 'inferred', 'ai_explained', 'unavailable'] as const;
type Evidence = typeof EVIDENCE[number];
type PublishedScore = { value: number | null; provenance: string };
export interface PublishedProvider {
  name: string; available: boolean; grade: string | null;
  sourceUrl: string | null; error: string | null;
  facts: Array<{ label: string; value: string | number | boolean | null; observedAt: string | null }>;
}
export interface PublishedFinding {
  id: string; title: string; severity: string | null; category: string | null;
  source: string | null; sourceUrl: string | null; evidence: Evidence;
  deduction: number | null; description: string | null; detail: string | null; fix: string | null;
}
export interface PublishedSelfAudit {
  url: string; scannedAt: string | null; engineVersion: string | null;
  fingerprint: string | null; pagesScanned: number | null; checksRun: number | null;
  scores: Record<ScoreName, PublishedScore>; providers: PublishedProvider[] | null;
  findings: PublishedFinding[] | null;
  stability: { runCount: number; median: number; min: number; max: number } | null;
  mobileLighthouse: { runCount: number; median: number; min: number; max: number } | null;
  accessChallenge: { desktop: string; mobile: string; desktopRunsRejected: number; mobileRunsRejected: number } | null;
}
function record(value: unknown): RecordValue {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as RecordValue : {};
}
function nonempty(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length ? value.trim() : null;
}
function count(value: unknown): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
}
function score(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;
}
export function publishedTimestamp(value: unknown): string | null {
  const candidate = nonempty(value);
  // Store times must have an explicit timezone. Do not invent a time from a date.
  if (!candidate || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(candidate)) return null;
  const timestamp = Date.parse(candidate);
  if (!Number.isFinite(timestamp)) return null;
  return new Date(timestamp).toISOString();
}
function safeUrl(value: unknown): string | null {
  const text = nonempty(value);
  if (!text) return null;
  try {
    const url = new URL(text);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    // Public report citations should never expose provider credentials.
    if ([...url.searchParams.keys()].some(key => /^(?:api[_-]?key|access[_-]?token|token|secret|password|auth|authorization|signature)$/i.test(key))) return null;
    return url.href;
  } catch { return null; }
}
function selfTarget(value: unknown): string | null {
  const url = safeUrl(value);
  if (!url || !['scanoraai.com', 'www.scanoraai.com', 'test.scanoraai.com'].includes(new URL(url).hostname)) return null;
  return url;
}
function band(value: unknown, mobile = false): PublishedSelfAudit['stability'] {
  const raw = record(value);
  const runCount = count(raw.runCount);
  const median = score(mobile ? raw.score : raw.median);
  const min = score(mobile ? raw.scoreMin : raw.min);
  const max = score(mobile ? raw.scoreMax : raw.max);
  return runCount !== null && runCount >= 1 && median !== null && min !== null && max !== null
    && min <= median && median <= max && (runCount > 1 || (min === median && median === max))
    ? { runCount, median, min, max } : null;
}
export function parsePublishedSelfAudit(input: unknown): PublishedSelfAudit | null {
  const raw = record(input);
  const url = selfTarget(raw.url);
  // The summary fallback contains no explicit target. Never present it as a full report.
  if (raw.pending === true || !url) return null;
  const metadata = record(raw.metadata);
  const values = record(raw.scores);
  const dataSources = record(raw.dataSources);
  const scores = {} as Record<ScoreName, PublishedScore>;
  for (const pillar of PILLARS) {
    const source = record(dataSources[pillar]);
    const labels = [source.probe === true ? 'HTTP probe' : null, source.lighthouse === true ? 'Lighthouse' : null].filter(Boolean);
    const value = source.verified === true && labels.length > 0 ? score(values[pillar]) : null;
    scores[pillar] = { value, provenance: value === null ? 'Unavailable: verified score not recorded' : labels.join(' + ') };
  }
  const overall = PILLARS.every(pillar => scores[pillar].value !== null) ? score(values.overall) : null;
  scores.overall = { value: overall, provenance: overall === null ? 'Unavailable: verified overall score not recorded or incomplete pillar evidence' : 'Recorded overall score; all pillars have verified input' };
  const providers = Array.isArray(raw.thirdPartyResults) ? raw.thirdPartyResults.flatMap((item): PublishedProvider[] => {
    const p = record(item);
    const name = nonempty(p.providerName);
    if (!name) return [];
    const available = p.available === true;
    const facts = available && Array.isArray(p.facts) ? p.facts.flatMap((item): PublishedProvider['facts'] => {
      const fact = record(item);
      const label = nonempty(fact.label);
      if (!label) return [];
      const value = fact.value;
      return [{ label, value: typeof value === 'string' || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value)) ? value : null, observedAt: publishedTimestamp(fact.observedAt) }];
    }) : [];
    return [{ name, available, grade: available ? nonempty(record(p.grade).letter) : null, sourceUrl: safeUrl(record(p.source).citationUrl), error: !available && nonempty(p.error) ? 'Provider returned an unavailable result.' : null, facts }];
  }) : null;
  const findings = Array.isArray(raw.signals) ? raw.signals.flatMap((item, index): PublishedFinding[] => {
    const signal = record(item);
    const title = nonempty(signal.title);
    if (!title) return [];
    const evidence = EVIDENCE.find(label => signal.evidenceLabel === label) ?? 'unavailable';
    return [{
      id: nonempty(signal.id) ?? `recorded-finding-${index}`,
      title, severity: nonempty(signal.severity), category: nonempty(signal.category),
      source: nonempty(signal.source) ?? nonempty(signal.sourceLabel),
      sourceUrl: safeUrl(signal.sourceUrl), evidence,
      deduction: count(signal.scoreDeduction),
      description: nonempty(signal.description), detail: nonempty(signal.detail),
      fix: nonempty(signal.codeAfter),
    }];
  }) : null;

  const access=record(raw.psiAccessChallenge);
  const allowedStatus = (value:unknown):value is string => ['none','partial','unavailable'].includes(String(value));
  const desktopRejected=count(access.desktopRunsRejected);
  const mobileRejected=count(access.mobileRunsRejected);
  const accessChallenge = allowedStatus(access.desktop) && allowedStatus(access.mobile)
    && desktopRejected !== null && mobileRejected !== null && desktopRejected + mobileRejected > 0
    ? {desktop:access.desktop,mobile:access.mobile,desktopRunsRejected:desktopRejected,mobileRunsRejected:mobileRejected}
    : null;
  return {
    url, scannedAt: publishedTimestamp(raw.scannedAt),
    engineVersion: nonempty(metadata.engineVersion) ?? nonempty(raw.engineVersion),
    fingerprint: nonempty(raw.auditFingerprint) ?? nonempty(raw.fingerprint),
    pagesScanned: count(metadata.pagesScanned), checksRun: count(metadata.signalsAnalyzed),
    scores, providers, findings, accessChallenge,
    stability: record(dataSources.performance).lighthouse === true ? band(raw.stability) : null,
    mobileLighthouse: dataSources.mobileLighthouse === true ? band(raw.mobilePerfScore, true) : null,
  };
}
