import express, { type NextFunction, type Request, type Response } from "express";
import { fileURLToPath } from "node:url";
import { dirname, extname, join } from "node:path";
import { readFileSync, existsSync } from "node:fs";
import { getSecret } from "@/lib/secrets";
import { startRateLimitCleanup } from "./lib/rate-limiter.js";
import { getServerLocation } from "./lib/server-location.js";
import { cleanupExpiredAudits, scrubRawPayloads } from "./audit-store.js";

// <api-imports>
import analytics_post_1 from "./api/analytics/POST";
import audit_get_2 from "./api/audit/GET";
import audit_post_3 from "./api/audit/POST";
import audit_raw_get_4 from "./api/audit/raw/GET";
import site_audit_post from "./api/site-audit/POST";
import { getJobStatus as site_audit_status_get } from "./api/site-audit/POST";
import report_id_get from "./api/report/[id]/GET";
import audit_diff_get from "./api/audit-diff/GET";
import competitor_benchmark_post from "./api/competitor-benchmark/POST";
import auth_action_get_5 from "./api/auth/[action]/GET";
import auth_action_post_6 from "./api/auth/[action]/POST";
import auth_action_detail_get_7 from "./api/auth/[action]/[detail]/GET";
import auth_action_detail_post_8 from "./api/auth/[action]/[detail]/POST";
import chat_post_9 from "./api/chat/POST";
import chat_audit_post_10 from "./api/chat/audit/POST";
import contact_post_11 from "./api/contact/POST";
import health_get_12 from "./api/health/GET";
import lighthouse_status_get_13 from "./api/lighthouse-status/GET";
import newsletter_subscribe_post_14 from "./api/newsletter/subscribe/POST";
import notify_when_done_post_15 from "./api/notify-when-done/POST";
import rebuild_request_post_16 from "./api/rebuild-request/POST";
import scan_post_17 from "./api/scan/POST";
import razorpay_create_order_post from "./api/razorpay/create-order/POST";
import razorpay_verify_payment_post from "./api/razorpay/verify-payment/POST";

import transparency_get_21 from "./api/transparency/GET";
import transparency_full_get from "./api/transparency/full/GET";
import transparency_refresh_post_22 from "./api/transparency/refresh/POST";
// Fulfillment workflow
import razorpay_webhook_post from "./api/webhooks/razorpay/POST";
import unlock_get from "./api/unlock/GET";
import credentials_post from "./api/credentials/POST";
import my_orders_get from "./api/my/orders/GET";
import my_profile_get from "./api/my/profile/GET";
import my_profile_patch from "./api/my/profile/PATCH";
import my_profile_delete from "./api/my/profile/DELETE";
import my_audits_get from "./api/my/audits/GET";
import schedules_get from "./api/schedules/GET";
import schedules_post from "./api/schedules/POST";
import schedules_delete from "./api/schedules/id/DELETE";
import my_sessions_get from "./api/my/sessions/GET";
import my_sessions_delete from "./api/my/sessions/[sessionId]/DELETE";
import admin_orders_get from "./api/admin/orders/GET";
import admin_orders_credentials_get from "./api/admin/orders/[orderId]/credentials/GET";
import admin_orders_credentials_audit_post from "./api/admin/orders/[orderId]/credentials/audit/POST";
import admin_orders_status_patch from "./api/admin/orders/[orderId]/status/PATCH";
import admin_orders_notes_patch from "./api/admin/orders/[orderId]/notes/PATCH";
import admin_orders_priority_patch from "./api/admin/orders/[orderId]/priority/PATCH";
import admin_orders_bulk_status_post from "./api/admin/orders/bulk-status/POST";
import admin_users_get from "./api/admin/users/GET";
import admin_users_post from "./api/admin/users/POST";
import admin_users_role_patch from "./api/admin/users/[userId]/role/PATCH";
import admin_dashboard_get from "./api/admin/dashboard/GET";
import admin_subscribers_get from "./api/admin/subscribers/GET";
import admin_database_get from "./api/admin/database/GET";
import admin_database_cleanup_post from "./api/admin/database/cleanup/POST";
import admin_users_delete from "./api/admin/users/[userId]/DELETE";
import admin_audit_log_get from "./api/admin/audit-log/GET";
import my_password_post from "./api/my/password/POST";
import welcome_email_post from "./api/welcome-email/POST";
import report_email_post from "./api/report/email/POST";
import stats_audits_get from "./api/stats/audits/GET";
import badge_get from "./api/badge/GET";
import og_get from "./api/og/GET";
import well_known_methodology_get from "./api/well-known/audit-methodology/GET";
import unsubscribe_get from "./api/unsubscribe/GET";
import leads_post from "./api/leads/POST";
import dns_check_post from "./api/dns-check/POST";
import ssl_check_post from "./api/ssl-check/POST";
// </api-imports>

import { seoRoutes } from "../lib/seo-routes";

function normalizeCommerceApiBaseUrlEnv() {
	if (process.env.GODADDY_API_BASE_URL) return;
	const hostOnly = process.env.VITE_GODADDY_API_HOST;
	if (!hostOnly) return;
	const normalizedHost = hostOnly.replace(/^https?:\/\//, "").trim();
	if (!normalizedHost) return;
	process.env.GODADDY_API_BASE_URL = `https://${normalizedHost}`;
}

normalizeCommerceApiBaseUrlEnv();

const app = express();

// Honour x-forwarded-* from the load balancer so req.protocol/req.hostname
// reflect the public-facing values. Express-maintained parsing respects the
// existing trust-proxy config; direct header reads would let a client spoof
// the sitemap origin in robots.txt.
// Do not advertise the framework stack.
app.disable("x-powered-by");

// One reverse proxy (Apache/Passenger) sits in front of the app. Trusting
// every hop would let a client spoof X-Forwarded-For and escape per-IP limits.
app.set("trust proxy", 1);

// Razorpay webhooks must keep their raw bytes: the HMAC is computed over the
// exact payload Razorpay sent. This parser has to run BEFORE the global JSON
// parser below, otherwise the body is already parsed and the signature check
// hashes "[object Object]" and fails on every delivery.
app.use("/api/webhooks/razorpay", express.raw({ type: "application/json" }));

// Body size limits — protect against JSON-bomb DoS.
// 100kb is generous for our largest payload (audit chat with full context ~30kb).
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Content-Security-Policy.
//
// Goals:
//   1. Block injected inline scripts (the dominant XSS payload vector).
//   2. Allow Razorpay Checkout.js (script + iframe + form action).
//   3. Allow Google PageSpeed image previews and Razorpay logo assets.
//   4. Allow self-origin XHR/fetch + Razorpay API for /api/razorpay/* calls
//      that originate from the browser.
//
// Why 'unsafe-inline' for style-src:
//   shadcn/Tailwind injects inline <style> blocks via CSS-in-JS at runtime;
//   removing 'unsafe-inline' here would break the design system. Inline
//   *script* is still blocked, which is the high-value rule.
//
// Why no 'unsafe-inline' for script-src:
//   Vite SSR emits the React app as an external bundle — there are no
//   inline <script> tags in the rendered HTML. Razorpay's checkout.js
//   loads from their CDN and is allowlisted explicitly.
const CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'sha256-Iv6OMWdE4Ppec81QpQ0DKqaPJbReiK2Y6TP8XMtJhT8=' https://checkout.razorpay.com https://*.razorpay.com https://img1.wsimg.com https://pagead2.googlesyndication.com https://partner.googleadservices.com https://tpc.googlesyndication.com https://ep2.adtrafficquality.google https://www.googletagservices.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com https://*.razorpay.com https://www.googleapis.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://adservice.google.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://csi.gstatic.com",
  "frame-src 'self' https://api.razorpay.com https://*.razorpay.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://ep2.adtrafficquality.google https://www.google.com",
  "form-action 'self' https://api.razorpay.com",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
  // Reporting stays on; the policy itself stays enforcing (not report-only).
  "report-uri /api/csp-report",
].join('; ');

// Security headers
app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Content-Security-Policy', CSP_DIRECTIVES);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()');
  // HSTS — only meaningful over HTTPS. The platform terminates TLS upstream;
  // browsers ignore this header on plain HTTP, so it's safe to always send.
  // `preload` opts into the HSTS preload list (https://hstspreload.org) so
  // browsers never make an unencrypted first request, even on first visit.
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  // Allow AdSense and payment popups while keeping opener isolation on same-origin.
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');

  // Block search-engine indexing on preview/draft hosts (*.airoapp.ai) and
  // staging/test subdomains (test.scanoraai.com, staging.scanoraai.com, dev.*).
  // Real production domains (scanoraai.com, app.scanoraai.com) won't match
  // and will be indexable.
  // X-Robots-Tag is honored by Google/Bing without needing JS to render meta tags.
  const host = (req.hostname || req.headers.host || '').toLowerCase();
  if (
    host.endsWith('.airoapp.ai') ||
    host === 'airoapp.ai' ||
    host.startsWith('test.') ||
    host.startsWith('staging.') ||
    host.startsWith('dev.')
  ) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  }

  next();
});

// JSON body-parser error handler — Express emits SyntaxError on malformed JSON
// and PayloadTooLargeError on bodies above the limit. Without this they fall
// through to the default Express error handler and produce ugly 500s.
app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, next: NextFunction) => {
  if (err && (err.type === 'entity.too.large')) {
    res.status(413).json({ error: 'Request body too large.' });
    return;
  }
  if (err && err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'Invalid JSON in request body.' });
    return;
  }
  next(err);
});

// Per-route rate limiting: /api/scan owns its own limiter
// (see src/server/api/scan/POST.ts). No global audit limiter is needed.

// Start periodic cleanup of expired rate-limit files
startRateLimitCleanup();

// ─── Expired-audit cleanup scheduler ─────────────────────────────────────────
// Free audits expire after 90 days; paid audits never expire (expires_at
// is NULL). The /api/report/:id endpoint already refuses to serve rows past
// their expiry, but without a cleanup job the audit_results table grows
// forever. Run cleanup once at startup (delayed 60s so we don't block
// boot on a slow DB) and then every 24 hours.
//
// Failures are logged and swallowed — the next interval tick will retry.
// We never want a cleanup error to crash the server.
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
async function runAuditCleanup(): Promise<void> {
  try {
    const deleted = await cleanupExpiredAudits();
    if (deleted > 0) {
      console.log(`[audit-store.cleanup] removed ${deleted} expired audit row(s)`);
    }
  } catch (err) {
    console.warn('[audit-store.cleanup.error]',
      err instanceof Error ? err.message : String(err));
  }
  // /privacy promises raw provider payloads are gone within 30 days. The row
  // and its report stay for the 90-day link window; only the raw payload is
  // blanked. Runs on the same schedule as the expiry sweep.
  try {
    const scrubbed = await scrubRawPayloads();
    if (scrubbed > 0) {
      console.log(`[audit-store.scrub] blanked raw payload on ${scrubbed} audit row(s) older than 30 days`);
    }
  } catch (err) {
    console.warn('[audit-store.scrub.error]',
      err instanceof Error ? err.message : String(err));
  }
}
if (process.env.NODE_ENV === 'production' || !!process.env.PORT) {
  setTimeout(() => {
    void runAuditCleanup();
    setInterval(() => { void runAuditCleanup(); }, ONE_DAY_MS).unref();
  }, 60_000).unref();
}

// ─── Scheduled audit runner ──────────────────────────────────────────────────
// Checks every hour for due scheduled audits and runs them, then emails results.
async function runDueScheduledAudits(): Promise<void> {
  try {
    const { db: dbInst } = await import('./db/client.js');
    const { scheduledAudits: tbl } = await import('./db/schema.js');
    const { lte, eq, and } = await import('drizzle-orm');
    const { sendEmail } = await import('./email.js');
    const { buildScheduledAuditEmail } = await import('./scheduled-audit-email.js');
    const { user } = await import('./db/schema.js');

    const now = new Date();
    const due = await dbInst
      .select()
      .from(tbl)
      .where(and(eq(tbl.active, true), lte(tbl.nextRunAt, now)))
      .limit(10); // process max 10 per tick to avoid overloading PSI

    for (const schedule of due) {
      try {
        // Fetch user email
        const [userRow] = await dbInst
          .select({ email: user.email })
          .from(user)
          .where(eq(user.id, schedule.userId))
          .limit(1);
        if (!userRow) continue;

        // Run the audit via internal HTTP
        const port = process.env.PORT;
        const base = port ? `http://127.0.0.1:${port}` : 'http://localhost:3000';
        const jobRes = await fetch(`${base}/api/audit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: schedule.url, _scheduledUserId: schedule.userId }),
          signal: AbortSignal.timeout(300_000),
        });
        if (!jobRes.ok) continue;
        const { jobId } = await jobRes.json() as { jobId?: string };
        if (!jobId) continue;

        // Poll for completion (max 5 min)
        let report: { overallScore?: number; signals?: Array<{ title: string; severity: string; category: string }> } | null = null;
        let auditId = '';
        for (let i = 0; i < 60; i++) {
          await new Promise(r => setTimeout(r, 5000));
          const pollRes = await fetch(`${base}/api/audit/${jobId}`);
          if (!pollRes.ok) continue;
          const data = await pollRes.json() as { status: string; result?: { scores?: { overall?: number }; signals?: unknown[]; id?: string }; id?: string };
          if (data.status === 'done' && data.result) {
            report = { overallScore: data.result.scores?.overall ?? undefined, signals: data.result.signals as Array<{ title: string; severity: string; category: string }> };
            auditId = (data.result.id as string) || (data.id as string) || jobId;
            break;
          }
          if (data.status === 'error') break;
        }

        if (!report?.overallScore) continue;

        // Calculate next run date
        const nextRun = new Date();
        if (schedule.frequency === 'weekly') nextRun.setDate(nextRun.getDate() + 7);
        else nextRun.setMonth(nextRun.getMonth() + 1);

        // Update schedule record
        await dbInst.update(tbl).set({
          lastRunAt:   now,
          nextRunAt:   nextRun,
          lastScore:   report.overallScore,
          lastAuditId: auditId,
        }).where(eq(tbl.id, schedule.id));

        // Send email
        const topIssues = (report.signals ?? [])
          .filter((s): s is { title: string; severity: 'Critical' | 'Medium' | 'Low'; category: string } =>
            s.severity === 'Critical' || s.severity === 'Medium' || s.severity === 'Low')
          .slice(0, 3);

        const { html, text, subject } = buildScheduledAuditEmail({
          to:         userRow.email,
          url:        schedule.url,
          frequency:  schedule.frequency as 'weekly' | 'monthly',
          score:      { current: report.overallScore, previous: schedule.lastScore ?? null },
          topIssues,
          reportUrl:  `https://scanoraai.com/report/${auditId}`,
          auditId,
        });

        await sendEmail({ to: userRow.email, subject, html, text });
        console.log(`[scheduled-audit] Sent report for ${schedule.url} to ${userRow.email}`);
      } catch (err) {
        console.warn(`[scheduled-audit] Failed for schedule ${schedule.id}:`, err instanceof Error ? err.message : String(err));
      }
    }
  } catch (err) {
    console.warn('[scheduled-audit.runner] Error:', err instanceof Error ? err.message : String(err));
  }
}

if (process.env.NODE_ENV === 'production' || !!process.env.PORT) {
  // Check for due scheduled audits every hour
  setInterval(() => { void runDueScheduledAudits(); }, 60 * 60 * 1000).unref();
}

// Warm the server-location cache at boot so the first audit doesn't pay
// the geolocation API latency. Failures are swallowed inside the helper —
// it falls back to "Unknown location" rather than blocking startup.
void getServerLocation();

// ─── Self-audit scheduler ─────────────────────────────────────────────────────
// Runs a fresh self-audit of scanoraai.com every 7 days so the transparency
// page always shows real data. Fires once at startup (if stale/missing) and
// then on a 7-day interval. Uses the same refresh endpoint logic internally.
// Only runs in production to avoid burning PSI quota during development.
const SELF_AUDIT_PATH_ENTRY = '/shared-storage/public/assets/self-audit.json';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

async function maybeRunSelfAudit(): Promise<void> {
  try {
    const { readFileSync, existsSync } = await import('fs');
    if (existsSync(SELF_AUDIT_PATH_ENTRY)) {
      const data = JSON.parse(readFileSync(SELF_AUDIT_PATH_ENTRY, 'utf-8')) as { scannedAt?: string };
      const age = Date.now() - new Date(data.scannedAt ?? 0).getTime();
      if (age < SEVEN_DAYS_MS) return; // fresh enough
    }
    // Trigger via internal fetch so the refresh handler owns all the logic.
    // Read from getSecret() — process.env is not populated for platform-managed
    // secrets here, only getSecret() resolves them.
    const secret = getSecret('TRANSPARENCY_REFRESH_SECRET');
    if (!secret) return; // secret not configured — skip silently
    // Build the loopback URL for the internal call. The platform sets PORT,
    // and 127.0.0.1 always resolves inside the container — much more reliable
    // than the public DNS name (which doesn't resolve until the custom domain
    // is attached) or PUBLIC_URL/SITE_URL (which the platform doesn't set).
    // Falls back to BETTER_AUTH_URL only if PORT is somehow missing.
    const port = process.env.PORT;
    const base = port
      ? `http://127.0.0.1:${port}`
      : (getSecret('BETTER_AUTH_URL') || 'http://localhost:3000');
    await fetch(`${base}/api/transparency/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-refresh-secret': String(secret) },
      body: JSON.stringify({}),
      signal: AbortSignal.timeout(60_000),
    });
    console.log('self-audit.scheduler: refresh triggered');
  } catch (err) {
    // Non-fatal — transparency page falls back to placeholder
    console.warn('self-audit.scheduler: skipped —', err instanceof Error ? err.message : String(err));
  }
}

if (process.env.NODE_ENV === 'production' || !!process.env.PORT) {
  // Delay first run by 30s to let the server fully start before making outbound calls
  setTimeout(() => {
    void maybeRunSelfAudit();
    setInterval(() => { void maybeRunSelfAudit(); }, SEVEN_DAYS_MS).unref();
  }, 30_000).unref();
}

// <api-registrations>
app.post("/api/analytics", analytics_post_1);
app.get("/api/audit/:id", audit_get_2);
app.post("/api/audit", audit_post_3);
app.get("/api/audit/:id/raw", audit_raw_get_4);
app.post("/api/site-audit", site_audit_post);
app.get("/api/site-audit/:jobId", site_audit_status_get);
app.get("/api/report/:id", report_id_get);
app.post("/api/report/email", report_email_post);
app.get("/api/stats/audits", stats_audits_get);
app.get("/api/badge", badge_get);
app.get("/api/og", og_get);
app.get("/api/audit-diff", audit_diff_get);
app.post("/api/competitor-benchmark", competitor_benchmark_post);
app.get("/api/auth/:action", auth_action_get_5);
app.post("/api/auth/:action", auth_action_post_6);
app.get("/api/auth/:action/:detail", auth_action_detail_get_7);
app.post("/api/auth/:action/:detail", auth_action_detail_post_8);
app.post("/api/chat", chat_post_9);
app.post("/api/chat/audit", chat_audit_post_10);
app.post("/api/contact", contact_post_11);
// Tarball download — must be before any auth/SSR catch-all
app.get("/dl/deploy.tar.gz", (_req: Request, res: Response) => {
  const candidates = [
    "/app/scanoraai-deploy.tar.gz",
    join(__dirname, "../../scanoraai-deploy.tar.gz"),
  ];
  const tarPath = candidates.find(p => existsSync(p));
  if (!tarPath) {
    res.status(404).send("Tarball not found.");
    return;
  }
  res.setHeader("Content-Disposition", "attachment; filename=scanoraai-deploy.tar.gz");
  res.setHeader("Content-Type", "application/gzip");
  res.sendFile(tarPath);
});

// Single-hop canonical redirect: http -> https and www -> apex, in one hop.
// Only fires when the proxy positively says the request came in over http, so
// a missing X-Forwarded-Proto can never cause a redirect loop.
app.use((req, res, next) => {
  const host = String(req.headers.host ?? "").toLowerCase();
  const proto = String(req.headers["x-forwarded-proto"] ?? "").split(",")[0]?.trim().toLowerCase();
  const isWww = host.startsWith("www.");
  if (proto !== "http" && !isWww) return next();
  const apexHost = isWww ? host.slice(4) : host;
  res.redirect(301, `https://${apexHost}${req.originalUrl || req.url}`);
});

// CSP violation reports (report-uri). Logged and capped, never stored.
app.post("/api/csp-report", (req, res) => {
  try {
    const body = JSON.stringify(req.body ?? {});
    console.error(JSON.stringify({ event: "csp.report", report: body.slice(0, 2000) }));
  } catch {
    /* ignore */
  }
  res.status(204).end();
});

app.get("/api/health", health_get_12);
app.get("/api/unlock", unlock_get);
app.get("/api/lighthouse-status", lighthouse_status_get_13);
app.post("/api/newsletter/subscribe", newsletter_subscribe_post_14);
app.post("/api/notify-when-done", notify_when_done_post_15);
app.post("/api/rebuild-request", rebuild_request_post_16);
app.post("/api/scan", scan_post_17);
app.post("/api/razorpay/create-order", razorpay_create_order_post);
app.post("/api/razorpay/verify-payment", razorpay_verify_payment_post);
app.get("/api/transparency", transparency_get_21);
app.get("/api/transparency/full", transparency_full_get);
app.post("/api/transparency/refresh", transparency_refresh_post_22);
// Fulfillment workflow
// Razorpay webhook — raw body required for signature verification.
app.post("/api/webhooks/razorpay", razorpay_webhook_post);
app.post("/api/credentials", credentials_post);
app.get("/api/my/orders", my_orders_get);
app.get("/api/my/profile", my_profile_get);
app.patch("/api/my/profile", my_profile_patch);
app.delete("/api/my/profile", my_profile_delete);
app.get("/api/my/audits", my_audits_get);
app.get("/api/schedules", schedules_get);
app.post("/api/schedules", schedules_post);
app.delete("/api/schedules/:id", schedules_delete);
app.get("/api/my/sessions", my_sessions_get);
app.delete("/api/my/sessions/:sessionId", my_sessions_delete);
// Admin orders panel (requires admin session)
app.get("/api/admin/orders", admin_orders_get);
app.get("/api/admin/orders/:orderId/credentials", admin_orders_credentials_get);
app.post("/api/admin/orders/:orderId/credentials/audit", admin_orders_credentials_audit_post);
app.patch("/api/admin/orders/:orderId/status", admin_orders_status_patch);
app.patch("/api/admin/orders/:orderId/notes", admin_orders_notes_patch);
app.patch("/api/admin/orders/:orderId/priority", admin_orders_priority_patch);
app.post("/api/admin/orders/bulk-status", admin_orders_bulk_status_post);
// Admin user management
app.get("/api/admin/users", admin_users_get);
app.post("/api/admin/users", admin_users_post);
app.patch("/api/admin/users/:userId/role", admin_users_role_patch);
app.get("/api/admin/subscribers", admin_subscribers_get);
app.get("/api/admin/dashboard", admin_dashboard_get);
app.get("/api/admin/database", admin_database_get);
app.post("/api/admin/database/cleanup", admin_database_cleanup_post);
app.delete("/api/admin/users/:userId", admin_users_delete);
app.get("/api/admin/audit-log", admin_audit_log_get);
app.post("/api/my/password", my_password_post);
app.post("/api/welcome-email", welcome_email_post);
app.get("/api/unsubscribe", unsubscribe_get);
app.post("/api/leads", leads_post);
app.post("/api/dns-check", dns_check_post);
app.post("/api/ssl-check", ssl_check_post);
// </api-registrations>

// Error middleware must be registered AFTER the routes it protects; Express
// only passes errors to middleware defined later in the stack.
app.use("/api", (err: unknown, req: Request, res: Response, _next: NextFunction) => {
	// Always respond JSON on /api so clients parsing response.json() don't
	// receive Express's default HTML error page for non-Error throws.
	console.error("ssr.api.error", {
		url: req.url,
		error: err instanceof Error ? err.stack : String(err),
	});
	res.status(500).json({ error: "Internal server error" });
});

function baseUrl(req: Request): string {
	// Prefer explicit env var (set PUBLIC_URL=https://scanoraai.com in .env on cPanel).
	const env = process.env.PUBLIC_URL || process.env.SITE_URL;
	if (env) return env.replace(/\/+$/, "");
	// In production without PUBLIC_URL, fall back to the canonical domain so
	// sitemap.xml and robots.txt never emit raw IP or internal hostnames.
	if (process.env.NODE_ENV === "production") return "https://scanoraai.com";
	return `${req.protocol}://${req.hostname}`;
}

function escapeXml(s: string): string {
	return s.replace(/[&<>"']/g, (c) =>
		({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!,
	);
}

const SCANORA_ADSENSE_TAG = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6655342237063251" crossorigin="anonymous"></script>';
// Limit advertising to public editorial/content pages, never arbitrary routes.
const SCANORA_AD_ELIGIBLE_ROUTES = new Set([
	'/', '/blog', ...seoRoutes.filter(({ path }) => path.startsWith('/blog/')).map(({ path }) => path),
	'/methodology', '/sample-audit', '/examples', '/benchmark', '/reliability', '/transparency',
]);

function shouldInjectScanoraAds(pathname: string): boolean {
	const clean = ((pathname || '/').split('?')[0] ?? '/').replace(/\/+$/, '') || '/';
	return SCANORA_AD_ELIGIBLE_ROUTES.has(clean);
}

app.get("/ads.txt", (_req, res) => {
	res.type("text/plain; charset=utf-8").set("Cache-Control", "public, max-age=3600").send("google.com, pub-6655342237063251, DIRECT, f08c47fec0942fa0\n");
});

app.get("/robots.txt", (req, res) => {
	const base = baseUrl(req);
	const disallowBlock = [
		"Disallow: /audit-results",
		"Disallow: /dashboard",
		"Disallow: /report",
		"Disallow: /internal/",
		"Disallow: /demo-debug/",
		"Disallow: /api/",
		"Disallow: /credentials",
		"Disallow: /login",
		"Disallow: /signup",
		"Disallow: /my-orders",
		"Disallow: /profile",
		"Disallow: /admin",
		"Disallow: /cart",
		"Disallow: /checkout",
		"Disallow: /forgot-password",
		"Disallow: /reset-password",
	];
	const aiBots = [
		"GPTBot",
		"OAI-SearchBot",
		"ChatGPT-User",
		"PerplexityBot",
		"Claude-SearchBot",
		"ClaudeBot",
		"Google-Extended",
		"Applebot-Extended",
	];
	const body = [
		"User-agent: *",
		...disallowBlock,
		"",
		"# Allow AI search & citation engines for public pages",
		...aiBots.flatMap((bot) => [`User-agent: ${bot}`, ...disallowBlock, ""]),
		"",
		`Sitemap: ${base}/sitemap.xml`,
		`# LLMs context: ${base}/llms.txt`,
		"",
	].join("\n");
	res.type("text/plain").set("Cache-Control", "public, max-age=86400").send(body);
});

app.get(["/llms.txt", "/llms-full.txt"], (req, res) => {
	const base = baseUrl(req);
	const content = [
		"# ScanoraAI — AI Website Audit, Core Web Vitals & Infrastructure Intelligence",
		"",
		`> ScanoraAI (${base}) is a real-time website audit, SEO, Core Web Vitals (LCP, INP, CLS, FCP, TTFB), accessibility, and DNS/SSL diagnostics platform.`,
		"",
		"## Core Engine & Honesty Contract",
		"- 18 counted audit signals from 15 verified data sources (Google Lighthouse 5-run median, CrUX real-user field data, Deque axe-core WCAG 2.1 AA, Mozilla Observatory, SSL Labs, TLS cert inspection, DNS DoH, Google Safe Browsing, W3C HTML Validator, Website Carbon, Robots/Sitemap, Schema.org, Content-SEO, Image Audit, Wappalyzer).",
		"- Zero fabricated or simulated audit scores; unavailable third-party sources are disclosed transparently.",
		"- Uses Interaction to Next Paint (INP) for responsiveness.",
		"",
		"## Free Public Tools",
		`- [Website Audit & Fix Plan](${base}/)`,
		`- [Global DNS Propagation & DNS History Checker (7 resolvers + RDAP/WHOIS + Subdomains + SSL Cert History)](${base}/dns-check)`,
		`- [SSL Certificate & HTTP Security Header Grader](${base}/ssl-check)`,
		`- [Side-by-Side Website Comparison](${base}/audit-compare)`,
		"",
		"## Pricing (Self-Serve Razorpay Ladder)",
		"- Free Audit ($0): 5-run PSI/Lighthouse score, 4 category gauges (SEO, Performance, UX, Design), Top 3 Recommended Fixes.",
		"- Full Fix Plan + PDF Report ($9 / ₹699 one-time): Unlocks all ranked fixes, copy-paste code snippets, Raw JSON/PSI export, and client-ready PDF report.",
		"- Weekly Score Shield ($29/mo / ₹2,499/mo): Automated weekly re-audits, regression alerts, and unlimited client-ready PDF reports.",
		"- Site Optimization ($499 one-time): Done-for-you implementation of top SEO, performance, and UX fixes.",
		"",
		"## Documentation & Transparency",
		`- [Methodology](${base}/methodology)`,
		`- [Live Self-Audit & Transparency](${base}/transparency)`,
		`- [Engine Calibration Benchmark](${base}/benchmark)`,
		`- [Reliability & Quotas](${base}/reliability)`,
		`- [Pricing](${base}/pricing)`,
		`- [Blog](${base}/blog)`,
		`- [Guide — What Are Core Web Vitals (2026)](${base}/blog/what-is-core-web-vitals)`,
		`- [Guide — How to Improve LCP Score](${base}/blog/improve-lcp-score)`,
		`- [Guide — Technical SEO Audit Checklist](${base}/blog/seo-audit-checklist)`,
		`- [Guide — How Page Speed Affects Conversion](${base}/blog/page-speed-affects-conversion)`,
		`- [Dated self-audit proof](${base}/examples)`,
		`- [Sample audit report (a real audit of our own site, published as-is)](${base}/sample-audit)`,
		`- [Changelog (what shipped, with the pull request behind it)](${base}/changelog)`,
		`- [About (solo-built in India)](${base}/about)`,
		`- [Contact](${base}/contact)`,
		"",
		"## FAQ",
		"- Is the audit free? Yes. No signup and no card for the free audit with Top 3 fixes.",
		"- Is it a real audit? Yes. Live Lighthouse/PageSpeed runs plus 18 verified signals; unavailable sources are disclosed, scores are not fabricated.",
		"- How long does it take? Typically 30 seconds to a few minutes depending on site complexity.",
		"- Do I need coding knowledge? No. Fixes include plain-English explanations and copy-paste code; done-for-you is optional.",
		"- Who builds ScanoraAI? It is solo-built and operated in India; support is via the contact page.",
		"",
	].join("\n");
	res.type("text/plain; charset=utf-8").set("Cache-Control", "public, max-age=86400").send(content);
});

app.get("/sitemap.xml", (req, res) => {
	const base = baseUrl(req);
	const urls = seoRoutes
		.filter((r) => typeof r.path === "string" && r.path.startsWith("/"))
		.map((r) => {
			const loc = `${base}${r.path}`;
			const parts = [`    <loc>${escapeXml(loc)}</loc>`];
			if (r.lastmod) parts.push(`    <lastmod>${escapeXml(r.lastmod)}</lastmod>`);
			return `  <url>\n${parts.join("\n")}\n  </url>`;
		})
		.join("\n");
	const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
	res.type("application/xml").set("Cache-Control", "public, max-age=3600").send(body);
});

// 301 redirect: /sample-report → /self-audit
//
// The page was renamed in May 2026 to better reflect what it is — an audit of
// scanoraai.com by ScanoraAI itself, not a fictional template. Permanent 301
// preserves any inbound backlinks and SEO equity from the old URL. Must run
// before the SSR catch-all so the redirect fires for both real navigations
// and crawler hits.
app.get("/sample-report", (_req, res) => {
	res.redirect(301, "/self-audit");
});

// /.well-known/audit-methodology.json — machine-readable methodology document.
// Referenced from /methodology page. Must be registered before the SSR catch-all.
app.get("/.well-known/audit-methodology.json", well_known_methodology_get);

// ─── Social crawler OG tags for shared reports ───────────────────────────────
// Social platforms (Twitter, LinkedIn, Facebook, Telegram) fetch the URL with
// their own bot user-agent to extract OG meta tags. Our /report/:id page loads
// data client-side (shows "Loading..." during SSR), so bots see no OG tags.
// This middleware intercepts bot requests to /report/:id, fetches the report
// data from the audit store, and serves a minimal HTML with proper OG tags +
// a redirect so humans still get the full page.
const SOCIAL_BOT_RE = /Twitterbot|facebookexternalhit|LinkedInBot|Slackbot|TelegramBot|Discordbot|WhatsApp/i;
app.get("/report/:id", async (req: Request, res: Response, next: NextFunction) => {
	const ua = req.headers["user-agent"] ?? "";
	if (!SOCIAL_BOT_RE.test(ua)) return next(); // not a bot → render SPA normally

	try {
		// Inline the same fetch the client would make
		const port = process.env.PORT || "3000";
		const apiRes = await fetch(`http://127.0.0.1:${port}/api/report/${req.params.id}`, {
			signal: AbortSignal.timeout(5_000),
		});
		if (!apiRes.ok) return next(); // fallback to normal SSR

		const data = await apiRes.json() as {
			url?: string;
			report?: { scores?: { overall?: number }; metrics?: { criticalCount?: number }; domain?: string };
		};
		const report = data.report;
		const score = report?.scores?.overall ?? null;
		const domain = report?.domain ?? data.url ?? "";
		const displayDomain = domain.replace(/^https?:\/\//, "").replace(/\/$/, "");
		const title = score !== null
			? `${displayDomain} scored ${score}/100 — ScanoraAI Audit`
			: `Audit Report: ${displayDomain} — ScanoraAI`;
		const desc = score !== null
			? `AI-powered audit of ${displayDomain}. Score: ${score}/100. ${report?.metrics?.criticalCount ?? 0} critical issues found. Run yours free.`
			: `AI-powered website audit for ${displayDomain}. Run your own free audit at scanoraai.com.`;
		const base = baseUrl(req);
		const ogImage = `${base}/api/og?score=${score ?? ""}&url=${encodeURIComponent(displayDomain)}&title=${encodeURIComponent(title.slice(0, 80))}`;
		const canonical = `${base}/report/${req.params.id}`;

		// Serve minimal HTML with OG tags — bots don't execute JS anyway
		res.set("Content-Type", "text/html; charset=utf-8").set("Cache-Control", "public, max-age=300").send(`<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8"/>
<title>${title}</title>
<meta name="description" content="${desc}"/>
<meta property="og:type" content="website"/>
<meta property="og:title" content="${title}"/>
<meta property="og:description" content="${desc}"/>
<meta property="og:image" content="${ogImage}"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:url" content="${canonical}"/>
<meta property="og:site_name" content="ScanoraAI"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${title}"/>
<meta name="twitter:description" content="${desc}"/>
<meta name="twitter:image" content="${ogImage}"/>
<meta name="robots" content="noindex"/>
<meta http-equiv="refresh" content="0;url=${canonical}"/>
</head><body><p>Redirecting to <a href="${canonical}">${title}</a>…</p></body></html>`);
	} catch {
		next(); // on any failure, fall through to normal SSR
	}
});

// NOTE: Do NOT use `import.meta.env.PROD` here. Vite replaces that constant
// with `false` during `vite build --ssr`, causing Rollup to tree-shake this
// entire block out of the bundle — the server would start with no HTTP listener
// and no static file serving. Use a runtime process.env check instead.
// NOTE: We check NODE_ENV strictly — not !!process.env.PORT — because the
// platform sets PORT in development too, which would cause this block to run
// from src/server/ (via ssrLoadModule) and fail to find dist/client/index.html.
const __dirname = dirname(fileURLToPath(import.meta.url));
const clientDir = join(__dirname, "client");
const shouldServeStatic =
	process.env.NODE_ENV === "production" ||
	(process.env.NODE_ENV !== "development" && existsSync(join(clientDir, "index.html")));

if (shouldServeStatic) {

	app.use(
		express.static(clientDir, {
			index: false,
			setHeaders(res, filePath) {
				res.set(
					"Cache-Control",
					filePath.includes("/assets/")
						? "public, max-age=31536000, immutable"
						: filePath.includes("/fonts/")
							// Self-hosted fonts: stable (unhashed) filenames, so a bounded
							// max-age rather than immutable — a changed font must reach
							// returning visitors within a week.
							? "public, max-age=604800"
							: "no-cache",
				);
			},
		}),
	);

	app.use((_req, res, next) => {
		res.set("Cache-Control", "no-cache");
		next();
	});

	let template: string;
	try {
		template = readFileSync(join(clientDir, "index.html"), "utf-8");
	} catch (err) {
		console.error("ssr.template.load-failed", {
			path: join(clientDir, "index.html"),
			error: err instanceof Error ? err.message : String(err),
		});
		process.exit(1);
	}
	if (!template.includes("<!--app-head-->") || !template.includes("<!--app-html-->")) {
		// Fail fast at boot, same as a template load failure above: without
		// markers, every .replace() call on the render path is a no-op and we
		// would serve a shell with no <head> content and no rendered body on
		// every request. Preferring process.exit over a degraded mode ensures
		// an operator notices and fixes the build rather than serving broken
		// SEO-invisible pages indefinitely.
		console.error("ssr.template.markers-missing", {
			hasHead: template.includes("<!--app-head-->"),
			hasHtml: template.includes("<!--app-html-->"),
		});
		process.exit(1);
	}
	const fallbackShell = template
		.replace("<!--app-head-->", "")
		.replace("<!--app-html-->", "");

	// Resolve the SSR module once into a stable render function. A failed
	// load is unrecoverable at runtime - exiting lets the container
	// scheduler restart with a clean slate rather than leaving the server
	// to serve silent 503s indefinitely against a single startup log.
	type RenderResult = {
		html: string;
		head: string;
		status: number;
		redirect?: string;
	};
	let renderFn: ((url: string, host?: string | null) => Promise<RenderResult>) | null = null;
	const SSR_MODULE_LOAD_TIMEOUT_MS = 30_000;
	const loadTimeout = setTimeout(() => {
		if (renderFn !== null) return;
		console.error("ssr.module.load-timeout", {
			timeoutMs: SSR_MODULE_LOAD_TIMEOUT_MS,
		});
		process.exit(1);
	}, SSR_MODULE_LOAD_TIMEOUT_MS);
	loadTimeout.unref();
	import("../entry-server").then(
		(mod) => {
			clearTimeout(loadTimeout);
			renderFn = mod.render;
		},
		(err) => {
			clearTimeout(loadTimeout);
			console.error("ssr.module.load-failed", {
				error: err instanceof Error ? err.stack : String(err),
			});
			process.exit(1);
		},
	);

	// HEAD requests on page routes — some monitors, CDNs, and crawlers use HEAD
	// to check liveness. Express's app.get() does NOT automatically respond to
	// HEAD in all middleware stacks, so we register an explicit handler that
	// returns 200 with the same security headers (already set by the middleware
	// above) and no body.
	app.head(/.*/, (req, res, next) => {
		if (req.path.startsWith('/api')) return next();
		if (extname(req.path)) return next();
		res.status(200).end();
	});

	app.get(/.*/, async (req, res, next) => {
		if (req.method !== "GET") return next();
		if (req.path.startsWith("/api")) return next();
		if (extname(req.path)) return next();
		const sendFallback = () =>
			res
				.status(503)
				.set("Content-Type", "text/html; charset=utf-8")
				.set("Cache-Control", "no-store")
				.send(fallbackShell);
		if (renderFn === null) {
			// Module not yet resolved; fall back without logging to avoid startup
			// noise before the first render is even possible. A terminal load
			// failure (import reject or 30s timeout) process.exit(1)s from the
			// loader above, so this branch is only the brief warmup window.
			return sendFallback();
		}
		try {
			// Pass the request hostname to the SSR render so host-dependent
			// decisions (notably the noindex meta tag for preview/staging
			// subdomains) land in the SSR HTML *before* it's sent to the
			// crawler. Previously these ran in useEffect post-hydration, so
			// Googlebot saw the SSR snapshot without noindex and could index
			// the test subdomain before re-crawling the JS-rendered version.
			const result = await renderFn(req.url, req.hostname ?? null);
			if (result.redirect) {
				// Redirect thrown from a loader/action surfaces as a Response.
				// Forward it so the browser actually navigates to the new URL
				// instead of seeing an empty shell with a stale status.
				res.redirect(result.status, result.redirect);
				return;
			}
			if (!result.html) {
				// A non-redirect Response was thrown from a loader (e.g.
				// `throw new Response(null, { status: 404 })`). renderToString
				// produced no markup, so we have a real status but no body.
				// Log so the case is observable in ops dashboards, and mark
				// no-store so CDNs don't cache an empty page as a valid hit.
				// User-visible 404 / error pages should come from a route
				// errorElement, not from this fallback path.
				console.error("ssr.render.error-response", {
					url: req.url,
					status: result.status,
				});
				res
					.status(result.status)
					.set("Content-Type", "text/html; charset=utf-8")
					.set("Cache-Control", "no-store")
					.send(fallbackShell);
				return;
			}
			// Function replacements disable String.replace's $-special sequences
			// ($&, $', $`, $$) so user-authored titles / JSON-LD like
			// "Save $& today" insert literally instead of being interpolated.
			const finalHead = result.status === 200 && shouldInjectScanoraAds(req.path) ? `${result.head}\n${SCANORA_ADSENSE_TAG}` : result.head;
			const out = template
				.replace("<!--app-head-->", () => finalHead)
				.replace("<!--app-html-->", () => result.html);
			res
				.status(result.status)
				.set("Content-Type", "text/html; charset=utf-8")
				.set("Cache-Control", "no-cache")
				.send(out);
		} catch (err) {
			// 503 surfaces the failure in CDN/monitoring without caching a broken
			// page as success. console.error (not warn) puts it at the right log
			// level for the observability pipeline to alert on.
			console.error("ssr.render.failed", {
				url: req.url,
				// Log the full stack — React's renderToString annotates it with
				// the failing component's call tree, which the message alone
				// discards.
				error: err instanceof Error ? err.stack : String(err),
			});
			sendFallback();
		}
	});

	const shutdown = async (signal: string) => {
		console.log(`Got ${signal}, shutting down gracefully...`);
		// Scope the ERR_MODULE_NOT_FOUND suppression to the import() only.
		// A closeConnection() failure that happens to carry the same code
		// (unlikely but possible for wrapped errors) must not be silently
		// swallowed - it indicates a real db-close failure worth logging.
		let mod: { closeConnection?: () => Promise<void> | void } | null = null;
		try {
			const dbClient = "./db/client" + ".js";
			mod = await import(/* @vite-ignore */ dbClient);
		} catch (error: unknown) {
			const code = (error as { code?: string } | null)?.code;
			if (code !== "ERR_MODULE_NOT_FOUND") {
				console.error("ssr.shutdown.db-import-failed", {
					error: error instanceof Error ? error.message : String(error),
				});
			}
		}
		if (mod && typeof mod.closeConnection === "function") {
			try {
				await mod.closeConnection();
				console.log("Database connections closed");
			} catch (error: unknown) {
				console.error("ssr.shutdown.db-close-failed", {
					error: error instanceof Error ? error.message : String(error),
				});
			}
		}
		process.exit(0);
	};

	(["SIGTERM", "SIGINT"] as const).forEach((signal) => {
		process.once(signal, () => {
			void shutdown(signal);
		});
	});

	const rawPort = process.env.PORT || "3000";
	const port = parseInt(rawPort, 10);
	if (!Number.isInteger(port) || port <= 0 || port > 65535) {
		// parseInt("abc") returns NaN; passing that to app.listen throws
		// synchronously before the server.on("error") handler below can catch
		// it. Fail fast with an actionable log rather than a cryptic crash.
		console.error("ssr.server.invalid-port", { rawPort });
		process.exit(1);
	}
	const host = process.env.HOST || "0.0.0.0";
	// Skip app.listen() on Vercel — the serverless adapter (api/index.ts)
	// passes requests directly to the Express app without a TCP listener.
	if (!process.env.VERCEL) {
		const server = app.listen(port, host, () => {
			const publicUrl = process.env.PUBLIC_URL || process.env.SITE_URL || `http://localhost:${port}`;
			console.log([
				'',
				'  ╔══════════════════════════════════════════╗',
				'  ║          ScanoraAI — Server Ready         ║',
				'  ╚══════════════════════════════════════════╝',
				`  ► Local:   http://${host}:${port}`,
				`  ► Public:  ${publicUrl}`,
				`  ► Node:    ${process.version}`,
				`  ► Env:     ${process.env.NODE_ENV ?? 'production'}`,
				'',
				'  API keys configured:',
				`    PAGESPEED_API_KEY            ${process.env.PAGESPEED_API_KEY ? '✓' : '✗ MISSING — audits will fail'}`,
				`    GOOGLE_GENERATIVE_AI_API_KEY ${process.env.GOOGLE_GENERATIVE_AI_API_KEY ? '✓' : '✗ MISSING — AI chat disabled'}`,
				(() => {
					const liveOn = !!process.env.LIVE_API_KEY && !!process.env.LIVE_SECRET_KEY;
					const testOn = !!process.env.RAZORPAY_KEY_ID && !!process.env.RAZORPAY_KEY_SECRET;
					if (liveOn) return `    Razorpay keys                ✓ LIVE  (LIVE_API_KEY + LIVE_SECRET_KEY)`;
					if (testOn) return `    Razorpay keys                ✓ TEST  (RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET)`;
					return `    Razorpay keys                ✗ MISSING — payments disabled`;
				})(),
				`    RAZORPAY_WEBHOOK_SECRET      ${process.env.RAZORPAY_WEBHOOK_SECRET ? '✓' : '⚠ unset — webhook signature checks skipped'}`,
				'',
			].join('\n'));
		});
		server.on("error", (err: NodeJS.ErrnoException) => {
			console.error("ssr.server.listen-failed", {
				port,
				host,
				code: err.code,
				error: err.message,
			});
			process.exit(1);
		});
	}
}

export default app;
