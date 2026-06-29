/**
 * Provider augmentation (SCAFFOLD): real-browser, post-hydration axe-core.
 *
 * The primary axe path (axe-accessibility.ts) runs axe-core over the *static*
 * server-rendered DOM via jsdom. That is fast and deterministic but cannot see
 * violations that only exist after client JavaScript hydrates the page —
 * dynamically injected ARIA state, client-rendered widgets, focus management,
 * SPA route content, etc.
 *
 * This module ADDS a second, optional pass that loads the live URL in a real
 * headless Chromium (via Playwright), waits for hydration, injects axe-core,
 * and returns the *additional* violations the static pass could not catch. It
 * is purely additive — the static path always runs and its result always
 * stands. This pass is guarded three ways and NO-OPS (returns null) if any
 * guard fails:
 *
 *   1. Disabled unless SCANORA_AXE_HEADLESS=1 (default off — this is a
 *      scaffold, not yet wired into the live launch budget).
 *   2. No-ops if `playwright` is not installed (dynamic import is caught).
 *   3. No-ops if Chromium can't launch (sandboxed/locked-down hosts, missing
 *      system deps) or the navigation/scan errors or times out.
 *
 * Because it never throws and returns null on any failure, enabling it can
 * only ADD findings, never break an audit. Wiring it into the engine's score
 * is intentionally deferred until the launch-readiness items (real-browser
 * runtime in the audit worker) are in place — see docs/LAUNCH-READINESS-v11.md.
 */
import type { AuditSignal, RealProbeData } from '../ai-engine.js';

const DEQUE_RULE_BASE = 'https://dequeuniversity.com/rules/axe/4.9/';
const MAX_HEADLESS_VIOLATIONS = 10;
const DEFAULT_NAV_TIMEOUT_MS = 15_000;

const IMPACT_MAP: Record<string, 'Critical' | 'Medium' | 'Low'> = {
  critical: 'Critical',
  serious: 'Critical',
  moderate: 'Medium',
  minor: 'Low',
};
const DEDUCTION_MAP: Record<string, number> = { critical: 12, serious: 8, moderate: 4, minor: 2 };
const IMPACT_SCORE_MAP: Record<string, number> = { critical: 9, serious: 7, moderate: 5, minor: 3 };

interface HeadlessAxeViolation {
  id: string;
  impact?: string | null;
  description: string;
  help: string;
  tags: string[];
  nodes: Array<{ html?: string; target?: string[]; failureSummary?: string }>;
}

/** True only when the operator has explicitly opted in. Keeps the scaffold inert by default. */
export function isHeadlessAxeEnabled(): boolean {
  return process.env.SCANORA_AXE_HEADLESS === '1' || process.env.SCANORA_AXE_HEADLESS === 'true';
}

/**
 * Run a post-hydration axe-core pass in headless Chromium. Returns the
 * additional violations as AuditSignal[] (tagged "post-hydration"), or null if
 * the pass is disabled / unavailable / failed. NEVER throws.
 *
 * @param staticViolationIds rule IDs already reported by the static jsdom pass,
 *   so we only surface NEW violations and don't double-count.
 */
export async function runHeadlessAxe(
  url: string,
  signal: AbortSignal,
  _probe?: RealProbeData,
  staticViolationIds: ReadonlySet<string> = new Set(),
): Promise<AuditSignal[] | null> {
  if (!isHeadlessAxeEnabled()) return null;
  if (signal.aborted) return null;

  let browser: { close: () => Promise<void> } | null = null;
  try {
    // Dynamic import so the dependency is optional and never bundled client-side.
    // If playwright isn't installed, this throws and we no-op.
    const pw = (await import('playwright').catch(() => null)) as
      | { chromium: { launch: (opts?: unknown) => Promise<any> } }
      | null;
    if (!pw?.chromium) return null;

    const require_ = (await import('module')).createRequire(import.meta.url);
    const { readFileSync } = await import('fs');
    const axeSource = readFileSync(require_.resolve('axe-core'), 'utf8');

    browser = await pw.chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    });
    if (!browser) return null;

    const context = await (browser as any).newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(DEFAULT_NAV_TIMEOUT_MS);

    await page.goto(url, { waitUntil: 'networkidle', timeout: DEFAULT_NAV_TIMEOUT_MS });
    if (signal.aborted) return null;

    // Inject axe-core into the hydrated page and run the same WCAG 2.1 AA set.
    await page.addScriptTag({ content: axeSource });
    const results = (await page.evaluate(async () => {
      // @ts-expect-error axe is injected at runtime in the page context
      return await window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
        resultTypes: ['violations'],
      });
    })) as { violations: HeadlessAxeViolation[] };

    const observedAt = new Date().toISOString();
    const signals: AuditSignal[] = [];

    const newViolations = results.violations
      .filter((v) => !staticViolationIds.has(v.id))
      .slice(0, MAX_HEADLESS_VIOLATIONS);

    for (const v of newViolations) {
      const impact = v.impact ?? 'moderate';
      const sev = IMPACT_MAP[impact] ?? 'Medium';
      const citationUrl = `${DEQUE_RULE_BASE}${encodeURIComponent(v.id)}`;
      const firstNode = v.nodes[0];
      signals.push({
        id: `axe-hydrated:${v.id}`,
        category: 'accessibility',
        title: v.help,
        description: `${v.description} (only detectable after JavaScript hydration)`,
        severity: sev,
        impact: 'Affects assistive-technology users interacting with the live, hydrated page.',
        detail:
          [
            firstNode?.target?.length ? `Affected element: ${firstNode.target.join(', ')}.` : null,
            firstNode?.html ? `HTML: ${firstNode.html.slice(0, 200)}` : null,
            firstNode?.failureSummary ? `Fix: ${firstNode.failureSummary}` : null,
            `axe rule: ${v.id} (post-hydration, real Chromium). Verify at ${citationUrl}.`,
          ]
            .filter(Boolean)
            .join(' '),
        fixTime: sev === 'Critical' ? '15-30 min' : '10-20 min',
        scoreDeduction: DEDUCTION_MAP[impact] ?? 4,
        confidence: 'verified',
        confidenceLabel: 'VERIFIED',
        confidenceReason:
          `Detected by axe-core ${v.id} on the hydrated DOM in headless Chromium — a violation the static (server-rendered) pass cannot see.`,
        impactScore: IMPACT_SCORE_MAP[impact] ?? 5,
        effortScore: sev === 'Critical' ? 4 : 3,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: 'axe-core (post-hydration, Chromium)',
      });
    }

    void observedAt;
    return signals;
  } catch {
    // Any failure → no-op. The static axe result stands on its own.
    return null;
  } finally {
    try {
      await browser?.close();
    } catch {
      /* ignore */
    }
  }
}
