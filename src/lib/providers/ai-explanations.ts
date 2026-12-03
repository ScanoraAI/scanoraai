/**
 * Provider: AI Per-Issue Explanations (constrained schema, grounded)
 * ──────────────────────────────────────────────────────────────────
 * For each Critical/Medium signal in the audit, generates a structured
 * explanation that the UI can render alongside a verified library fix.
 *
 * v8.0 (May 2026) — schema-constrained output + verified fix library
 * ────────────────────────────────────────────────────────────────────
 *   Old behaviour (v7.x): the model produced a freeform paragraph that
 *   blended "what's wrong / why it matters / here's the fix" together.
 *   That was good prose 90% of the time and slightly wrong prescriptive
 *   advice the other 10% (the famous "preload the font" hallucination
 *   when the actual issue was font-display: swap).
 *
 *   New behaviour (v8.0): split responsibilities.
 *
 *     • The MODEL writes JSON with three fields: whatChanged,
 *       whyItMatters, citation. No code, no commands. (Schema enforced
 *       by ai-explanations-schema.ts; ungrounded outputs are discarded.)
 *
 *     • The FIX LIBRARY (fix-library.ts) provides the canonical code
 *       fix for each signal id, parameterised by detected stack. It's
 *       human-curated, reviewed, and the same code we'd put in our own
 *       playbook. Long-tail signals without a library entry render as
 *       "AI prose only" — we don't pretend to have a one-click answer.
 *
 *   The audit-results UI shows both:
 *     ┌─────────────────────────────────────────────────────────────┐
 *     │ AI Explanation         <citation chip>                       │
 *     │ <whatChanged>                                                │
 *     │ <whyItMatters>                                               │
 *     ├─────────────────────────────────────────────────────────────┤
 *     │ Verified fix          <stackUsed chip>                       │
 *     │ <fix.headline>                                               │
 *     │ 1. <step>  2. <step>  3. <step>                              │
 *     │ <code block>                                                 │
 *     └─────────────────────────────────────────────────────────────┘
 *
 * Model: gemini-2.5-flash (fast, cost-efficient, strong structured JSON)
 * Fallback: gpt-4o-mini if Gemini key is missing or fails
 * Cost: ~0.2-0.5¢ per audit (up to 8 signals × ~250 tokens each)
 *
 * Bounds (cost + latency guards):
 *   - MAX_SIGNALS_TO_EXPLAIN = 8 (only top Critical/Medium by scoreDeduction)
 *   - EXPLANATION_TIMEOUT_MS = 25_000 per call (AbortController-enforced)
 *   - maxTokens = 350 per call (≈ JSON cap with headroom)
 *   - CONCURRENCY = 4 (parallel within a batch, avoids rate limits)
 *
 * Honesty contract:
 *   - The schema FORBIDS invented numbers and prescriptive code.
 *   - Output is labeled `aiGenerated: true` in the signal metadata.
 *   - Citation must reference a real input key, or we discard.
 *   - whatChanged must contain a number, tech name, or category — or
 *     we discard. (Discarding is silent: the original signal stays.)
 *   - This module is enhancement-only, never blocking. If the AI call
 *     fails for any reason, the signal renders without aiExplanation.
 */
import type { AuditSignal, RealProbeData } from '../ai-engine.js';
import type { DetectedTech } from './tech-detector.js';
import type { ConstrainedExplanation } from './ai-explanations-schema.js';
import {
  parseConstrainedExplanation,
  CONSTRAINED_SYSTEM_PROMPT,
  CONSTRAINED_SYSTEM_PROMPT_WITH_SNIPPET,
} from './ai-explanations-schema.js';
import { getFixTemplate, pickFixVariant, fillPlaceholders } from './fix-library.js';

const MAX_SIGNALS_TO_EXPLAIN = 8;
const EXPLANATION_TIMEOUT_MS = 12_000;

/**
 * The shape attached to each enriched signal.
 * - `aiExplanation`: legacy single-string field (kept so existing UI keeps
 *   rendering during the transition; will be removed once UI migrates).
 *   Built from `whatChanged + ' ' + whyItMatters` for backwards compat.
 * - `aiExplanationStructured`: the new constrained-schema fields.
 * - `verifiedFix`: the matched fix-library variant, if any.
 */
export interface VerifiedFix {
  headline: string;
  steps: string[];
  code: string;
  location: string;
  stackUsed: string;
  badgeLabel: string;
}

export interface EnrichedSignal extends AuditSignal {
  aiExplanation?: string;
  aiExplanationModel?: string;
  aiExplanationStructured?: ConstrainedExplanation;
  verifiedFix?: VerifiedFix;
}

/** Build a concise context object for the AI prompt. */
function buildSignalContext(
  signal: AuditSignal,
  probe: RealProbeData | undefined,
  lhData: Record<string, unknown> | null,
  detectedTech: DetectedTech[],
): string {
  const ctx: Record<string, unknown> = {
    signal: {
      id: signal.id,
      title: signal.title,
      description: signal.description,
      severity: signal.severity,
      category: signal.category,
      scoreDeduction: signal.scoreDeduction,
      detail: signal.detail,
    },
    site: {
      url: probe?.finalUrl ?? 'unknown',
      responseTimeMs: probe?.responseTimeMs,
      hasHttps: probe?.hasHttps,
      htmlBytes: probe?.htmlBytes,
      htmlLang: probe?.htmlLang,
      imagesWithoutAlt: probe?.imagesWithoutAlt,
      isCompressed: probe?.isCompressed,
      blockingScriptsInHead: probe?.blockingScriptsInHead,
      renderBlockingStylesheets: probe?.renderBlockingStylesheets,
    },
    detectedStack: detectedTech.map((t) => `${t.name} (${t.category})`),
  };

  if (lhData) {
    ctx.lighthouse = lhData;
  }

  return JSON.stringify(ctx, null, 2);
}

/**
 * Build the verified-fix block for a signal, if the library covers it.
 * Returns null when no template exists — the UI then shows AI prose only.
 */
export function buildVerifiedFix(
  signal: AuditSignal,
  probe: RealProbeData | undefined,
  detectedTech: DetectedTech[],
): VerifiedFix | null {
  const template = getFixTemplate(signal.id);
  if (!template) return null;

  const { variant, stackUsed } = pickFixVariant(template, detectedTech);

  // Build the placeholder values from probe data.
  let domain = '';
  try {
    if (probe?.finalUrl) {
      domain = new URL(probe.finalUrl).hostname;
    }
  } catch {
    domain = '';
  }
  const placeholderValues: Record<string, string | undefined> = {
    domain: domain || 'your-site.com',
    pageTitle: signal.title.slice(0, 60),
  };

  return {
    headline: fillPlaceholders(variant.headline, placeholderValues),
    steps: variant.steps.map((s) => fillPlaceholders(s, placeholderValues)),
    code: fillPlaceholders(variant.code, placeholderValues),
    location: fillPlaceholders(variant.location, placeholderValues),
    stackUsed,
    badgeLabel: template.badgeLabel,
  };
}

/**
 * Pure signal-selection helper — picks which signals get an AI explanation.
 * Filters to Critical/Medium, sorts by scoreDeduction desc, caps at MAX.
 * Exported for unit testing.
 */
export function selectSignalsToExplain(signals: AuditSignal[]): AuditSignal[] {
  return signals
    .filter((s) => s.severity === 'Critical' || s.severity === 'High' || s.severity === 'Medium')
    .sort((a, b) => b.scoreDeduction - a.scoreDeduction)
    .slice(0, MAX_SIGNALS_TO_EXPLAIN);
}

/**
 * Legacy grounding check — kept exported because older tests import it.
 * The constrained-schema parser does the real grounding work now; this
 * function is preserved for backwards compatibility with prose-mode
 * outputs (still used as a last-chance check on the joined string).
 */
export function isExplanationGrounded(
  explanation: string,
  context: string,
  detectedTech: DetectedTech[],
  signalCategory: string,
): boolean {
  if (!explanation || explanation.length < 20) return false;
  if (explanation === 'SKIP') return false;
  const techMentioned = detectedTech.some((t) => explanation.includes(t.name));
  const categoryMentioned = explanation.toLowerCase().includes(signalCategory.toLowerCase());
  const explanationNumbers = explanation.match(/\b\d{2,}(?:\.\d+)?\b/g) ?? [];
  const numberGrounded =
    explanationNumbers.length > 0 && explanationNumbers.some((n) => context.includes(n));
  return techMentioned || numberGrounded || categoryMentioned;
}

/** Result returned per signal — combines AI prose + verified fix. */
export interface ExplanationResult {
  signalId: string;
  prose: string; // joined whatChanged + ' ' + whyItMatters (legacy field)
  structured: ConstrainedExplanation;
  modelUsed: string;
}

/**
 * Generate AI explanations for the top Critical/Medium signals.
 * Returns a Map keyed by signal.id.
 * Never throws — returns empty map on any failure.
 */
export async function generateAiExplanations(
  signals: AuditSignal[],
  probe: RealProbeData | undefined,
  detectedTech: DetectedTech[],
): Promise<Map<string, ExplanationResult>> {
  const results = new Map<string, ExplanationResult>();

  const toExplain = selectSignalsToExplain(signals);
  if (toExplain.length === 0) return results;

  const lhData = probe?.lighthouse
    ? {
        performanceScore: probe.lighthouse.performanceScore,
        lcpMs: probe.lighthouse.lcpMs,
        fcpMs: probe.lighthouse.fcpMs,
        tbtMs: probe.lighthouse.tbtMs,
        clsScore: probe.lighthouse.clsScore,
        lcpElement: (probe as RealProbeData & { lighthouse?: { lcpElement?: unknown } }).lighthouse?.lcpElement,
        opportunities: (probe as RealProbeData & { lighthouse?: { opportunities?: unknown } }).lighthouse?.opportunities,
      }
    : null;

  // Pick provider — Gemini first, GPT-4o Mini fallback.
  let modelUsed = 'gemini-2.5-flash';
  let generateFn: ((prompt: string, systemPrompt: string) => Promise<string | null>) | null = null;

  try {
    const { getSecret } = await import('@/lib/secrets');
    const geminiKey = getSecret('GOOGLE_GENERATIVE_AI_API_KEY');
    const openaiKey = getSecret('OPENAI_API_KEY');

    let geminiFn: ((prompt: string, systemPrompt: string) => Promise<string | null>) | null = null;
    let openaiFn: ((prompt: string, systemPrompt: string) => Promise<string | null>) | null = null;

    if (geminiKey) {
      const { createGoogleGenerativeAI } = await import('@ai-sdk/google');
      const { generateText } = await import('ai');
      const google = createGoogleGenerativeAI({ apiKey: geminiKey as string });
      const model = google('gemini-2.5-flash');
      geminiFn = async (prompt: string, systemPrompt: string) => {
        try {
          const ac = new AbortController();
          const timer = setTimeout(() => ac.abort(), EXPLANATION_TIMEOUT_MS);
          try {
            const { text } = await generateText({
              model,
              system: systemPrompt,
              prompt,
              maxOutputTokens: 450,
              temperature: 0.2,
              abortSignal: ac.signal,
            });
            return text?.trim() ?? null;
          } finally {
            clearTimeout(timer);
          }
        } catch {
          return null;
        }
      };
    }

    if (openaiKey) {
      const { createOpenAI } = await import('@ai-sdk/openai');
      const { generateText } = await import('ai');
      const openai = createOpenAI({ apiKey: openaiKey as string });
      const model = openai('gpt-4o-mini');
      openaiFn = async (prompt: string, systemPrompt: string) => {
        try {
          const ac = new AbortController();
          const timer = setTimeout(() => ac.abort(), EXPLANATION_TIMEOUT_MS);
          try {
            const { text } = await generateText({
              model,
              system: systemPrompt,
              prompt,
              maxOutputTokens: 450,
              temperature: 0.2,
              abortSignal: ac.signal,
            });
            return text?.trim() ?? null;
          } finally {
            clearTimeout(timer);
          }
        } catch {
          return null;
        }
      };
    }

    if (geminiFn && openaiFn) {
      generateFn = async (prompt: string, systemPrompt: string) => {
        const primary = await geminiFn!(prompt, systemPrompt);
        if (primary) return primary;
        modelUsed = 'gpt-4o-mini';
        return openaiFn!(prompt, systemPrompt);
      };
    } else if (geminiFn) {
      generateFn = geminiFn;
    } else if (openaiFn) {
      modelUsed = 'gpt-4o-mini';
      generateFn = openaiFn;
    }
  } catch {
    return results;
  }

  if (!generateFn) return results;

  // Process signals in parallel (up to 6 at a time).
  const CONCURRENCY = 6;
  for (let i = 0; i < toExplain.length; i += CONCURRENCY) {
    const batch = toExplain.slice(i, i + CONCURRENCY);
    await Promise.all(
      batch.map(async (signal) => {
        try {
          const context = buildSignalContext(signal, probe, lhData, detectedTech);
          // Use the snippet-enabled prompt for signals without a verified fix library entry
          const hasLibraryFix = !!getFixTemplate(signal.id);
          const systemPrompt = hasLibraryFix
            ? CONSTRAINED_SYSTEM_PROMPT
            : CONSTRAINED_SYSTEM_PROMPT_WITH_SNIPPET;
          const prompt = `Audit data + one finding (return ONLY the JSON shape from the system message):\n\n${context}`;
          const raw = await generateFn!(prompt, systemPrompt);
          if (!raw) return;

          const parsed = parseConstrainedExplanation(
            raw,
            context,
            detectedTech,
            signal.category,
          );
          if (!parsed.ok) {
            // Silent discard — original signal stays unchanged.
            return;
          }
          const prose = `${parsed.value.whatChanged} ${parsed.value.whyItMatters}`.trim();
          results.set(signal.id, {
            signalId: signal.id,
            prose,
            structured: parsed.value,
            modelUsed,
          });
        } catch {
          // Non-fatal — original signal kept unchanged.
        }
      }),
    );
  }

  return results;
}
