# Launch readiness — v11

Status snapshot for the v11 pre-launch hardening. Last updated **2026-06-29**.

Legend: ✅ done · 🟡 partial · ⏳ deferred (with reason + target).

---

## ✅ Done (code-side, this milestone)

| Item | Where |
|------|-------|
| Single source of truth for engine config | `src/lib/evidence-labels.ts` (`ENGINE_CONFIG`) |
| Site-wide count unification → **18 verified signals** | `pages/*`, `components/**`, `.well-known` feed |
| FID → INP everywhere (marketing + demo) | `DemoModal`, `AiFeaturesSection`, `pricing`, `about`, … |
| Guard test pins counts + bans FID/stale config | `src/lib/__tests__/source-count-canonical.test.ts` |
| SSR fallback for `/transparency` (no infinite spinner) | `entry-server.tsx`, `ssr-data-context.tsx`, `server/lib/self-audit-data.ts` |
| Honest PSI comparison copy (no "matches within ±5" promise) | `LiveProofSection`, `audit-results` → `PSI_COMPARISON.variancePhrase` |
| Playwright E2E suite + Lighthouse budgets + CI launch gate | `tests/e2e/`, `lighthouserc.cjs`, `.github/workflows/ci.yml` |
| Additive post-hydration axe-core scaffold (guarded) | `src/lib/providers/axe-headless.ts` |
| PSI variance benchmark harness (scaffold) | `scripts/benchmark-psi.mjs` |

---

## ⏳ Deferred — with reasons and targets

### 1. TLS 1.3 / HSTS via Cloudflare — ⏳ infra, not code
- **Why deferred:** these are edge/CDN configuration (Cloudflare SSL/TLS mode
  "Full (strict)", min TLS 1.3, HSTS with preload), not application code. They
  must be set on the production zone and verified against the live domain.
- **Target:** during DNS cutover to Cloudflare, before public announcement.
- **Verify:** `curl -sI https://scanoraai.com | grep -i strict-transport-security`
  and an SSL Labs run (see #2).

### 2. Live SSL Labs / Mozilla Observatory grades — ⏳ requires live host
- **Why deferred:** both grade the *deployed* origin over the network; they
  can't be produced in an offline build sandbox. The audit engine already
  consumes them per-scan; this item is about publishing **our own** grades on
  `/transparency` as part of the self-audit.
- **Target:** first scheduled self-audit after the Cloudflare cutover.
- **Verify:** SSL Labs A/A+, Observatory A or better; surface in the self-audit JSON.

### 3. CI green on a real runner — 🟡 authored, not yet executed
- **Why partial:** the suite, budgets, and workflow are authored, but the build
  sandbox has no npm registry / browser, so nothing was executed here. The
  workflow uses `npm install` (not `npm ci`) for the first run because the
  lockfile could not be regenerated offline.
- **Target:** first push to GitHub. Commit the regenerated `package-lock.json`,
  then flip the install step to `npm ci`.
- **Risk:** pre-existing lint/type errors and a few E2E selectors may surface on
  the first run and need fixing; declared toolchain versions may need reconciliation.

### 4. 50-site PSI benchmark → tighten the variance claim — 🟡 harness ready
- **Why partial:** `scripts/benchmark-psi.mjs` is written but requires network +
  a PSI API key, so it hasn't been run. The corpus currently has 10 sites; the
  launch benchmark should expand toward 50.
- **Target:** run on a networked CI job; publish the measured mean/p95 |median −
  single-run| delta and update `PSI_COMPARISON.variancePhrase` with the real
  number. Until then we make **no** numeric "±N points" promise.
- **Note:** descriptive mentions of Lighthouse's inherent "~±5 points between
  runs" variance remain on `/methodology` and `/transparency`; validate or
  revise them against the benchmark output.

### 5. Real-browser axe-core at runtime — 🟡 scaffold only
- **Why partial:** `axe-headless.ts` adds a guarded post-hydration Chromium pass
  but is **inert by default** (`SCANORA_AXE_HEADLESS=1` + Playwright/Chromium
  required) and is not yet wired into the score. Running headless Chromium per
  audit needs capacity planning in the audit worker (memory, concurrency,
  timeouts) and a browser in the runtime image.
- **Target:** enable behind the flag in staging, measure latency/cost, then wire
  the supplementary signals into the accessibility score with a separate
  "post-hydration" evidence label.
- **Guarantee:** the static jsdom axe path is never removed; the headless pass
  can only ever ADD findings.

---

## Claims softened / to keep honest

- ❌ "Scores will match pagespeed.web.dev within ±5 points" → ✅ replaced with
  the honest median-of-5 + variance-drivers phrasing (`PSI_COMPARISON`).
- 🟡 Remaining descriptive "±5 points between runs" wording on `/methodology`,
  `/transparency`, and `TrustProfessionalsSection` is a description of
  Lighthouse's known variance, not a promise — confirm against the #4 benchmark
  and revise if the data disagrees.
