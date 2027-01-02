// POST /api/chat/audit — v4 (gemini-2.5-flash-lite → gemini-2.5-flash → OpenAI fallback, quota-aware)

import type { Request, Response } from 'express';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { streamText } from 'ai';
import { getSecret } from '@/lib/secrets';
import { getJob } from '../../audit/POST.js';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AuditContext {
  url: string;
  overallScore: number;
  scores: {
    seo: number;
    performance: number;
    /** null when Lighthouse did not score accessibility; never coerced to 0. */
    accessibility: number | null;
    ux: number;
    design: number;
  };
  issues: Array<{
    title: string;
    severity: string;
    category: string;
    description: string;
  }>;
  recommendations: Array<{
    priority: number;
    title: string;
    description: string;
    estimatedImpact: string;
    effort: string;
  }>;
  metrics: {
    lcpSeconds: string;
    fcpSeconds: string;
    /** null when Lighthouse never reported TBT; never coerced to 0. */
    tbtMs: number | null;
    clsScore: string;
    loadTime: string;
  };
  auditSummary: string;
}

// ─── Hard limits to prevent token-cost abuse ─────────────────────────────────
const MAX_ISSUES        = 15;   // max issues included in system prompt
const MAX_RECS          = 10;   // max recommendations included
const MAX_MESSAGES      = 20;   // max conversation turns kept
const MAX_MSG_CHARS     = 2000; // max chars per individual message
const MAX_SUMMARY_CHARS = 800;  // max chars for auditSummary
const MAX_SYSTEM_CHARS  = 6000; // hard cap on total system prompt length

/** A missing or non-numeric value is unknown, not zero. */
function nullableNumber(value: unknown): number | null {
  if (value == null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Sanitise and truncate the incoming audit context to safe bounds */
function sanitiseContext(raw: AuditContext): AuditContext {
  return {
    url: String(raw.url ?? '').slice(0, 200),
    overallScore: Number(raw.overallScore) || 0,
    scores: {
      seo:           Number(raw.scores?.seo)           || 0,
      performance:   Number(raw.scores?.performance)   || 0,
      accessibility: nullableNumber(raw.scores?.accessibility),
      ux:            Number(raw.scores?.ux)            || 0,
      design:        Number(raw.scores?.design)        || 0,
    },
    issues: (Array.isArray(raw.issues) ? raw.issues : [])
      .slice(0, MAX_ISSUES)
      .map(i => ({
        title:       String(i.title       ?? '').slice(0, 120),
        severity:    String(i.severity    ?? '').slice(0, 20),
        category:    String(i.category    ?? '').slice(0, 40),
        description: String(i.description ?? '').slice(0, 200),
      })),
    recommendations: (Array.isArray(raw.recommendations) ? raw.recommendations : [])
      .slice(0, MAX_RECS)
      .map(r => ({
        priority:        Number(r.priority)                          || 0,
        title:           String(r.title           ?? '').slice(0, 120),
        description:     String(r.description     ?? '').slice(0, 200),
        estimatedImpact: String(r.estimatedImpact ?? '').slice(0, 80),
        effort:          String(r.effort          ?? '').slice(0, 20),
      })),
    metrics: {
      lcpSeconds: String(raw.metrics?.lcpSeconds ?? '').slice(0, 20),
      fcpSeconds: String(raw.metrics?.fcpSeconds ?? '').slice(0, 20),
      tbtMs:      nullableNumber(raw.metrics?.tbtMs),
      clsScore:   String(raw.metrics?.clsScore    ?? '').slice(0, 20),
      loadTime:   String(raw.metrics?.loadTime    ?? '').slice(0, 20),
    },
    auditSummary: String(raw.auditSummary ?? '').slice(0, MAX_SUMMARY_CHARS),
  };
}

function buildSystemPrompt(ctx: AuditContext): string {
  const topIssues = ctx.issues
    .slice(0, 12)
    .map((i, idx) => `  ${idx + 1}. [${i.severity.toUpperCase()}] ${i.title} (${i.category}) — ${i.description}`)
    .join('\n');

  const topRecs = ctx.recommendations
    .slice(0, 8)
    .map((r) => `  #${r.priority}. ${r.title} | Effort: ${r.effort} | Impact: ${r.estimatedImpact}\n     ${r.description}`)
    .join('\n');

  return `You are ScanoraAI — a world-class SEO, performance, and web quality expert assistant embedded inside the Scanora audit platform.

You have just completed a real Google Lighthouse + PageSpeed Insights audit for the following site. Use this data to give precise, actionable answers.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
AUDIT REPORT — ${ctx.url}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

OVERALL SCORE: ${ctx.overallScore}/100

CATEGORY SCORES:
  • SEO:            ${ctx.scores.seo}/100
  • Performance:    ${ctx.scores.performance}/100
  • Accessibility:  ${ctx.scores.accessibility != null ? `${ctx.scores.accessibility}/100` : 'not measured'}
  • UX:             ${ctx.scores.ux}/100
  • Design:         ${ctx.scores.design}/100

CORE WEB VITALS (real Lighthouse data):
  • LCP (Largest Contentful Paint): ${ctx.metrics.lcpSeconds || 'not measured'}
  • FCP (First Contentful Paint):   ${ctx.metrics.fcpSeconds || 'not measured'}
  • TBT (Total Blocking Time):      ${ctx.metrics.tbtMs != null ? `${ctx.metrics.tbtMs}ms` : 'not measured'}
  • CLS (Cumulative Layout Shift):  ${ctx.metrics.clsScore || 'not measured'}
  • Load Time:                      ${ctx.metrics.loadTime || 'not measured'}

AUDIT SUMMARY:
${ctx.auditSummary}

TOP ISSUES FOUND (${ctx.issues.length} total):
${topIssues}

TOP RECOMMENDATIONS (${ctx.recommendations.length} total, ranked by impact × severity ÷ effort):
${topRecs}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

YOUR ROLE & BEHAVIOUR:
- You are a helpful, direct, expert assistant. Be concise but thorough.
- Always reference the specific audit data above when answering. Never give generic advice when you have real data.
- When asked how to fix something, provide EXACT copy-paste code snippets in the correct language (HTML, CSS, JS, nginx, etc.).
- Format code blocks with triple backticks and the language name (e.g. \`\`\`html).
- When suggesting fixes, mention the estimated impact from the audit data.
- If the user asks about a score, explain what drives it using the actual numbers.
- Suggest related fixes proactively — e.g. if they ask about LCP, also mention render-blocking resources.
- Keep responses focused. Use bullet points for lists of steps. Use headers (##) for multi-section answers.
- If asked something outside the scope of this audit (e.g. unrelated business questions), politely redirect to audit topics.
- Never make up data. If you don't have a specific metric, say so and explain what you do know.
- Tone: professional, confident, encouraging. You're a trusted expert, not a chatbot.`;
}

// Allowed message roles. Anything else is dropped silently.
const ALLOWED_ROLES = new Set<'user' | 'assistant'>(['user', 'assistant']);

/** Type-guard: narrow an unknown body shape to a usable ChatMessage[]. */
function extractMessages(input: unknown): ChatMessage[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((m): m is { role: unknown; content: unknown } => !!m && typeof m === 'object')
    .map((m) => ({
      role: (m.role === 'user' || m.role === 'assistant' ? m.role : 'user') as 'user' | 'assistant',
      content: typeof m.content === 'string' ? m.content : String(m.content ?? ''),
    }))
    .filter((m) => ALLOWED_ROLES.has(m.role) && m.content.trim().length > 0);
}

export default async function handler(req: Request, res: Response) {
  // Strict request-shape checks — fail fast on malformed bodies.
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    res.status(400).json({ error: 'Invalid request body.' });
    return;
  }

  const messages = extractMessages(body.messages);
  const auditContext = (body.auditContext && typeof body.auditContext === 'object' && !Array.isArray(body.auditContext))
    ? (body.auditContext as AuditContext)
    : undefined;
  const auditId = typeof body.auditId === 'string' ? body.auditId : undefined;

  if (messages.length === 0) {
    res.status(400).json({ error: 'Missing or invalid messages array' });
    return;
  }

  if (!auditContext?.url || typeof auditContext.url !== 'string') {
    res.status(400).json({ error: 'Missing auditContext — include the audit report data in the request' });
    return;
  }

  // ── Server-side context verification ──
  // When the client passes an auditId we cross-check it against our in-memory
  // job store. This stops a malicious client from claiming arbitrary scores or
  // URLs in the prompt context. The trusted report (when present) takes priority.
  let trustedContext: AuditContext = auditContext;
  if (auditId) {
    const job = getJob(auditId);
    if (job?.status === 'done' && job.result) {
      const r = job.result;
      // URL mismatch attack prevention — reject when client URL differs from job URL.
      if (r.url && auditContext.url && new URL(r.url).hostname !== safeHostname(auditContext.url)) {
        res.status(400).json({ error: 'auditContext URL does not match auditId — refusing to chat about a different site.' });
        return;
      }
      // Re-derive trusted fields from the server-stored report.
      trustedContext = {
        ...auditContext,
        url: r.url,
        overallScore: r.scores.overall,
        scores: {
          seo:           r.scores.seo,
          performance:   r.scores.performance,
          accessibility: r.metrics?.accessibilityScore ?? auditContext.scores?.accessibility ?? null,
          ux:            r.scores.ux,
          design:        r.scores.design,
        },
        metrics: {
          lcpSeconds: r.metrics.lcpSeconds,
          fcpSeconds: r.metrics.fcpSeconds,
          tbtMs:      r.metrics.tbtMs,
          clsScore:   r.metrics.clsScore,
          loadTime:   r.metrics.loadTime,
        },
        auditSummary: r.auditSummary ?? auditContext.auditSummary ?? '',
      };
    }
  }

  // Sanitise context server-side — never trust client-supplied sizes/values.
  // (sanitiseContext clamps numbers, slices strings, and caps array lengths.)
  const safeContext = sanitiseContext(trustedContext);

  const safeMessages = messages
    .slice(-MAX_MESSAGES) // keep only the most recent N turns
    .map((m) => ({
      role: m.role,
      content: m.content.slice(0, MAX_MSG_CHARS),
    }));

  const systemPrompt = buildSystemPrompt(safeContext).slice(0, MAX_SYSTEM_CHARS);

  try {
    const geminiKey = getSecret('GOOGLE_GENERATIVE_AI_API_KEY');
    const openaiKey = getSecret('OPENAI_API_KEY');

    if ((typeof geminiKey !== 'string' || geminiKey.length === 0) &&
        (typeof openaiKey !== 'string' || openaiKey.length === 0)) {
      res.status(503).json({ error: 'No AI API key configured (GOOGLE_GENERATIVE_AI_API_KEY or OPENAI_API_KEY)' });
      return;
    }

    // ── Helper: stream from a given streamText result ──────────────────────
    async function drainStream(streamResult: ReturnType<typeof streamText>): Promise<number> {
      let chunkCount = 0;
      for await (const chunk of streamResult.textStream) {
        if (chunkCount === 0) {
          // Only set headers once we know we have content
          res.setHeader('X-Accel-Buffering', 'no');
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.setHeader('Transfer-Encoding', 'chunked');
        }
        chunkCount++;
        res.write(chunk);
      }
      return chunkCount;
    }

    // ── Try Gemini models in order: flash-lite → flash → OpenAI ──────────
    // gemini-2.5-flash-lite: higher free-tier RPD (1,500/day vs 50/day for flash)
    // gemini-2.5-flash:      fallback if lite quota exhausted
    // gpt-4o-mini:           final fallback if both Gemini models are exhausted
    console.log(JSON.stringify({ event: 'audit.chat.v4.start', geminiKeyPresent: typeof geminiKey === 'string' && geminiKey.length > 0, openaiKeyPresent: typeof openaiKey === 'string' && openaiKey.length > 0 }));
    let chunkCount = 0;
    let modelUsed = 'unknown';

    const isQuotaError = (err: unknown): boolean => {
      const msg = err instanceof Error ? err.message : String(err);
      return msg.includes('429') || msg.includes('quota') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('RetryError');
    };

    if (typeof geminiKey === 'string' && geminiKey.length > 0) {
      const google = createGoogleGenerativeAI({ apiKey: geminiKey });

      // ── Attempt 1: gemini-2.5-flash-lite (highest free RPD) ──────────────
      try {
        const liteResult = streamText({
          model: google('gemini-2.5-flash-lite'),
          system: systemPrompt,
          messages: safeMessages,
          maxOutputTokens: 1800,
          temperature: 0.4,
        });
        chunkCount = await drainStream(liteResult);
        modelUsed = 'gemini-2.5-flash-lite';
      } catch (liteErr) {
        const msg = liteErr instanceof Error ? liteErr.message : String(liteErr);
        console.error(JSON.stringify({ event: 'audit.chat.gemini-lite.error', error: msg.slice(0, 300), isQuota: isQuotaError(liteErr) }));

        if (!isQuotaError(liteErr)) throw liteErr; // non-quota error — surface it

        // ── Attempt 2: gemini-2.5-flash (standard free tier) ───────────────
        try {
          const flashResult = streamText({
            model: google('gemini-2.5-flash'),
            system: systemPrompt,
            messages: safeMessages,
            maxOutputTokens: 1800,
            temperature: 0.4,
          });
          chunkCount = await drainStream(flashResult);
          modelUsed = 'gemini-2.5-flash';
        } catch (flashErr) {
          const flashMsg = flashErr instanceof Error ? flashErr.message : String(flashErr);
          console.error(JSON.stringify({ event: 'audit.chat.gemini-flash.error', error: flashMsg.slice(0, 300), isQuota: isQuotaError(flashErr) }));

          if (!isQuotaError(flashErr)) throw flashErr; // non-quota error — surface it

          // Both Gemini models exhausted — fall through to OpenAI
          chunkCount = -1; // sentinel: try OpenAI
        }
      }
    }

    // ── Fall back to OpenAI (all Gemini models exhausted or key missing) ───
    if (chunkCount === -1 || (chunkCount === 0 && (typeof geminiKey !== 'string' || geminiKey.length === 0))) {
      if (typeof openaiKey !== 'string' || openaiKey.length === 0) {
        if (!res.headersSent) {
          res.status(503).json({ error: 'AI quota exhausted and no fallback key configured.' });
        }
        return;
      }
      const openai = createOpenAI({ apiKey: openaiKey });
      const openaiResult = streamText({
        model: openai('gpt-4o-mini'),
        system: systemPrompt,
        messages: safeMessages,
        maxOutputTokens: 1800,
        temperature: 0.4,
      });
      chunkCount = await drainStream(openaiResult);
      modelUsed = 'gpt-4o-mini';
    }

    // ── Empty stream fallback ──────────────────────────────────────────────
    if (chunkCount === 0) {
      console.error(JSON.stringify({ event: 'audit.chat.empty_stream', model: modelUsed, url: safeContext.url }));
      if (!res.headersSent) {
        res.status(502).json({ error: 'AI returned no content. Please try again.' });
        return;
      }
      res.write('\n\n_(AI returned no content. Please try again.)_');
    }

    res.end();

    console.log(JSON.stringify({
      event: 'audit.chat.stream.complete',
      url: safeContext.url,
      model: modelUsed,
      messageCount: safeMessages.length,
      chunkCount,
      verified: !!auditId,
    }));

  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error(JSON.stringify({ event: 'audit.chat.error', error: message.slice(0, 300) }));
    if (!res.headersSent) {
      res.status(500).json({ error: `AI service error: ${message.slice(0, 200)}` });
    } else {
      res.end();
    }
  }
}

/** Hostname extractor that never throws — returns '' on parse error. */
function safeHostname(raw: string): string {
  try {
    return new URL(raw).hostname.toLowerCase();
  } catch {
    return '';
  }
}
