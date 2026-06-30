import { test, expect } from '@playwright/test';

test.describe('Transparency SSR', () => {
  // Use a dedicated context with JS disabled to test true SSR delivery
  test.use({ javaScriptEnabled: false });

  test('renders transparency proof page content via SSR without JavaScript', async ({ page }) => {
    // We navigate to /transparency, expecting the server to render the full
    // shell and dynamic data (if injected correctly via the backend).
    await page.goto('/transparency');

    // Wait for the main heading to be visible.
    // If SSR is broken, the page would just be an empty <div id="root"></div>
    // or a spinner, and this assertion would timeout.
    const heading = page.locator('h1').filter({ hasText: /Open/i });
    await expect(heading).toBeVisible();

    // Verify some specific content from the transparency page is present
    const content = page.locator('text=Real-time engine status');
    await expect(content).toBeVisible();

    // The transparency page should list some engine metrics or stats.
    // Ensure that at least one of the statistical numbers is rendered.
    // "ms" for response time or "points" for variance.
    const someStat = page.locator('text=ms').first();
    await expect(someStat).toBeVisible();
  });
});
