# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui-components.spec.ts >> UI Components >> Benchmark page loads correctly
- Location: tests\e2e\ui-components.spec.ts:26:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('h1').filter({ hasText: 'Engine Accuracy Benchmark' })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for locator('h1').filter({ hasText: 'Engine Accuracy Benchmark' })

```

```yaml
- link "Skip to main content":
  - /url: "#main-content"
- banner:
  - link "ScanoraAI — Home":
    - /url: /
    - text: ScanoraAI
  - navigation "Main navigation":
    - button "Live Demo"
    - button "Features"
    - link "Pricing":
      - /url: /pricing
    - link "Examples":
      - /url: /examples
    - link "About":
      - /url: /about
    - link "Contact":
      - /url: /contact
    - link "Blog":
      - /url: /blog
  - text: Free audit · 100% free · 30s–5 min
  - link "Analyze My Site Free →":
    - /url: "#hero-input"
    - img
    - text: Analyze My Site Free →
  - link "Cart with 0 items":
    - /url: /cart
    - img
  - link "Sign in":
    - /url: /login
    - img
    - text: Sign in
- text: "404"
- heading "Page not found" [level=1]
- paragraph: The page you're looking for doesn't exist or has been moved.
- link "Back to home":
  - /url: /
  - button "Back to home"
- button "Go back"
- contentinfo:
  - paragraph: Your competitors are outranking you right now.
  - paragraph: Free AI audit in seconds — Lighthouse + 23 verified sources, AI-ranked fix list, no account, no card.
  - paragraph:
    - img
    - text: +30 pt score lift guaranteed or we redo it free · managed rebuild only
  - link "Audit My Site Free →":
    - /url: /#hero-input
    - img
    - text: Audit My Site Free →
  - img
  - text: Newsletter
  - heading "Audit tips, SEO insights & product updates" [level=3]
  - paragraph: No spam. Unsubscribe anytime. One email per week, max.
  - textbox "you@example.com"
  - button "Subscribe":
    - text: Subscribe
    - img
  - link "Scanora AI":
    - /url: /
    - text: ScanoraAI
  - paragraph: Scanora AI is an AI-powered website intelligence platform. Instant Lighthouse audits, AI-ranked fix plans, and optional managed rebuilds — no developer required.
  - img
  - text: Real-time Lighthouse analysis
  - img
  - text: No signup required — ever
  - img
  - text: Free audit, always
  - img
  - text: One-time project pricing
  - img
  - text: Satisfaction guaranteed (managed rebuilds)
  - paragraph: Product
  - navigation "Product links":
    - button "How It Works"
    - button "Live Demo"
    - link "Pricing":
      - /url: /pricing
    - link "Examples":
      - /url: /examples
  - paragraph: Company
  - navigation "Company links":
    - link "About":
      - /url: /about
    - link "Contact":
      - /url: /contact
    - paragraph: Legal
    - link "Privacy Policy":
      - /url: /privacy
    - link "Terms of Service":
      - /url: /terms
    - link "Guarantee":
      - /url: /guarantee
    - link "Transparency":
      - /url: /transparency
    - link "Reliability":
      - /url: /reliability
  - paragraph: © 2026 Scanora AI. All rights reserved.
  - paragraph: AI engine · online · fast audits
  - text: ·
  - paragraph: Smarter Audits. Faster Fixes.
  - text: ·
  - paragraph: Powered by Scanora AI
- button "Open support chat":
  - img
- alertdialog "Cookie consent":
  - paragraph: Cookie Consent
  - paragraph:
    - text: We use cookies for analytics and essential services.
    - link "Learn more":
      - /url: /privacy
  - button "Accept"
  - button "Decline"
- region "Notifications alt+T"
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('UI Components', () => {
  4  |   test('Footer contains Benchmark, Transparency, and Guarantee links', async ({ page }) => {
  5  |     await page.goto('/');
  6  | 
  7  |     // Scroll to bottom to ensure footer is in view
  8  |     await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  9  |     
  10 |     // Check for the Engine Benchmark link we just added
  11 |     const benchmarkLink = page.locator('footer a', { hasText: 'Engine Benchmark' });
  12 |     await expect(benchmarkLink).toBeVisible();
  13 |     await expect(benchmarkLink).toHaveAttribute('href', '/benchmark');
  14 | 
  15 |     // Check for Transparency link
  16 |     const transparencyLink = page.locator('footer a', { hasText: 'Transparency' });
  17 |     await expect(transparencyLink).toBeVisible();
  18 |     await expect(transparencyLink).toHaveAttribute('href', '/transparency');
  19 | 
  20 |     // Check for Guarantee link
  21 |     const guaranteeLink = page.locator('footer a', { hasText: 'Guarantee' });
  22 |     await expect(guaranteeLink).toBeVisible();
  23 |     await expect(guaranteeLink).toHaveAttribute('href', '/guarantee');
  24 |   });
  25 | 
  26 |   test('Benchmark page loads correctly', async ({ page }) => {
  27 |     await page.goto('/benchmark');
  28 |     
  29 |     // Check for main title
> 30 |     await expect(page.locator('h1', { hasText: 'Engine Accuracy Benchmark' })).toBeVisible();
     |                                                                                ^ Error: expect(locator).toBeVisible() failed
  31 |     
  32 |     // Should have variance data rendered
  33 |     const tbodyRows = page.locator('tbody tr');
  34 |     await expect(tbodyRows.first()).toBeVisible();
  35 |     
  36 |     // Ensure overall median variance is visible somewhere in the stats grid
  37 |     await expect(page.getByText('Median Desktop Variance')).toBeVisible();
  38 |   });
  39 | });
  40 | 
```