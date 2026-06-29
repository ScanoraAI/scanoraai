/**
 * Lighthouse CI — launch-gate performance/quality budgets for ScanoraAI.
 *
 * Runs against the built SSR server (dist/server.bundle.mjs). A product that
 * sells website audits must clear a high bar on its own marketing pages, so
 * these budgets are deliberately strict.
 *
 * NOTE: Authored offline and NOT executed here (no Chromium / no registry).
 * Run on CI / locally with:
 *
 *   npm ci && npx playwright install --with-deps chromium   # provides Chrome
 *   npm run build:client && npm run build:server
 *   npm run lhci
 *
 * Tune thresholds with real runner data after the first green run; start strict
 * and relax only with justification, never the reverse.
 */
module.exports = {
  ci: {
    collect: {
      startServerCommand: 'node dist/server.bundle.mjs',
      startServerReadyPattern: 'Server Ready',
      startServerReadyTimeout: 120000,
      url: [
        'http://localhost:3000/',
        'http://localhost:3000/pricing',
        'http://localhost:3000/methodology',
        'http://localhost:3000/transparency',
      ],
      numberOfRuns: 3,
      settings: {
        preset: 'desktop',
        // Match the engine's own approach: median of multiple runs reduces variance.
        skipAudits: ['uses-http2'],
      },
    },
    assert: {
      // Median of the 3 runs is compared against these budgets.
      assertions: {
        'categories:performance': ['error', { minScore: 0.85, aggregationMethod: 'median-run' }],
        'categories:accessibility': ['error', { minScore: 0.95, aggregationMethod: 'median-run' }],
        'categories:best-practices': ['error', { minScore: 0.95, aggregationMethod: 'median-run' }],
        'categories:seo': ['error', { minScore: 0.95, aggregationMethod: 'median-run' }],
        // Core Web Vitals lab budgets (INP is a field metric; TBT is its lab proxy).
        'largest-contentful-paint': ['warn', { maxNumericValue: 2500, aggregationMethod: 'median-run' }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.1, aggregationMethod: 'median-run' }],
        'total-blocking-time': ['warn', { maxNumericValue: 300, aggregationMethod: 'median-run' }],
        'first-contentful-paint': ['warn', { maxNumericValue: 1800, aggregationMethod: 'median-run' }],
      },
    },
    upload: {
      // Store reports as CI artifacts; switch to LHCI server / temporary-public-storage as needed.
      target: 'filesystem',
      outputDir: './.lighthouseci',
    },
  },
};
