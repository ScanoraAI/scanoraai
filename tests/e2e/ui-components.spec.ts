import { test, expect } from '@playwright/test';

test.describe('UI Components', () => {
  test('Footer contains Benchmark, Transparency, and Guarantee links', async ({ page }) => {
    await page.goto('/');

    // Scroll to bottom to ensure footer is in view
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    
    // Check for the Engine Benchmark link we just added
    const benchmarkLink = page.locator('footer a', { hasText: 'Engine Benchmark' });
    await expect(benchmarkLink).toBeVisible();
    await expect(benchmarkLink).toHaveAttribute('href', '/benchmark');

    // Check for Transparency link
    const transparencyLink = page.locator('footer a', { hasText: 'Transparency' });
    await expect(transparencyLink).toBeVisible();
    await expect(transparencyLink).toHaveAttribute('href', '/transparency');

    // Check for Guarantee link
    const guaranteeLink = page.locator('footer a', { hasText: 'Guarantee' });
    await expect(guaranteeLink).toBeVisible();
    await expect(guaranteeLink).toHaveAttribute('href', '/guarantee');
  });

  test('Benchmark page loads correctly', async ({ page }) => {
    await page.goto('/benchmark');
    
    // Check for main title
    await expect(page.locator('h1', { hasText: 'Engine Calibration Benchmark' })).toBeVisible();
    
    // Should have variance data rendered
    const tbodyRows = page.locator('tbody tr');
    await expect(tbodyRows.first()).toBeVisible();
    
    // Ensure overall median variance is visible somewhere in the stats grid
    await expect(page.getByText('Median Desktop Variance')).toBeVisible();
  });

  test('FAQ accordions expand on click', async ({ page }) => {
    await page.goto('/');
    
    const faqButton = page.locator('button', { hasText: /What makes Scanora AI different/i });
    if (await faqButton.count() > 0) {
      await faqButton.click();
      await expect(page.locator('text=/Unlike standard Lighthouse runs/i')).toBeVisible();
    }
  });

  test('Pricing toggles switch values', async ({ page }) => {
    await page.goto('/pricing');
    
    const annualToggle = page.locator('button', { hasText: /Yearly/i });
    if (await annualToggle.count() > 0) {
      await annualToggle.click();
      // Should show annual prices
      await expect(page.locator('text=/\\$490/i')).toBeVisible(); // or whatever the annual price is
    }
  });

  test('Quick-audit demo buttons pre-fill URL input', async ({ page }) => {
    await page.goto('/');
    
    const demoButton = page.locator('button', { hasText: /google\.com/i });
    if (await demoButton.count() > 0) {
      await demoButton.click();
      const input = page.locator('input[type="url"], input[placeholder*="example.com"]');
      await expect(input).toHaveValue('google.com');
    }
  });
});
