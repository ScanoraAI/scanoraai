import { test, expect } from '@playwright/test';

// Mock report data to avoid hitting live PageSpeed APIs
const mockAuditResponse = {
  id: 'MockReport123456',
  url: 'https://example.com',
  scannedAt: new Date().toISOString(),
  scores: { overall: 65, seo: 70, performance: 45, ux: 80, design: 65 },
  grades: { overall: 'D', seo: 'C', performance: 'F', ux: 'B', design: 'C' },
  scoreDrivers: { seo: 'Missing meta tags', design: 'Inconsistent spacing', ux: 'Poor contrast', performance: 'Large images' },
  dataSources: { seo: { probe: true, lighthouse: false, verified: true }, design: { probe: true, lighthouse: false, verified: true }, ux: { probe: true, lighthouse: false, verified: true }, performance: { probe: true, lighthouse: false, verified: true } },
  metrics: {
    fcp: 2000,
    lcp: 4000,
    cls: 0.1,
    tti: 5000,
    tbt: 300,
    speedIndex: 3500,
  },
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
  weakestPillar: {
    id: 'performance',
    name: 'Performance',
    score: 45
  },
  technologies: [],
  lighthouseAvailable: true,
  signals: [],
  auditSummary: 'Mock audit summary',
  startedAt: new Date().toISOString(),
  completedAt: new Date().toISOString(),
  metadata: {
    engineVersion: '11.0.0',
    processingTimeMs: 1500,
    signalsAnalyzed: 100,
    pagesScanned: 1
  }
};

test.describe('Core Funnel', () => {
  test('generates an audit report successfully', async ({ page }) => {
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('requestfailed', request => console.log('REQUEST FAILED:', request.url(), request.failure()?.errorText));

    // 1. Intercept API requests
    await page.route('**/*', async (route) => {
      const url = route.request().url();
      console.log('INTERCEPTED:', url);
      const method = route.request().method();

      if (url.includes('/api/audit') && method === 'POST') {
        await new Promise(resolve => setTimeout(resolve, 500));
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, jobId: 'test-job-123' })
        });
      } else if (url.includes('/api/audit/test-job-123')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'done',
            result: mockAuditResponse,
            scannedAt: new Date().toISOString(),
            serverLocation: 'Test Location'
          })
        });
      } else {
        await route.continue();
      }
    });

    // Also intercept the GET /api/report/:id request which runs on page load
    await page.route('**/api/report/MockReport123456', async (route) => {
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
    });

    // 2. Go to homepage
    await page.goto('/');

    // 3. Enter URL and submit
    const urlInput = page.locator('input[type="url"]').first();
    await urlInput.waitFor({ state: 'visible' });
    await urlInput.fill('https://example.com');
    // Click the submit button explicitly
    await page.getByRole('button', { name: /Run Free Audit/i }).click();
    // 4. Verify progress animation starts
    // Wait for the analyzing text (or just progress bar)
    await expect(page.getByText(/AI Analys/i).first()).toBeVisible({ timeout: 5000 });

    // 5. Verify redirect to the report page
    await page.waitForURL('**/audit-results', { timeout: 10000 });

    // 6. Verify core report elements are rendered
    try {
      await expect(page.getByText(/Your Performance score is critically low/i).first()).toBeVisible({ timeout: 10000 });
    } catch (e) {
      console.log('Failed to find text in core-funnel. Page content:', await page.content());
      throw e;
    }
    
    // Verify weakest pillar dynamic hook is present
    await expect(page.getByText(/Your Performance score is critically low/i)).toBeVisible();
    
    // Verify recommendation CTA is present
    await expect(page.getByText('Optimize Largest Contentful Paint')).toBeVisible();
    await expect(page.getByRole('button', { name: /Fix this for me/i }).first()).toBeVisible();
  });

  test('gracefully handles API errors', async ({ page }) => {
    // 1. Intercept API requests
    await page.route('**/api/audit', async (route) => {
      const method = route.request().method();
      if (method === 'POST') {
        await new Promise(resolve => setTimeout(resolve, 500));
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ success: false, error: 'Internal Server Error' })
        });
      } else {
        await route.continue();
      }
    });

    // 2. Go to homepage
    await page.goto('/');

    // 3. Enter URL and submit
    const urlInput = page.locator('input[name="url"]').first();
    await urlInput.waitFor({ state: 'visible' });
    await urlInput.fill('https://example.com');
    // Click the submit button explicitly. The regex covers HeroVariantA (Analyze) and HeroVariantB/C (Run Free Audit)
    await page.getByRole('button', { name: /(Run Free Audit|Analyze My Site)/i }).first().click();

    // 4. Verify error message appears
    await expect(page.getByText(/Internal Server Error/i).first()).toBeVisible({ timeout: 5000 });
  });
});
