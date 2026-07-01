const DEQUE_RULE_BASE = "https://dequeuniversity.com/rules/axe/4.9/";
const MAX_HEADLESS_VIOLATIONS = 10;
const DEFAULT_NAV_TIMEOUT_MS = 15e3;
const IMPACT_MAP = {
  critical: "Critical",
  serious: "Critical",
  moderate: "Medium",
  minor: "Low"
};
const DEDUCTION_MAP = { critical: 12, serious: 8, moderate: 4, minor: 2 };
const IMPACT_SCORE_MAP = { critical: 9, serious: 7, moderate: 5, minor: 3 };
function isHeadlessAxeEnabled() {
  return process.env.SCANORA_AXE_HEADLESS === "1" || process.env.SCANORA_AXE_HEADLESS === "true";
}
async function runHeadlessAxe(url, signal, _probe, staticViolationIds = /* @__PURE__ */ new Set()) {
  var _a;
  if (!isHeadlessAxeEnabled()) return null;
  if (signal.aborted) return null;
  let browser = null;
  try {
    const pw = await import("playwright").catch(() => null);
    if (!(pw == null ? void 0 : pw.chromium)) return null;
    const require_ = (await import("module")).createRequire(import.meta.url);
    const { readFileSync } = await import("fs");
    const axeSource = readFileSync(require_.resolve("axe-core"), "utf8");
    browser = await pw.chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-dev-shm-usage"]
    });
    if (!browser) return null;
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(DEFAULT_NAV_TIMEOUT_MS);
    await page.goto(url, { waitUntil: "networkidle", timeout: DEFAULT_NAV_TIMEOUT_MS });
    if (signal.aborted) return null;
    await page.addScriptTag({ content: axeSource });
    const results = await page.evaluate(async () => {
      return await window.axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
        resultTypes: ["violations"]
      });
    });
    const observedAt = (/* @__PURE__ */ new Date()).toISOString();
    const signals = [];
    const newViolations = results.violations.filter((v) => !staticViolationIds.has(v.id)).slice(0, MAX_HEADLESS_VIOLATIONS);
    for (const v of newViolations) {
      const impact = v.impact ?? "moderate";
      const sev = IMPACT_MAP[impact] ?? "Medium";
      const citationUrl = `${DEQUE_RULE_BASE}${encodeURIComponent(v.id)}`;
      const firstNode = v.nodes[0];
      signals.push({
        id: `axe-hydrated:${v.id}`,
        category: "accessibility",
        title: v.help,
        description: `${v.description} (only detectable after JavaScript hydration)`,
        severity: sev,
        impact: "Affects assistive-technology users interacting with the live, hydrated page.",
        detail: [
          ((_a = firstNode == null ? void 0 : firstNode.target) == null ? void 0 : _a.length) ? `Affected element: ${firstNode.target.join(", ")}.` : null,
          (firstNode == null ? void 0 : firstNode.html) ? `HTML: ${firstNode.html.slice(0, 200)}` : null,
          (firstNode == null ? void 0 : firstNode.failureSummary) ? `Fix: ${firstNode.failureSummary}` : null,
          `axe rule: ${v.id} (post-hydration, real Chromium). Verify at ${citationUrl}.`
        ].filter(Boolean).join(" "),
        fixTime: sev === "Critical" ? "15-30 min" : "10-20 min",
        scoreDeduction: DEDUCTION_MAP[impact] ?? 4,
        confidence: "verified",
        confidenceLabel: "VERIFIED",
        confidenceReason: `Detected by axe-core ${v.id} on the hydrated DOM in headless Chromium — a violation the static (server-rendered) pass cannot see.`,
        impactScore: IMPACT_SCORE_MAP[impact] ?? 5,
        effortScore: sev === "Critical" ? 4 : 3,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: "axe-core (post-hydration, Chromium)"
      });
    }
    return signals;
  } catch {
    return null;
  } finally {
    try {
      await (browser == null ? void 0 : browser.close());
    } catch {
    }
  }
}
export {
  isHeadlessAxeEnabled,
  runHeadlessAxe
};
