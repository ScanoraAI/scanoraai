# End-to-end tests (Playwright)

Launch-gate browser tests that exercise the **built SSR server**
(`dist/server.bundle.mjs`) over HTTP — the same artifact production runs.

## Coverage

| Spec | What it guards |
|------|----------------|
| `homepage-audit.spec.ts` | paste-URL → real audit report; empty-submit doesn't break |
| `forms.spec.ts` | contact form, newsletter signup, "email me when done" capture |
| `interactions.spec.ts` | FAQ accordions, demo buttons, pricing tiers/toggle, mobile nav |
| `verify-and-export.spec.ts` | every "Verify" deep-link resolves (no dead links); PDF export |
| `honest-failure.spec.ts` | a failing/unreachable audit shows an honest failure — **never a fabricated score** |
| `routes-smoke.spec.ts` | every public route SSRs 200 + real content; `/transparency` is never a stuck spinner |

## Running

```bash
npm ci                                   # or: npm install (first run)
npm rebuild esbuild                      # .npmrc has ignore-scripts=true
npx playwright install --with-deps chromium
npm run build:client && npm run build:server
npm run test:e2e                         # boots dist/server.bundle.mjs on :3000
```

`npm run test:e2e:ui` opens the Playwright UI runner.

## Important

These specs were **authored offline and have not been executed** (the build
sandbox has no browser and no npm registry). Run them on CI or locally first;
a few selectors rely on visible text / placeholders / ARIA roles and may need
small adjustments against the live DOM. Adding `data-testid` hooks to the hero
audit form, newsletter, contact, and PDF-export controls would make them rock
solid — noted inline in `helpers.ts`.
