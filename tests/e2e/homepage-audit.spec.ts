import { test, expect } from '@playwright/test';
import { startAudit, waitForReport } from './helpers';

/**
 * Core conversion path: paste a URL on the homepage → get a real audit report.
 * This is the single most important flow on the site, so it leads the suite.
 */
test.describe('Homepage → audit flow', () => {
  test('homepage renders the hero audit form', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByPlaceholder('yoursite.com').first()).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Analyze My Site Free/i }).first(),
    ).toBeVisible();
  });

  test('paste URL → audit produces a report with real scores', async ({ page }) => {
    // example.com is a stable, fast, real site — ideal for a smoke audit.
    await startAudit(page, 'https://example.com');
    await waitForReport(page);

    // A real category breakdown must appear (not a perpetual spinner).
    await expect(page.getByText(/Performance/i).first()).toBeVisible({ timeout: 90_000 });
    await expect(page.getByText(/SEO/i).first()).toBeVisible();

    // At least one numeric 0–100 score must be present.
    await expect(page.locator('body')).toContainText(/\b(100|[1-9][0-9]?)\b/);
  });

  test('submitting an empty URL does not navigate to a broken report', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Analyze My Site Free/i }).first().click();
    // Should stay on home (client validation) and never show "No audit data found".
    await expect(page).toHaveURL(/\/$|\/#?$/);
    await expect(page.getByText('No audit data found')).toHaveCount(0);
  });
});
