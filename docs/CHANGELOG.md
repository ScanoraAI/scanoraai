# Changelog

All notable, user-facing changes to ScanoraAI. Dates are ISO (YYYY-MM-DD).
This file is the canonical public changelog; the `/methodology` page mirrors
the highlights for site visitors.

## [v11] — 2026-06-29 — Pre-launch credibility hardening

A truthfulness + reliability pass ahead of public launch. No features were
removed; several claims were made more precise and the engine config was
centralised into a single source of truth.

### Engine configuration — single source of truth
- Added a canonical engine-config block in `src/lib/evidence-labels.ts`
  (`ENGINE_VERSION`, signal/source counts, `CORE_WEB_VITALS`, `AUDIT_TIMING`,
  `PSI_COMPARISON`, `PRICING`, `ENGINE_CONFIG`). Every page now imports these
  instead of hard-coding numbers, so counts/timings/prices/version can never
  drift again. A guard test fails CI if banned literals reappear.

### Source / signal count — unified framing
- Resolved long-standing drift ("23 sources", "11 evidence sources",
  "8 in-process probes", "28 checks") to one canonical framing site-wide:
  **18 verified signals = 15 verified data sources (10 third-party APIs +
  5 in-house parsers) + 3 in-process probes.**
- Nothing was dropped: the additional security/quality probes (CDN detection,
  cookie-security audit, broken-link sampling, exposed-file detection,
  mixed-content detection) still run on every scan and appear in the report —
  they now fold into the signals they inform rather than being counted as
  independent evidence sources (they were overstating evidence independence).
- `/methodology`, `/about`, `/pricing`, the homepage, `components/home/*`, the
  FAQ, comparison tables, and the machine-readable
  `/.well-known/audit-methodology` feed were all updated to agree.

### Core Web Vitals — FID → INP
- Removed the deprecated **FID** metric from all marketing/proof surfaces and
  the demo (Google replaced FID with INP in March 2024). Accurate historical
  references (e.g. "INP replaced FID") are retained.

### Transparency page — server-rendered self-audit (no infinite spinner)
- `/transparency` now renders its self-audit scores **server-side**, so a
  direct or JS-disabled load shows real scores — or an honest "first self-audit
  pending" / "last run failed on {date}, retrying" state — instead of a
  perpetual "Loading…" spinner. The public `/api/transparency` JSON URL and
  shape are unchanged. The SSR path and the API now share one resolver so they
  can never disagree.

### Honest PSI comparison
- Softened "your score will match pagespeed.web.dev within ±5 points" promises
  to the honest `PSI_COMPARISON.variancePhrase`: we report the median of 5
  Lighthouse runs and a single PSI run can differ due to device profile, CrUX
  field-data availability, and run-to-run variance. A benchmark harness
  (`scripts/benchmark-psi.mjs`) was added to measure the real variance window.

### Quality gates (CI)
- Added a Playwright E2E suite (`tests/e2e/`), Lighthouse CI score budgets
  (`lighthouserc.cjs`), and a launch-gate GitHub Actions workflow
  (`.github/workflows/ci.yml`): typecheck → lint → unit tests → build
  (client + SSR) → Playwright → Lighthouse CI. Re-declared the dev toolchain
  the prebuilt-dist deploy had stripped so these scripts run from a clean
  install.

### Engine-depth scaffolds (not yet wired into scoring)
- Added an additive, guarded **post-hydration headless-Chromium axe-core** path
  (`src/lib/providers/axe-headless.ts`) that supplements — never replaces — the
  existing static jsdom axe pass. It no-ops unless `SCANORA_AXE_HEADLESS=1` and
  Chromium is available.
- Added the PSI variance benchmark harness (requires network + a PSI key).

See `docs/LAUNCH-READINESS-v11.md` for what is done vs deferred, with reasons.
