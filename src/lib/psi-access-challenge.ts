/**
 * Conservative PSI-only access-interstitial detector.
 * Uses browser-observed fields, never generic score patterns, the requested
 * URL's words, audit explanatory prose, or the presence of a CAPTCHA alone.
 */
type RecordValue = Record<string, unknown>;
function record(value: unknown): RecordValue {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as RecordValue : {};
}
function string(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}
const CHALLENGE_HEADING = /^(?:just a moment[.!…]*|checking your browser(?: before accessing.*)?|(?:security|browser|human) verification|verify (?:that )?you are (?:a )?human|verifying (?:your browser|that you are human)|please (?:wait|verify)|access denied|attention required[!\s]*(?:\|\s*cloudflare)?)[.!…]*$/i;
const INSTRUCTION = /^(?:checking your browser before accessing(?: .+)?|verify (?:that )?you are (?:a )?human to continue|performing security verification|enable javascript and cookies to continue)[.!…]*$/i;
function textContent(value: string): string {
  return value.replace(/<script\b[\s\S]*?<\/script>/gi,' ').replace(/<style\b[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;/gi,' ').replace(/\s+/g,' ').trim();
}
function dedicatedChallengePath(value: string): boolean {
  try {
    // An ordinary CAPTCHA/Turnstile/reCAPTCHA widget is NOT a challenge page.
    // Only paths specific to a provider's browser-verification interstitial.
    const url = new URL(value);
    return /^\/cdn-cgi\/challenge-platform\/(?:h\/[a-z]\/)?orchestrate\/(?:chl_page|jsch|managed)(?:\/|$)/i.test(url.pathname);
  } catch {
    return false;
  }
}
function observedNodes(audit: unknown): RecordValue[] {
  // Lighthouse details may contain nested subItems/items. Limit traversal
  // depth and node count; don't search all raw JSON or arbitrary audit prose.
  const out: RecordValue[] = [];
  function walk(value: unknown, depth: number): void {
    if (depth > 5 || out.length >= 64) return;
    if (Array.isArray(value)) {
      for (const item of value.slice(0,64)) walk(item, depth + 1);
      return;
    }
    const item = record(value);
    const node = record(item.node);
    if (Object.keys(node).length) out.push(node);
    if (item.type === 'node' && (item.nodeLabel != null || item.snippet != null)) out.push(item);
    for (const key of ['items','subItems','details']) {
      if (item[key] != null) walk(item[key], depth+1);
    }
  }
  walk(record(audit).details, 0);
  return out;
}
export type PsiChallengeEvidence = 'challenge-heading-and-provider-path' | 'challenge-heading-and-verified-instruction' | 'challenge-runtime-and-provider-path';

/** Returns only a bounded reason enum, never raw challenge content or URL. */
export function detectPsiAccessChallenge(payload: unknown): PsiChallengeEvidence | null {
  const result = record(record(payload).lighthouseResult);
  const audits = record(result.audits);
  const title = string(record(audits['document-title']).displayValue);
  const nodes = [
    ...observedNodes(audits['largest-contentful-paint-element']),
    ...observedNodes(audits['lcp-discovery-insight']),
    ...observedNodes(audits['heading-order']),
    ...observedNodes(audits['document-title']),
  ];
  const headingNodes = nodes.filter(node => /<(?:h1|h2)\b/i.test(string(node.snippet))
    || /^(?:h1|h2)(?:[.#\s]|$)/i.test(string(node.selector)) || /(?:^|\s)>?\s*h[12](?:[.#\s]|$)/i.test(string(node.path)));
  const exactHeading = CHALLENGE_HEADING.test(title) || headingNodes.some(node =>
    CHALLENGE_HEADING.test(textContent(string(node.snippet))) || CHALLENGE_HEADING.test(string(node.nodeLabel)));
  const requests = record(record(audits['network-requests']).details).items;
  const providerPath = [string(result.finalDisplayedUrl),string(result.finalUrl),string(result.mainDocumentUrl)].some(dedicatedChallengePath)
    || (Array.isArray(requests) && requests.some(item => dedicatedChallengePath(string(record(item).url))));
  if (exactHeading && providerPath) return 'challenge-heading-and-provider-path';

  // A short, exact observed browser instruction corroborating a title/heading
  // is explicit evidence even where the provider path isn't recorded. For
  // this branch require two distinct observations (title + instruction node,
  // or heading node + separate instruction node), not one match counted twice.
  const instructionNodes = nodes.filter(node => INSTRUCTION.test(textContent(string(node.snippet))) || INSTRUCTION.test(string(node.nodeLabel)));
  const separateHeading = CHALLENGE_HEADING.test(title) ||
    headingNodes.some(node => !instructionNodes.includes(node) && (CHALLENGE_HEADING.test(textContent(string(node.snippet))) || CHALLENGE_HEADING.test(string(node.nodeLabel))));
  if (separateHeading && instructionNodes.length > 0) return 'challenge-heading-and-verified-instruction';

  // Generic runtime errors (DNS/TLS, no FCP, timeout, etc.) are not bot blocks.
  const runtimeMessage = string(record(result.runtimeError).message);
  if (providerPath && /(?:browser (?:security )?verification|verify (?:that )?you are (?:a )?human|checking your browser before accessing)/i.test(runtimeMessage)) {
    return 'challenge-runtime-and-provider-path';
  }
  return null;
}
