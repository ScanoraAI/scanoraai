import { test, expect } from '@playwright/test';

/**
 * Interactive marketing surfaces: demo buttons, FAQ accordions, pricing,
 * and mobile navigation. These are pure client interactions — they must work
 * without a full audit.
 */

test.describe('FAQ accordions', () => {
  test('expanding a FAQ reveals its answer', async ({ page }) => {
    await page.goto('/');
    // FAQ items are <button aria-expanded={open}> toggles.
    const firstFaq = page.locator('button[aria-expanded]').first();
    await firstFaq.scrollIntoViewIfNeeded();
    await expect(firstFaq).toHaveAttribute('aria-expanded', 'false');
    await firstFaq.click();
    await expect(firstFaq).toHaveAttribute('aria-expanded', 'true');
  });
});

test.describe('Demo buttons', () => {
  test('a demo / sample-report control opens demo content', async ({ page }) => {
    await page.goto('/');
    const demo = page
      .getByRole('button', { name: /demo|see (a )?sample|watch|try it|example report/i })
      .first();
    if (await demo.count()) {
      await demo.click();
      // A dialog or demo panel should become visible.
      await expect(
        page.getByRole('dialog').or(page.getByText(/demo|sample report/i)).first(),
      ).toBeVisible();
    } else {
      test.skip(true, 'No demo button found on this build.');
    }
  });
});

test.describe('Pricing', () => {
  test('pricing page renders the plan tiers', async ({ page }) => {
    await page.goto('/pricing');
    await expect(page.getByText(/\$499/).first()).toBeVisible();
    await expect(page.getByText(/\$1,?499/).first()).toBeVisible();
  });

  test('any billing toggle switches the displayed pricing', async ({ page }) => {
    await page.goto('/pricing');
    // Optional billing toggle (monthly/annual or one-time/retainer). If present,
    // toggling it must change the visible price/cadence copy.
    const toggle = page
      .getByRole('switch')
      .or(page.getByRole('button', { name: /monthly|annual|yearly|one-time/i }))
      .first();
    if (await toggle.count()) {
      const before = await page.locator('body').innerText();
      await toggle.click();
      const after = await page.locator('body').innerText();
      expect(after).not.toEqual(before);
    } else {
      test.skip(true, 'Pricing has fixed one-time tiers with no billing toggle in this build.');
    }
  });
});

test.describe('Mobile navigation', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('hamburger opens the mobile menu and links navigate', async ({ page }) => {
    await page.goto('/');
    const burger = page
      .getByRole('button', { name: /menu|open navigation|toggle navigation/i })
      .or(page.locator('button[aria-label*="menu" i]'))
      .first();
    await expect(burger).toBeVisible();
    await burger.click();
    const pricingLink = page.getByRole('link', { name: /pricing/i }).first();
    await expect(pricingLink).toBeVisible();
    await pricingLink.click();
    await expect(page).toHaveURL(/\/pricing/);
  });
});
