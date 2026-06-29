import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E configuration for ScanoraAI.
 *
 * Authored as part of the v11 pre-launch hardening. These specs are a launch
 * gate — they exercise the real SSR server build (dist/server.bundle.mjs) over
 * HTTP, the same artifact production runs.
 *
 * NOTE: These specs were authored in an offline sandbox with no browser and no
 * npm registry, so they have NOT been executed here. Run them on the project
 * CI runner (or locally) with:
 *
 *   npm ci
 *   npx playwright install --with-deps chromium
 *   npm run build:client && npm run build:server
 *   npm run test:e2e
 *
 * The `webServer` block builds nothing itself — CI builds first, then Playwright
 * boots `node dist/server.bundle.mjs` on PORT 3000 and waits for it to answer.
 */

const PORT = Number(process.env.E2E_PORT ?? 3000);
const BASE_URL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './tests/e2e',
  // Generous per-test timeout: a real audit (5-run PSI median) can take a while.
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }], ['list']]
    : [['html', { open: 'never' }], ['list']],

  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    // Production host so host-aware logic (indexable, no preview noindex) matches prod.
    extraHTTPHeaders: { 'x-forwarded-host': 'scanoraai.com' },
  },

  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-safari', use: { ...devices['iPhone 13'] } },
  ],

  // Boot the built SSR server. CI runs the build step before invoking Playwright.
  webServer: {
    command: 'node dist/server.bundle.mjs',
    url: BASE_URL,
    timeout: 120_000,
    reuseExistingServer: !process.env.CI,
    env: {
      PORT: String(PORT),
      NODE_ENV: 'production',
    },
  },
});
