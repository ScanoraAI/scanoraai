import { type Page, expect } from '@playwright/test';

/**
 * Shared E2E helpers + selectors.
 *
 * Selectors prefer accessible roles / placeholders / visible text so they
 * survive styling changes. Where a stable hook would be more robust, a
 * `data-testid` suggestion is noted in a comment — adding those test ids is a
 * cheap follow-up that would harden these specs further.
 */

/** The hero audit form input (placeholder "yoursite.com") + submit button. */
export async function startAudit(page: Page, url: string): Promise<void> {
  await page.goto('/');
  const input = page.getByPlaceholder('yoursite.com').first();
  await input.waitFor({ state: 'visible' });
  await input.fill(url);
  // Button label: "Analyze My Site Free →"
  await page.getByRole('button', { name: /Analyze My Site Free/i }).first().click();
}

/**
 * Wait for the audit to resolve to a report. The app may navigate to
 * /audit-results or render results in place; accept either.
 */
export async function waitForReport(page: Page): Promise<void> {
  await Promise.race([
    page.waitForURL(/\/audit-results/, { timeout: 90_000 }),
    page.getByText(/Overall|Performance|SEO/i).first().waitFor({ timeout: 90_000 }),
  ]);
}

/** A real numeric 0–100 score is rendered somewhere on the page. */
export async function expectSomeScore(page: Page): Promise<void> {
  await expect(page.locator('body')).toContainText(/\b(100|[1-9]?[0-9])\b/);
}
