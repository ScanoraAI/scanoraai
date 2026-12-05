/**
 * Provider: Website Carbon API (CO₂ per page view + green-host check)
 *
 * Endpoint: GET https://api.websitecarbon.com/site?url=<url>
 *
 * Returns:
 *   - bytes: bytes transferred for the page
 *   - green: hosted on a "green" host (Green Web Foundation database)
 *   - cleanerThan: percentile (0..1) — 0.6 means cleaner than 60% of sites tested
 *   - statistics.co2.grid.grams: grams of CO₂ emitted per page view (grid mix)
 *   - statistics.co2.renewable.grams: same, if 100% renewable
 *   - statistics.energy: kWh per page view
 *
 * Why it's credible:
 *   - Founded by Mightybytes / Wholegrain Digital — published methodology.
 *   - cleanerThan percentile is computed against ~50M tested sites.
 *   - Green-host status comes from Green Web Foundation's open database.
 *
 * Honesty contract:
 *   - We surface raw upstream numbers. No interpretation.
 *   - Failure (network / rate-limit / malformed) returns null.
 *   - Sustainability is its own category — never blended into perf/ux/seo
 *     scores (those scores wouldn't reflect carbon).
 *
 * Verify URL: https://www.websitecarbon.com/website/?url=<url>
 */
import type { Provider, ProviderResult } from './types.js';
import { fetchWithProviderTimeout } from './types.js';
import type { AuditSignal, RealProbeData } from '../ai-engine.js';
import {
  buildCarbonContext,
  loadCarbonHistory,
  saveCarbonHistory,
} from '../carbon-context.js';

const CARBON_API = 'https://api.websitecarbon.com/site';
const CARBON_PUBLIC = 'https://www.websitecarbon.com/website/';

interface CarbonRaw {
  url?: unknown;
  green?: unknown;
  bytes?: unknown;
  cleanerThan?: unknown;
  statistics?: {
    adjustedBytes?: unknown;
    energy?: unknown;
    co2?: {
      grid?: { grams?: unknown; litres?: unknown };
      renewable?: { grams?: unknown; litres?: unknown };
    };
  };
}

interface ParsedCarbon {
  green: boolean;
  bytes: number | null;
  cleanerThanPercent: number | null;   // 0..100
  co2GramsGrid: number | null;
  co2GramsRenewable: number | null;
  energyKwh: number | null;
}

function parseCarbon(raw: CarbonRaw): ParsedCarbon | null {
  if (typeof raw.green !== 'boolean') return null;
  const bytes = typeof raw.bytes === 'number' ? raw.bytes : null;
  const cleanerThan = typeof raw.cleanerThan === 'number' ? Math.round(raw.cleanerThan * 100) : null;
  const co2Grid =
    typeof raw.statistics?.co2?.grid?.grams === 'number' ? (raw.statistics.co2.grid.grams as number) : null;
  const co2Renew =
    typeof raw.statistics?.co2?.renewable?.grams === 'number'
      ? (raw.statistics.co2.renewable.grams as number)
      : null;
  const energy = typeof raw.statistics?.energy === 'number' ? (raw.statistics.energy as number) : null;
  return {
    green: raw.green,
    bytes,
    cleanerThanPercent: cleanerThan,
    co2GramsGrid: co2Grid,
    co2GramsRenewable: co2Renew,
    energyKwh: energy,
  };
}

export const websiteCarbonProvider: Provider = {
  id: 'website-carbon',
  name: 'Website Carbon',
  defaultTimeoutMs: 12_000,

  async run(url: string, _probe: RealProbeData | undefined, signal: AbortSignal): Promise<ProviderResult | null> {
    const start = Date.now();
    const apiUrl = `${CARBON_API}?url=${encodeURIComponent(url)}`;
    const citationUrl = `${CARBON_PUBLIC}?url=${encodeURIComponent(url)}`;

    let raw: CarbonRaw;
    try {
      const res = await fetchWithProviderTimeout(
        apiUrl,
        { method: 'GET', headers: { accept: 'application/json' } },
        12_000,
        signal,
      );
      if (!res.ok) return null;
      const json = (await res.json()) as unknown;
      if (!json || typeof json !== 'object') return null;
      raw = json as CarbonRaw;
    } catch {
      return null;
    }

    const parsed = parseCarbon(raw);
    if (!parsed) return null;

    const observedAt = new Date().toISOString();
    const signals: AuditSignal[] = [];

    // ── Carbon context (Layer: contextualization) ───────────────────────
    // Pair the raw grams with reference-class context (vs. Website Carbon's
    // ~50M-site global average), per-URL history rank (vs. prior audits we've
    // stored for this URL), and a deterministic one-line recommendation.
    // Auditor finding: raw "0.45g of CO₂" is meaningless without context.
    let priorReadings: Array<{ co2Grams: number; observedAt: string }> = [];
    try {
      const priorHistory = loadCarbonHistory(url);
      priorReadings = priorHistory?.entries ?? [];
    } catch {
      priorReadings = [];
    }
    const carbonCtx = buildCarbonContext({
      co2GramsGrid: parsed.co2GramsGrid,
      cleanerThanPercent: parsed.cleanerThanPercent,
      green: parsed.green,
      priorReadings,
    });
    // Persist this reading AFTER reading prior history, so the context
    // line reflects "vs. previous audit" rather than "vs. self".
    if (parsed.co2GramsGrid !== null) {
      try {
        saveCarbonHistory(url, parsed.co2GramsGrid, observedAt);
      } catch {
        // non-fatal
      }
    }

    // Sustainability isn't in the legacy Category enum. We attach signals
    // to 'performance' since carbon footprint correlates with page weight,
    // but tag them with sourceLabel='Website Carbon' so the UI groups them
    // under a separate "Sustainability" panel.

    // ── Headline cleanerThan signal ─────────────────────────────────────
    if (parsed.cleanerThanPercent !== null) {
      const sev: 'Pass' | 'Low' | 'Medium' | 'Critical' =
        parsed.cleanerThanPercent >= 80 ? 'Pass' :
        parsed.cleanerThanPercent >= 50 ? 'Low' :
        parsed.cleanerThanPercent >= 20 ? 'Medium' : 'Critical';
      // Auditor finding: "0.45g of CO₂" alone is meaningless. Pair the raw
      // grams with three deterministic context lines from buildCarbonContext:
      // (1) global anchor vs. Website Carbon's published average + their
      // ~50M-site percentile, (2) per-URL trend vs. our stored history (only
      // when ≥1 prior reading exists — we never invent context), (3) a
      // severity-graded one-line recommendation.
      const contextLines = [
        carbonCtx.globalContext,
        carbonCtx.historyContext,
        `Recommendation: ${carbonCtx.recommendation}`,
      ].filter((s): s is string => typeof s === 'string' && s.length > 0);
      signals.push({
        id: 'website-carbon:cleaner-than',
        category: 'performance',
        title: `Cleaner than ${parsed.cleanerThanPercent}% of websites tested`,
        description: contextLines.join('\n\n'),
        severity: sev,
        impact:
          sev === 'Pass'
            ? 'Your page is in the top 20% for environmental efficiency.'
            : 'Heavier pages mean higher CO₂ per view. Same fixes that improve performance also reduce carbon.',
        detail: `Verify at ${citationUrl}`,
        fixTime: 'Varies',
        scoreDeduction: 0, // sustainability is informational — never deducts perf score
        confidence: 'verified',
        confidenceLabel: 'VERIFIED',
        confidenceReason: 'Computed by Website Carbon using The Green Web Foundation methodology.',
        impactScore: 0,
        effortScore: 0,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: 'Website Carbon',
      });
    }

    // ── Green host signal ───────────────────────────────────────────────
    signals.push({
      id: 'website-carbon:green-host',
      category: 'performance',
      title: parsed.green
        ? 'Hosted on a verified green host'
        : 'Host not in The Green Web Foundation database',
      description: parsed.green
        ? 'Your hosting provider is listed in The Green Web Foundation\'s green-energy database.'
        : 'Your host is not in The Green Web Foundation\'s green-energy database.',
      severity: 'Pass', // we don't penalise — many great hosts simply aren't enrolled
      impact: parsed.green
        ? 'Page view emissions are likely lower than calculated grid-mix figures.'
        : 'CO₂ figures shown use grid-average energy mix.',
      detail: `Verify at ${citationUrl}`,
      fixTime: 'N/A',
      scoreDeduction: 0,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'Lookup against the open Green Web Foundation database.',
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
      sourceUrl: citationUrl,
      sourceLabel: 'Website Carbon',
    });

    return {
      signals,
      facts: [
        ...(parsed.co2GramsGrid !== null
          ? [{ label: 'CO₂ per page view (grid)', value: `${parsed.co2GramsGrid.toFixed(2)} g`, observedAt }]
          : []),
        ...(parsed.cleanerThanPercent !== null
          ? [{ label: 'Cleaner than', value: `${parsed.cleanerThanPercent}% of sites`, observedAt }]
          : []),
        // Reference-class anchor + per-URL trend + recommendation. These are
        // pure-function outputs of buildCarbonContext, so they're auditable
        // and tested independently of the HTTP fetch.
        { label: 'Global context', value: carbonCtx.globalContext, observedAt },
        ...(carbonCtx.historyContext !== null
          ? [{ label: 'Vs. your past audits', value: carbonCtx.historyContext, observedAt }]
          : []),
        { label: 'Recommendation', value: carbonCtx.recommendation, observedAt },
        { label: 'Green host', value: parsed.green, observedAt },
        ...(parsed.bytes !== null
          ? [{ label: 'Page bytes (carbon estimate)', value: parsed.bytes, observedAt }]
          : []),
        ...(parsed.energyKwh !== null
          ? [{ label: 'Energy per view', value: `${parsed.energyKwh.toFixed(5)} kWh`, observedAt }]
          : []),
      ],
      ...(parsed.cleanerThanPercent !== null ? {
        grade: {
          letter:
            parsed.cleanerThanPercent >= 80 ? 'A' :
            parsed.cleanerThanPercent >= 60 ? 'B' :
            parsed.cleanerThanPercent >= 40 ? 'C' :
            parsed.cleanerThanPercent >= 20 ? 'D' : 'F',
          numeric: parsed.cleanerThanPercent,
          summary: `Cleaner than ${parsed.cleanerThanPercent}% of websites`,
        },
      } : {}),
      raw,
      category: 'sustainability',
      source: {
        name: 'Website Carbon',
        homepage: 'https://www.websitecarbon.com/',
        citationUrl,
        licenseNote: 'Free · No API key · Open methodology',
      },
      durationMs: Date.now() - start,
    };
  },
};
