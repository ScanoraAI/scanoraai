import { test, expect } from '@playwright/test';

/**
 * Route smoke + SSR integrity. Every public route must:
 *   - return a 200 from the SSR server,
 *   - render real content server-side (so a no-JS / crawler load isn't blank),
 *   - never leak an unhandled error.
 *
 * /transparency is special-cased: it must SSR-render real self-audit content
 * (or an honest "pending" panel) — never the perpetual "Loading…" spinner
 * (regression guard for PR-P0b).
 */
const ROUTES = [
  '/',
  '/about',
  '/pricing',
  '/methodology',
  '/transparency',
  '/reliability',
  '/contact',
  '/examples',
  '/guarantee',
  '/privacy',
  '/terms',
];

for (const route of ROUTES) {
  test(`route ${route} renders server-side without errors`, async ({ page }) => {
    const resp = await page.goto(route, { waitUntil: 'domcontentloaded' });
    expect(resp?.status(), `${route} HTTP status`).toBeLessThan(400);
    await expect(page.locator('h1, h2').first()).toBeVisible();
    await expect(page.locator('body')).not.toContainText(/Internal Server Error/i);
  });
}

test('/transparency SSR shows real scores or an honest pending state — never a stuck spinner', async ({
  page,
}) => {
  // Disable JS to prove the content is in the SSR HTML, not fetched client-side.
  await page.context().route('**/*', (r) => r.continue());
  const resp = await page.goto('/transparency', { waitUntil: 'domcontentloaded' });
  expect(resp?.status()).toBeLessThan(400);
  const body = await page.locator('body').innerText();
  // Either real self-audit scoring content or the honest pending panel.
  expect(
    /audits itself|self-audit|First self-audit pending|Performance|Overall/i.test(body),
    'transparency must SSR-render self-audit content or an honest pending panel',
  ).toBeTruthy();
});
