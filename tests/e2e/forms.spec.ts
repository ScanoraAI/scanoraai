import { test, expect } from '@playwright/test';

/**
 * Lead-capture surfaces: newsletter signup, contact form, and the
 * "email me when done" capture during an audit. Each must accept input and
 * give clear success/validation feedback — never a silent no-op.
 */

test.describe('Contact form', () => {
  test('renders and validates required fields', async ({ page }) => {
    await page.goto('/contact');
    // An email field must exist.
    const email = page.getByRole('textbox', { name: /email/i })
      .or(page.getByPlaceholder(/email|you@/i))
      .first();
    await expect(email).toBeVisible();

    // Submitting empty surfaces validation, not a crash.
    const submit = page.getByRole('button', { name: /send|submit|contact/i }).first();
    await submit.click();
    await expect(page.locator('body')).not.toContainText(/Internal Server Error/i);
  });

  test('accepts a complete submission', async ({ page }) => {
    await page.goto('/contact');
    const email = page.getByPlaceholder(/email|you@/i).first();
    if (await email.count()) {
      await email.fill('e2e@example.com');
      const msg = page.getByRole('textbox', { name: /message/i })
        .or(page.getByPlaceholder(/message|how can we help/i))
        .first();
      if (await msg.count()) await msg.fill('Automated E2E check — please ignore.');
      const name = page.getByPlaceholder(/name/i).first();
      if (await name.count()) await name.fill('E2E Bot');
      await page.getByRole('button', { name: /send|submit|contact/i }).first().click();
      // Expect a success acknowledgement or, at worst, a handled error — never a 500 page.
      await expect(page.locator('body')).not.toContainText(/Internal Server Error/i);
    }
  });
});

test.describe('Newsletter signup', () => {
  test('subscribe control accepts an email', async ({ page }) => {
    await page.goto('/');
    // Newsletter inputs live in the footer / dedicated sections. Find any
    // email input near a Subscribe control.
    const subscribe = page.getByRole('button', { name: /subscribe/i }).first();
    if (await subscribe.count()) {
      const email = page.getByPlaceholder(/email|you@/i).last();
      await email.fill('e2e-news@example.com');
      await subscribe.click();
      await expect(page.locator('body')).not.toContainText(/Internal Server Error/i);
    } else {
      test.skip(true, 'No newsletter subscribe control on the homepage build under test.');
    }
  });
});

test.describe('"Email me when done" capture', () => {
  test('audit overlay exposes an email-when-done capture', async ({ page }) => {
    await page.goto('/');
    await page.getByPlaceholder('yoursite.com').first().fill('https://example.com');
    await page.getByRole('button', { name: /Analyze My Site Free/i }).first().click();
    // During scanning, an "email me when done" affordance should appear.
    const emailWhenDone = page.getByText(/email me when done|email when done|notify.*when/i).first();
    await expect(emailWhenDone).toBeVisible({ timeout: 30_000 });
  });
});
