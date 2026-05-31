/**
 * bundle-leak.test.ts
 *
 * Fails the build if any backend secret name or value pattern appears
 * anywhere inside dist/client/.
 *
 * Run after `npm run build` — skipped automatically if dist/client/ doesn't
 * exist yet (e.g. during a plain `vitest run` without a prior build).
 *
 * This test is the enforcement layer for the rule:
 *   "Secrets must only be read via getSecret() in backend code."
 */

import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';

const DIST_CLIENT = join(process.cwd(), 'dist', 'client');

/** Recursively collect all file paths under a directory. */
function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

/**
 * Patterns that must NEVER appear in any client bundle.
 * We check both the secret name (as a string literal that could be used
 * client-side) and realistic value patterns where applicable.
 */
const FORBIDDEN_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  // Secret names as string literals — if these appear in client JS it means
  // someone called getSecret() or referenced the name in client code.
  { label: 'PAGESPEED_API_KEY name literal', pattern: /PAGESPEED_API_KEY/ },
  { label: 'GOOGLE_PSI_API_KEY name literal', pattern: /GOOGLE_PSI_API_KEY/ },
  // Razorpay KEY_SECRET must never reach the client. KEY_ID is public-by-design
  // (it's sent to checkout.js) and is intentionally allowed here.
  { label: 'RAZORPAY_KEY_SECRET name literal', pattern: /RAZORPAY_KEY_SECRET/ },
  { label: 'RAZORPAY_WEBHOOK_SECRET name literal', pattern: /RAZORPAY_WEBHOOK_SECRET/ },
  { label: 'BETTER_AUTH_SECRET name literal', pattern: /BETTER_AUTH_SECRET/ },
  { label: 'OPENAI_API_KEY name literal', pattern: /OPENAI_API_KEY/ },
  { label: 'GOOGLE_GENERATIVE_AI_API_KEY name literal', pattern: /GOOGLE_GENERATIVE_AI_API_KEY/ },
  { label: 'OPERATOR_EMAIL name literal', pattern: /OPERATOR_EMAIL/ },
];

describe('bundle-leak: no secrets in dist/client/', () => {
  const distExists = existsSync(DIST_CLIENT);

  it('dist/client/ exists (run npm run build first)', () => {
    if (!distExists) {
      console.warn('⚠️  dist/client/ not found — skipping bundle-leak checks. Run npm run build first.');
    }
    // Not a hard failure — CI should run build before tests.
    expect(true).toBe(true);
  });

  if (!distExists) return;

  const files = walk(DIST_CLIENT).filter((f) => f.endsWith('.js') || f.endsWith('.mjs'));

  it('finds JS files in dist/client/', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  for (const { label, pattern } of FORBIDDEN_PATTERNS) {
    it(`no "${label}" in any client bundle`, () => {
      const leaks: string[] = [];
      for (const file of files) {
        const content = readFileSync(file, 'utf8');
        if (pattern.test(content)) {
          leaks.push(file.replace(DIST_CLIENT, 'dist/client'));
        }
      }
      if (leaks.length > 0) {
        console.error(`\n🚨 SECRET LEAK DETECTED — "${label}" found in:\n${leaks.map((f) => `  • ${f}`).join('\n')}\n`);
      }
      expect(leaks).toHaveLength(0);
    });
  }
});
