import { test, expect } from '@playwright/test';

const mockAuditResponse = {
  id: 'MockReport123456',
  url: 'https://example.com',
  scannedAt: new Date().toISOString(),
  scores: { overall: 65, seo: 70, performance: 45, ux: 80, design: 65 },
  grades: { overall: 'D', seo: 'C', performance: 'F', ux: 'B', design: 'C' },
  scoreDrivers: { seo: 'Missing meta tags', design: 'Inconsistent spacing', ux: 'Poor contrast', performance: 'Large images' },
  dataSources: { seo: { probe: true, lighthouse: false, verified: true }, design: { probe: true, lighthouse: false, verified: true }, ux: { probe: true, lighthouse: false, verified: true }, performance: { probe: true, lighthouse: false, verified: true } },
  metrics: { fcp: 2000, lcp: 4000, cls: 0.1, tti: 5000, tbt: 300, speedIndex: 3500 },
  fieldData: { available: false, fcp: 0, lcp: 0, cls: 0, fid: 0, inp: 0 },
  recommendations: [
    {
      id: 'lcp-issue',
      title: 'Optimize Largest Contentful Paint',
      description: 'Your main hero image takes too long to load.',
      priority: 1,
      effort: 'Medium',
      category: 'Performance',
      estimatedImpact: '+15 points'
    }
  ],
  weakestPillar: { id: 'performance', name: 'Performance', score: 45 },
  technologies: [],
  lighthouseAvailable: true,
  signals: [],
  auditSummary: 'Mock audit summary',
  startedAt: new Date().toISOString(),
  completedAt: new Date().toISOString(),
  metadata: { engineVersion: '11.0.0', processingTimeMs: 1500, signalsAnalyzed: 100, pagesScanned: 1 }
};

test.describe('Conversion Engine CTAs', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('requestfailed', request => console.log('REQUEST FAILED:', request.url(), request.failure()?.errorText));

    // Intercept API requests
    await page.route('**/*', async (route) => {
      const url = route.request().url();
      console.log('INTERCEPTED:', url);
      if (url.includes('/api/report/MockReport123456')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'MockReport123456',
            url: 'https://example.com',
            report: mockAuditResponse,
            rawPsiResponse: {},
            scannedAt: new Date().toISOString(),
            expiresAt: null,
            createdAt: new Date().toISOString()
          })
        });
      } else {
        await route.continue();
      }
    });

    // Go directly to the mocked report
    await page.goto('/report/MockReport123456');
    
    // Wait for it to render
    try {
      await expect(page.getByText(/Your Performance score is critically low/i).first()).toBeVisible({ timeout: 10000 });
    } catch (e) {
      console.log('Failed to find text. Page content:', await page.content());
      throw e;
    }
  });

  test('Fix this for me CTA opens lead capture modal', async ({ page }) => {
    // Click the CTA
    await page.getByRole('button', { name: /Fix this for me/i }).first().click();
    
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'modal-debug.png', fullPage: true });

    // Verify modal opens
    const modalHeading = page.getByRole('heading', { name: /Get the Fix Guide/i });
    await expect(modalHeading).toBeVisible({ timeout: 10000 });

    // Try to submit with an invalid email
    const emailInput = page.getByLabel('Work Email');
    await emailInput.fill('invalid-email');
    await page.getByRole('button', { name: /Continue to Solutions/i }).click();

    // Should show validation error
    await expect(page.getByText('Please enter a valid email address')).toBeVisible();

    // Fill valid email
    await emailInput.fill('ceo@example.com');
    await page.getByRole('button', { name: /Continue to Solutions/i }).click();

    // Should transition to success state
    await expect(page.getByRole('heading', { name: /Access Granted/i })).toBeVisible({ timeout: 5000 });
  });

  test('Honeypot field silently drops bots', async ({ page }) => {
    // Click the CTA
    await page.getByRole('button', { name: /Fix this for me/i }).first().click();
    await expect(page.getByRole('heading', { name: /Get the Fix Guide/i })).toBeVisible();

    // Fill valid email
    await page.getByLabel('Work Email').fill('bot@example.com');
    
    // Fill the honeypot field using JS (since it's visually hidden, getByLabel might struggle if we set tabIndex=-1)
    await page.evaluate(() => {
      const input = document.getElementById('website-url') as HTMLInputElement;
      if (input) {
        input.value = 'http://spam.com';
        // Dispatch event so React picks it up
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });

    await page.getByRole('button', { name: /Continue to Solutions/i }).click();

    // It should STILL show Access Granted (silent drop)
    await expect(page.getByRole('heading', { name: /Access Granted/i })).toBeVisible({ timeout: 5000 });
  });
});
