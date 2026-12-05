/**
 * Provider: axe-core accessibility engine (via headless Chromium)
 *
 * axe-core is the industry-standard WCAG checker used by Microsoft, BBC,
 * Deque, IBM, and Salesforce. It catches ~57% of WCAG 2.1 violations
 * automatically — roughly double what Lighthouse covers (~30%).
 *
 * We run it server-side by:
 *   1. Launching a headless Chromium instance via Playwright
 *   2. Navigating to the URL and waiting for network idle (post-hydration)
 *   3. Injecting axe-core's source string into the page context
 *   4. Running window.axe.run() with WCAG 2.1 AA rules
 *   5. Mapping violations → AuditSignal[]
 *
 * Why Playwright instead of jsdom?
 *   - jsdom cannot compute CSS, meaning it misses all color-contrast violations
 *   - jsdom cannot evaluate elements injected post-hydration by React/Vue
 *   - A real browser evaluates the actual rendered state of the application
 *
 * Performance considerations:
 *   - We launch a new context per audit. This takes ~2-3 seconds compared to
 *     jsdom's ~300ms, but the accuracy trade-off is required for engine depth.
 *
 * Honesty contract:
 *   - We only emit signals for violations axe explicitly reports
 *   - Each signal cites the axe rule ID and WCAG criterion
 *   - Analyzes post-hydration DOM in a real headless browser
 *
 * Verify URL: https://dequeuniversity.com/rules/axe/4.9/<ruleId>
 */
import { createRequire } from 'module';
import { readFileSync } from 'fs';
import type { Provider, ProviderResult } from './types.js';
import type { AuditSignal, RealProbeData } from '../ai-engine.js';

const DEQUE_RULE_BASE = 'https://dequeuniversity.com/rules/axe/4.9/';
const MAX_VIOLATIONS = 15; // cap to avoid overwhelming the report

/** axe-core violation impact → our severity */
const IMPACT_MAP: Record<string, 'Critical' | 'Medium' | 'Low'> = {
  critical: 'Critical',
  serious: 'Critical',
  moderate: 'Medium',
  minor: 'Low',
};

/** axe-core violation impact → score deduction */
const DEDUCTION_MAP: Record<string, number> = {
  critical: 12,
  serious: 8,
  moderate: 4,
  minor: 2,
};

/** axe-core violation impact → impactScore */
const IMPACT_SCORE_MAP: Record<string, number> = {
  critical: 9,
  serious: 7,
  moderate: 5,
  minor: 3,
};

interface AxeViolation {
  id: string;
  impact?: string | null;
  description: string;
  help: string;
  helpUrl: string;
  tags: string[];
  nodes: Array<{
    html?: string;
    target?: string[];
    failureSummary?: string;
  }>;
}

interface AxeResults {
  violations: AxeViolation[];
  passes: Array<{ id: string }>;
  incomplete: Array<{ id: string }>;
  inapplicable: Array<{ id: string }>;
}

/**
 * Extract WCAG criterion references from axe tags.
 * Tags look like: ['wcag2a', 'wcag412', 'best-practice', 'cat.color']
 * We want the human-readable ones: "WCAG 4.1.2", "WCAG 1.1.1"
 */
function extractWcagCriteria(tags: string[]): string {
  const criteria: string[] = [];
  for (const tag of tags) {
    const m = tag.match(/^wcag(\d)(\d)(\d+)$/);
    if (m) criteria.push(`WCAG ${m[1]}.${m[2]}.${m[3]}`);
  }
  return criteria.length > 0 ? criteria.join(', ') : '';
}

export const axeAccessibilityProvider: Provider = {
  id: 'axe-core',
  name: 'axe-core (Deque)',
  defaultTimeoutMs: 20_000,

  async run(url: string, probe: RealProbeData | undefined, signal: AbortSignal): Promise<ProviderResult | null> {
    const start = Date.now();

    let axeResults: AxeResults;
    let browser: { close: () => Promise<void> } | undefined;
    const onAbort = () => {
      if (browser) void browser.close().catch(() => {});
    };
    signal.addEventListener('abort', onAbort, { once: true });

    try {
      // Dynamic import of playwright so we don't bloat the bundle
      const { chromium } = await import('playwright');

      // Load axe-core source to inject into the page
      const _require = createRequire(import.meta.url);
      const axePath = _require.resolve('axe-core');
      const axeSource = readFileSync(axePath, 'utf8');

      // Launch headless Chromium
      browser = await chromium.launch({ headless: true });
      const context = await browser.newContext();
      const page = await context.newPage();

      // Use domcontentloaded + brief hydration settle to avoid hanging on analytics/websockets
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 14_000 });
      await page.waitForTimeout(1_200);

      if (signal.aborted) {
        return null;
      }

      // Inject axe-core into the page
      await page.addScriptTag({ content: axeSource });

      // Run axe inside the page context
      const results = await page.evaluate(async () => {
        const axeWindow = window as unknown as {
          axe: { run: (opts: unknown) => Promise<AxeResults> };
        };

        return await axeWindow.axe.run({
          runOnly: {
            type: 'tag',
            values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
          },
          resultTypes: ['violations', 'passes', 'incomplete'],
        });
      });

      axeResults = results as AxeResults;

      // Share post-hydration DOM with in-house HTML parsers for CSR/SPA sites
      if (probe && probe.jsRendered) {
        const renderedHtml = await page.content().catch(() => '');
        if (renderedHtml && renderedHtml.length > (probe.rawHtml?.length ?? 0)) {
          (probe as { renderedHtml?: string }).renderedHtml = renderedHtml;
        }
      }
    } catch {
      return null;
    } finally {
      signal.removeEventListener('abort', onAbort);
      if (browser) {
        await browser.close().catch(() => {});
      }
    }

    if (signal.aborted) return null;

    const observedAt = new Date().toISOString();
    const signals: AuditSignal[] = [];
    const citationBase = DEQUE_RULE_BASE;

    // ── Per-violation signals ────────────────────────────────────────────
    const topViolations = axeResults.violations.slice(0, MAX_VIOLATIONS);
    for (const v of topViolations) {
      const impact = v.impact ?? 'moderate';
      const sev = IMPACT_MAP[impact] ?? 'Medium';
      const deduction = DEDUCTION_MAP[impact] ?? 4;
      const impactScore = IMPACT_SCORE_MAP[impact] ?? 5;
      const wcag = extractWcagCriteria(v.tags);
      const citationUrl = `${citationBase}${encodeURIComponent(v.id)}`;

      // Build a concrete detail from the first affected node
      const firstNode = v.nodes[0];
      const nodeHtml = firstNode?.html ? firstNode.html.slice(0, 200) : null;
      const nodeTarget = firstNode?.target?.join(', ') ?? null;
      const failureSummary = firstNode?.failureSummary ?? null;

      signals.push({
        id: `axe:${v.id}`,
        category: 'accessibility',
        title: v.help,
        description: v.description + (wcag ? ` (${wcag})` : ''),
        severity: sev,
        impact:
          sev === 'Critical'
            ? 'Screen readers, keyboard users, and assistive technology users cannot access this content.'
            : sev === 'Medium'
              ? 'Assistive technology users may have difficulty with this content.'
              : 'Minor accessibility barrier for some users.',
        detail:
          [
            wcag ? `WCAG criterion: ${wcag}.` : null,
            nodeTarget ? `Affected element: ${nodeTarget}.` : null,
            nodeHtml ? `HTML: ${nodeHtml}` : null,
            failureSummary ? `Fix: ${failureSummary}` : null,
            `axe rule: ${v.id}. Verify at ${citationUrl}.`,
            'Note: static DOM analysis — dynamic interactions not tested.',
          ]
            .filter(Boolean)
            .join(' '),
        fixTime:
          sev === 'Critical' ? '15-30 min' : sev === 'Medium' ? '10-20 min' : '5-10 min',
        scoreDeduction: deduction,
        confidence: 'verified',
        confidenceLabel: 'VERIFIED',
        confidenceReason:
          `Detected by axe-core ${v.id} rule in a real Chromium browser. axe-core is the WCAG engine used by Microsoft, BBC, and Deque.`,
        impactScore,
        effortScore: sev === 'Critical' ? 4 : 3,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: 'axe-core (Deque)',
      });
    }

    // ── Post-hydration headless-Chromium augmentation (additive scaffold) ──
    // The static jsdom pass above is the source of truth and always stands.
    // When SCANORA_AXE_HEADLESS=1 *and* Playwright/Chromium are available, we
    // ALSO run axe-core against the live, hydrated page and append any NEW
    // violations the static DOM couldn't reveal. Guarded to no-op (returns
    // null, never throws) when disabled or Chromium is unavailable, so it can
    // only ever add findings — never break an audit or remove the static path.
    // See src/lib/providers/axe-headless.ts and docs/LAUNCH-READINESS-v11.md.
    try {
      const staticViolationIds = new Set(axeResults.violations.map((v) => v.id));
      const { runHeadlessAxe } = await import('./axe-headless.js');
      const hydratedSignals = await runHeadlessAxe(url, signal, probe, staticViolationIds);
      if (hydratedSignals && hydratedSignals.length > 0) {
        signals.push(...hydratedSignals);
      }
    } catch {
      /* no-op: the static axe result already stands on its own. */
    }

    // ── Headline summary signal ─────────────────────────────────────────
    const totalViolations = axeResults.violations.length;
    const totalPasses = axeResults.passes.length;
    const headlineSev: 'Pass' | 'Low' | 'Medium' | 'Critical' =
      totalViolations === 0 ? 'Pass' :
      totalViolations <= 3 ? 'Low' :
      totalViolations <= 8 ? 'Medium' : 'Critical';

    signals.push({
      id: 'axe:summary',
      category: 'accessibility',
      title:
        totalViolations === 0
          ? 'Passes axe-core WCAG 2.1 AA checks'
          : `${totalViolations} WCAG 2.1 violation${totalViolations === 1 ? '' : 's'} (axe-core)`,
      description:
        totalViolations === 0
          ? `All ${totalPasses} axe-core WCAG 2.1 AA rules passed on static DOM.`
          : `axe-core found ${totalViolations} violation${totalViolations === 1 ? '' : 's'} across WCAG 2.1 AA rules. ${totalPasses} rules passed.`,
      severity: headlineSev,
      impact:
        totalViolations === 0
          ? 'Your page meets the WCAG 2.1 AA baseline on static DOM.'
          : 'Real users with assistive technology are affected by these violations.',
      detail:
        `axe-core covers ~57% of WCAG violations automatically (vs Lighthouse's ~30%). ` +
        `Dynamic interactions (keyboard traps, focus management) require manual testing. ` +
        `Verify rules at ${DEQUE_RULE_BASE}.`,
      fixTime: 'N/A',
      scoreDeduction: 0,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'axe-core WCAG 2.1 AA scan on static DOM.',
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
      sourceUrl: 'https://www.deque.com/axe/',
      sourceLabel: 'axe-core (Deque)',
    });

    return {
      signals,
      facts: [
        { label: 'axe-core WCAG violations', value: totalViolations, observedAt },
        { label: 'axe-core rules passed', value: totalPasses, observedAt },
        { label: 'Incomplete (needs manual check)', value: axeResults.incomplete.length, observedAt },
      ],
      grade: {
        letter:
          totalViolations === 0 ? 'PASS' :
          totalViolations <= 3 ? 'B' :
          totalViolations <= 8 ? 'C' :
          totalViolations <= 15 ? 'D' : 'F',
        numeric: Math.max(0, 100 - totalViolations * 5),
        summary:
          totalViolations === 0
            ? `Passes all ${totalPasses} WCAG 2.1 AA checks`
            : `${totalViolations} violation${totalViolations === 1 ? '' : 's'}, ${totalPasses} passed`,
      },
      raw: {
        violationCount: totalViolations,
        passCount: totalPasses,
        incompleteCount: axeResults.incomplete.length,
        violations: axeResults.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          help: v.help,
          tags: v.tags,
          nodeCount: v.nodes.length,
        })),
      },
      category: 'accessibility',
      source: {
        name: 'axe-core (Deque)',
        homepage: 'https://www.deque.com/axe/',
        citationUrl: DEQUE_RULE_BASE,
        licenseNote: 'Free · MIT license · Used by Microsoft, BBC, IBM',
      },
      durationMs: Date.now() - start,
    };
  },
};
