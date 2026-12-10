/**
 * POST /api/chat
 *
 * General streaming chatbot endpoint.
 * Uses Gemini 2.5 Flash via the AI SDK — no personal API key required.
 */

import type { Request, Response } from 'express';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { streamText } from 'ai';
import { getSecret } from '@/lib/secrets';
import { checkRateLimit } from '../../lib/rate-limiter.js';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const SYSTEM_PROMPT =
  'You are ScanoraAI — a helpful SEO, performance, and web quality assistant. ' +
  'Help users understand and improve their website audit results. ' +
  'Be concise, direct, and always provide actionable advice with code examples when relevant.';

export default async function handler(req: Request, res: Response) {
  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim()
    ?? req.socket?.remoteAddress
    ?? 'unknown';
  const rl = checkRateLimit(ip, 20, 10 * 60 * 1000, 'chat-post');
  if (!rl.allowed) {
    res.status(429).json({ error: `Rate limit reached. Please wait ${rl.retryAfterSecs} seconds.` });
    return;
  }

  const messages = req.body?.messages as ChatMessage[] | undefined;

  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: 'Missing or invalid messages array' });
    return;
  }

  const safeMessages = messages
    .filter(
      (m): m is ChatMessage =>
        Boolean(m) &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0,
    )
    .slice(-16)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 4000) }));

  if (safeMessages.length === 0) {
    res.status(400).json({ error: 'At least one non-empty message is required' });
    return;
  }

  try {
    const apiKey = getSecret('GOOGLE_GENERATIVE_AI_API_KEY');
    if (typeof apiKey !== 'string' || apiKey.length === 0) {
      res.status(500).json({ error: 'GOOGLE_GENERATIVE_AI_API_KEY is not configured' });
      return;
    }
    const google = createGoogleGenerativeAI({ apiKey });
    const result = streamText({
      model: google('gemini-2.5-flash'),
      system: SYSTEM_PROMPT,
      messages: safeMessages,
      maxOutputTokens: 1200,
      temperature: 0.5,
    });

    res.setHeader('X-Accel-Buffering', 'no');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');

    for await (const chunk of result.textStream) {
      res.write(chunk);
    }

    res.end();

    console.log(JSON.stringify({ event: 'chat.stream.complete', messageCount: safeMessages.length }));

  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error(JSON.stringify({ event: 'chat.error', error: message }));
    if (!res.headersSent) {
      res.status(500).json({ error: `AI service error: ${message}` });
    } else {
      res.end();
    }
  }
}
