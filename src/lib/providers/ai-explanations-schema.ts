/**
 * Constrained output schema for AI per-signal explanations.
 * ─────────────────────────────────────────────────────────
 * Replaces the old freeform-prose pattern with a strict JSON shape.
 *
 * Why constrain the output:
 *   The model is good at *describing* what the audit data shows. It is
 *   sometimes overconfident at *prescribing* a fix — occasionally
 *   suggesting a fix that doesn't match the actual problem. We solved
 *   that by splitting the responsibilities:
 *
 *     • This module: AI returns three short prose fields, each with a
 *       single, focused job. No code, no commands, no prescriptions.
 *     • fix-library.ts: human-curated, stack-aware code fixes keyed
 *       to the same signal IDs.
 *
 *   At render time, the UI shows AI prose ("what changed / why it matters")
 *   side-by-side with the library fix ("here's the exact code to paste").
 *   The user sees both, with clear sourcing for each.
 *
 * Fields:
 *   - whatChanged: 1 sentence stating the specific finding using a number
 *     or element name from the input. Example: "Lighthouse measured an
 *     LCP of 4.2s on mobile, well above Google's 2.5s 'Good' threshold."
 *
 *   - whyItMatters: 1–2 sentences on the impact (rankings, conversions,
 *     accessibility, security). No vague claims; cite the user's stack
 *     or category when possible.
 *
 *   - citation: A short string identifying which input field the model
 *     based its claim on (e.g. "lighthouse.lcpMs", "site.responseTimeMs",
 *     "site.imagesWithoutAlt"). The validator confirms this key exists
 *     in the input JSON; if it doesn't, we discard the explanation.
 *
 * Discard rules (any one fails → discard, keep original signal):
 *   1. JSON parse failure
 *   2. Missing or empty whatChanged / whyItMatters / citation
 *   3. Citation key doesn't appear in the input context JSON
 *   4. whatChanged contains no number AND no detected-tech name AND no
 *      category keyword (the existing grounding heuristic, applied to
 *      whatChanged only — whyItMatters is allowed to be more abstract)
 *   5. Either field exceeds 500 chars (model is rambling)
 *
 * The discard contract preserves the v7.0 honesty promise: when the model
 * can't ground its answer in real data, we silently fall back rather than
 * shipping a polished-sounding hallucination.
 */

import type { DetectedTech } from './tech-detector.js';

export interface ConstrainedExplanation {
  whatChanged: string;
  whyItMatters: string;
  citation: string;
  /**
   * Optional: a short, paste-ready code snippet for signals that don't
   * have a verified fix library entry. Max 400 chars. The model is
   * instructed to emit this ONLY when it can produce a concrete,
   * standards-based snippet — not a vague "add this" instruction.
   * Rendered in the UI as "AI-suggested snippet (unverified)".
   */
  codeSnippet?: string;
  /** Language hint for syntax highlighting (e.g. "html", "nginx", "json") */
  codeLanguage?: string;
}

/** Result of parsing + validating one model response. */
export type ParseResult =
  | { ok: true; value: ConstrainedExplanation }
  | { ok: false; reason: string };

const MAX_FIELD_CHARS = 500;

/**
 * Parse a raw model response into a ConstrainedExplanation, applying every
 * discard rule. The model is instructed to return ONLY JSON, but real
 * deployments see occasional markdown fences, leading prose, or trailing
 * commentary — we strip those before parsing.
 */
export function parseConstrainedExplanation(
  raw: string,
  contextJson: string,
  detectedTech: DetectedTech[],
  signalCategory: string,
): ParseResult {
  if (!raw || typeof raw !== 'string') {
    return { ok: false, reason: 'empty response' };
  }

  // Strip markdown code fences if the model wrapped its JSON.
  // Order matters: match ```json first, then ``` (so the longer prefix wins).
  let cleaned = raw.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.slice('```json'.length);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.slice('```'.length);
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3);
  }
  cleaned = cleaned.trim();

  // Models occasionally prefix prose like "Here is the JSON:" — find the
  // first '{' and the last '}' and use that span.
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return { ok: false, reason: 'no JSON object found' };
  }
  cleaned = cleaned.slice(firstBrace, lastBrace + 1);

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return { ok: false, reason: 'JSON parse error' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, reason: 'not an object' };
  }
  const obj = parsed as Record<string, unknown>;

  const whatChanged = typeof obj['whatChanged'] === 'string' ? obj['whatChanged'].trim() : '';
  const whyItMatters = typeof obj['whyItMatters'] === 'string' ? obj['whyItMatters'].trim() : '';
  const citation = typeof obj['citation'] === 'string' ? obj['citation'].trim() : '';

  if (!whatChanged) return { ok: false, reason: 'missing whatChanged' };
  if (!whyItMatters) return { ok: false, reason: 'missing whyItMatters' };
  if (!citation) return { ok: false, reason: 'missing citation' };

  if (whatChanged.length > MAX_FIELD_CHARS) {
    return { ok: false, reason: `whatChanged exceeds ${MAX_FIELD_CHARS} chars` };
  }
  if (whyItMatters.length > MAX_FIELD_CHARS) {
    return { ok: false, reason: `whyItMatters exceeds ${MAX_FIELD_CHARS} chars` };
  }
  if (citation.length > MAX_FIELD_CHARS) {
    return { ok: false, reason: `citation exceeds ${MAX_FIELD_CHARS} chars` };
  }

  // Citation must reference a key the model could see. Models tend to
  // emit dotted paths like "lighthouse.lcpMs" or "site.responseTimeMs";
  // we accept either a substring match against the raw context JSON or a
  // dotted-path key whose final segment appears in the JSON. (We don't
  // try to walk the JSON structurally — substring match is good enough
  // and tolerates whatever path style the model prefers.)
  const lastSegment = citation.split('.').pop() ?? citation;
  const citationFound =
    contextJson.includes(citation) ||
    contextJson.includes(`"${lastSegment}"`) ||
    contextJson.includes(lastSegment);
  if (!citationFound) {
    return { ok: false, reason: `citation "${citation}" not found in input` };
  }

  // whatChanged grounding: must contain a number, a detected-tech name,
  // or the category keyword. (whyItMatters is allowed to be more abstract.)
  const hasNumber = /\b\d{1,}(?:\.\d+)?\b/.test(whatChanged);
  const hasTech = detectedTech.some((t) => whatChanged.includes(t.name));
  const hasCategory = whatChanged.toLowerCase().includes(signalCategory.toLowerCase());
  if (!hasNumber && !hasTech && !hasCategory) {
    return { ok: false, reason: 'whatChanged not grounded' };
  }

  return { ok: true, value: { whatChanged, whyItMatters, citation } };
}

/** The system prompt instructing the model to return only the JSON shape. */
export const CONSTRAINED_SYSTEM_PROMPT = `You are a technical web performance and SEO expert.
You will receive a JSON object with audit data and one specific finding.
Return ONLY a JSON object — no prose, no markdown, no code fences — with this exact shape:

{
  "whatChanged": "<1 sentence stating the specific finding using a real number or element name from the input>",
  "whyItMatters": "<1-2 sentences on the user-impact (rankings, conversions, accessibility, security)>",
  "citation": "<the JSON path of the input field your whatChanged is based on, e.g. lighthouse.lcpMs or site.imagesWithoutAlt>"
}

RULES (strictly enforced; output is rejected if violated):
1. ONLY reference numbers that appear in the input JSON. NEVER invent metrics.
2. whatChanged MUST contain a number, an element name, or a tech name from the input.
3. whyItMatters MUST be 1-2 sentences on real-world impact, not advice.
4. citation MUST be a key path that appears in the input JSON.
5. Do NOT include code, commands, or fix instructions in any field — those are owned by a separate verified-fix library.
6. Each field MUST be under 500 characters.
7. Write in plain, direct engineering prose. Never use AI filler ("It is important to note", "In today's digital landscape", "Not just X, but Y", "crucial", "elevate", "seamless").
8. Return ONLY the JSON object. No preamble, no commentary, no markdown.`;

/**
 * Extended system prompt for signals WITHOUT a verified fix library entry.
 * Allows an optional codeSnippet field — a short, paste-ready code example.
 * The model is instructed to only emit it when it can produce something concrete.
 */
export const CONSTRAINED_SYSTEM_PROMPT_WITH_SNIPPET = `You are a technical web performance and SEO expert.
You will receive a JSON object with audit data and one specific finding.
Return ONLY a JSON object — no prose, no markdown, no code fences — with this exact shape:

{
  "whatChanged": "<1 sentence stating the specific finding using a real number or element name from the input>",
  "whyItMatters": "<1-2 sentences on the user-impact (rankings, conversions, accessibility, security)>",
  "citation": "<the JSON path of the input field your whatChanged is based on, e.g. lighthouse.lcpMs or site.imagesWithoutAlt>",
  "codeSnippet": "<optional: a short, paste-ready code fix — ONLY include if you can write a concrete, correct snippet under 400 chars. Omit this field entirely if unsure.>",
  "codeLanguage": "<optional: language hint for the snippet, e.g. html, nginx, json, apache — only include if codeSnippet is present>"
}

RULES (strictly enforced; output is rejected if violated):
1. ONLY reference numbers that appear in the input JSON. NEVER invent metrics.
2. whatChanged MUST contain a number, an element name, or a tech name from the input.
3. whyItMatters MUST be 1-2 sentences on real-world impact, not advice.
4. citation MUST be a key path that appears in the input JSON.
5. codeSnippet: ONLY include if you can write a concrete, correct, paste-ready snippet. If in doubt, omit it entirely. Never write vague pseudo-code.
6. Each text field MUST be under 500 characters. codeSnippet must be under 400 characters.
7. Write in plain, direct engineering prose. Never use AI filler ("It is important to note", "In today's digital landscape", "Not just X, but Y", "crucial", "elevate", "seamless").
8. Return ONLY the JSON object. No preamble, no commentary, no markdown.`;
