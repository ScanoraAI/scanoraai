/**
 * Chatbot Provider Configuration
 *
 * Stub kept for backward compatibility. Both chat routes now use
 * native https directly — no @ai-sdk/openai dependency needed.
 */

export const SYSTEM_PROMPT =
  'You are ScanoraAI — a helpful SEO, performance, and web quality assistant. ' +
  'Help users understand and improve their website audit results. ' +
  'Be concise, direct, and always provide actionable advice with code examples when relevant.';

/** @deprecated — routes now call OpenAI directly via https */
export function getChatModel(): never {
  throw new Error('Use the direct https approach in the route handler instead.');
}

/** @deprecated — routes now call OpenAI directly via https */
export async function getChatModelAsync(): Promise<never> {
  throw new Error('Use the direct https approach in the route handler instead.');
}
