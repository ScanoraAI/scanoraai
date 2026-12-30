/**
 * Drizzle ORM schema — scanoraai.com
 *
 * Tables:
 *   BetterAuth core:  user, session, account, verification
 *   Fulfillment:      orders, site_credentials, credential_audit_log
 */

import {
  mysqlTable,
  int,
  varchar,
  text,
  longtext,
  boolean,
  timestamp,
  mysqlEnum,
} from 'drizzle-orm/mysql-core';

// ── BetterAuth required tables ────────────────────────────────────────────────

export const user = mysqlTable('user', {
  id:            varchar('id', { length: 36 }).primaryKey(),
  name:          varchar('name', { length: 255 }).notNull(),
  email:         varchar('email', { length: 255 }).notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image:         varchar('image', { length: 512 }),
  isAdmin:       boolean('is_admin').notNull().default(false),
  isStaff:       boolean('is_staff').notNull().default(false),
  createdAt:     timestamp('created_at').notNull().defaultNow(),
  updatedAt:     timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
});

export const session = mysqlTable('session', {
  id:             varchar('id', { length: 36 }).primaryKey(),
  expiresAt:      timestamp('expires_at').notNull(),
  token:          varchar('token', { length: 255 }).notNull().unique(),
  ipAddress:      varchar('ip_address', { length: 64 }),
  userAgent:      varchar('user_agent', { length: 512 }),
  userId:         varchar('user_id', { length: 36 }).notNull().references(() => user.id, { onDelete: 'cascade' }),
  createdAt:      timestamp('created_at').notNull().defaultNow(),
  updatedAt:      timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
});

export const account = mysqlTable('account', {
  id:                   varchar('id', { length: 36 }).primaryKey(),
  accountId:            varchar('account_id', { length: 255 }).notNull(),
  providerId:           varchar('provider_id', { length: 64 }).notNull(),
  userId:               varchar('user_id', { length: 36 }).notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken:          text('access_token'),
  refreshToken:         text('refresh_token'),
  idToken:              text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at'),
  refreshTokenExpiresAt:timestamp('refresh_token_expires_at'),
  scope:                varchar('scope', { length: 512 }),
  password:             varchar('password', { length: 255 }),
  createdAt:            timestamp('created_at').notNull().defaultNow(),
  updatedAt:            timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
});

export const verification = mysqlTable('verification', {
  id:         varchar('id', { length: 36 }).primaryKey(),
  identifier: varchar('identifier', { length: 255 }).notNull(),
  value:      varchar('value', { length: 255 }).notNull(),
  expiresAt:  timestamp('expires_at').notNull(),
  createdAt:  timestamp('created_at').defaultNow(),
  updatedAt:  timestamp('updated_at').defaultNow().onUpdateNow(),
});

// ── Fulfillment tables ────────────────────────────────────────────────────────

export const ORDER_STATUSES = [
  'awaiting_credentials',
  'in_progress',
  'delivered',
  'refunded',
] as const;
export type OrderStatus = typeof ORDER_STATUSES[number];

/**
 * orders — one row per completed Razorpay payment.
 * Created by /api/razorpay/verify-payment after signature verification,
 * or by the Razorpay webhook on payment.captured (whichever fires first; the
 * other path is idempotent and short-circuits on duplicate razorpay_order_id).
 */
export const orders = mysqlTable('orders', {
  id:               int('id').primaryKey().autoincrement(),
  // Razorpay identifiers
  razorpayOrderId:   varchar('razorpay_order_id', { length: 255 }).notNull().unique(),
  razorpayPaymentId: varchar('razorpay_payment_id', { length: 255 }),
  // Customer info
  // userId links the order to the BetterAuth user account that paid for it.
  // Nullable so legacy guest checkouts and webhook-only inserts still work.
  userId:           varchar('user_id', { length: 36 }),
  customerName:     varchar('customer_name', { length: 255 }),
  customerEmail:    varchar('customer_email', { length: 255 }).notNull(),
  customerPhone:    varchar('customer_phone', { length: 64 }),
  // What they bought
  siteUrl:          varchar('site_url', { length: 512 }).notNull(),
  tierName:         varchar('tier_name', { length: 128 }),
  amountPaid:       int('amount_paid'),          // in pence/cents
  currency:         varchar('currency', { length: 8 }),
  // Intake notes from checkout metadata
  intakeNotes:      text('intake_notes'),
  // Which audit report this purchase unlocks (used by /api/unlock).
  reportId:         varchar('report_id', { length: 128 }),
  // Admin-only internal notes and priority flag
  adminNotes:       text('admin_notes'),
  priority:         boolean('priority').notNull().default(false),
  // Fulfillment status
  status:           mysqlEnum('status', ORDER_STATUSES).notNull().default('awaiting_credentials'),
  credentialsReceived: boolean('credentials_received').notNull().default(false),
  // Timestamps
  paidAt:           timestamp('paid_at'),
  deliveredAt:      timestamp('delivered_at'),
  createdAt:        timestamp('created_at').notNull().defaultNow(),
  updatedAt:        timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
});

/**
 * site_credentials — encrypted hosting/CMS access details.
 * Credential values are AES-256-GCM encrypted before storage.
 * The encryption key is derived from BETTER_AUTH_SECRET.
 * Values are NEVER included in emails or API responses — admin panel only.
 */
export const siteCredentials = mysqlTable('site_credentials', {
  id:               int('id').primaryKey().autoincrement(),
  orderId:          int('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  // All credential fields stored as encrypted ciphertext (hex: iv:authTag:ciphertext)
  sftpHost:         text('sftp_host'),
  sftpPort:         varchar('sftp_port', { length: 16 }),
  sftpUser:         text('sftp_user'),
  sftpPassword:     text('sftp_password'),       // encrypted
  sftpSshKey:       text('sftp_ssh_key'),        // encrypted
  wpAdminUrl:       text('wp_admin_url'),
  wpAppPassword:    text('wp_app_password'),     // encrypted
  stagingUrls:      text('staging_urls'),
  permissionGranted: boolean('permission_granted').notNull().default(false),
  submittedAt:      timestamp('submitted_at').notNull().defaultNow(),
  // Expiry — credentials auto-expire after 90 days for security
  expiresAt:        timestamp('expires_at'),
});

/**
 * credential_audit_log — immutable record of every credential view.
 * Written on every "view credentials" action in the admin panel.
 */
export const credentialAuditLog = mysqlTable('credential_audit_log', {
  id:          int('id').primaryKey().autoincrement(),
  orderId:     int('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  adminUserId: varchar('admin_user_id', { length: 36 }),
  adminEmail:  varchar('admin_email', { length: 255 }),
  action:      varchar('action', { length: 64 }).notNull().default('view_credentials'),
  ipAddress:   varchar('ip_address', { length: 64 }),
  userAgent:   varchar('user_agent', { length: 512 }),
  viewedAt:    timestamp('viewed_at').notNull().defaultNow(),
});

/**
 * audit_results — persistent storage for completed audits.
 *
 * Why this table exists: the in-memory job map at globalThis.__scanoraAuditJobs
 * cleans up after 10 minutes. That made shareable links advertised in the UI a
 * lie — paste a link, get a "job not found" 404. This table fixes that.
 *
 * Storage shape:
 *   id            — short URL-safe ID rendered in /report/:id
 *   url           — the audited URL (also used to find prior audits of same URL)
 *   userId        — nullable; set if a logged-in user ran the audit
 *   reportJson    — the full AuditReport blob, exactly as the engine produced it
 *   rawPsiJson    — verbatim PSI response (or null if PSI wasn't available)
 *   overallScore  — denormalized for fast list/dashboard queries
 *   scannedAt     — when the audit completed (ISO string from the engine)
 *   expiresAt     — when this row becomes eligible for cleanup. NULL = never.
 *                   90 days for free scans; NULL for paid (linked-to-order) audits.
 *   createdAt     — DB-side insert time, for ordering
 *
 * Retention policy:
 *   90 days for anonymous/free scans (default)
 *   NULL (indefinite) for audits linked to a paid order
 *
 * A scheduled cleanup job (or weekly cron) can: DELETE WHERE expiresAt < NOW()
 */
export const auditResults = mysqlTable('audit_results', {
  id:           varchar('id', { length: 24 }).primaryKey(),
  url:          varchar('url', { length: 512 }).notNull(),
  userId:       varchar('user_id', { length: 36 }),
  // JSON columns — stored as LONGTEXT to comfortably hold full audit reports
  // (multi-MB rich JSON with per-signal evidence). MySQL TEXT caps at 64 KB
  // which audit reports routinely exceed; longtext() is the column type that
  // matches the live database (created via SQL DDL, not drizzle-kit push).
  reportJson:   longtext('report_json').notNull(),
  rawPsiJson:   longtext('raw_psi_json'),
  overallScore: int('overall_score'),
  scannedAt:    timestamp('scanned_at').notNull(),
  expiresAt:    timestamp('expires_at'),
  createdAt:    timestamp('created_at').notNull().defaultNow(),
});

/**
 * site_audits — persistent storage for multi-page site audit results.
 *
 * Each row represents one site audit run (up to 10 pages).
 * Per-page results are stored in audit_results individually and
 * referenced here by ID array.
 *
 * Retention: same policy as audit_results (90 days free, NULL paid).
 */
export const siteAudits = mysqlTable('site_audits', {
  id:              varchar('id', { length: 24 }).primaryKey(),
  rootUrl:         varchar('root_url', { length: 512 }).notNull(),
  userId:          varchar('user_id', { length: 36 }),
  /** JSON array of audit_results.id strings, one per page audited. */
  pageAuditIds:    longtext('page_audit_ids').notNull(),
  /** Full SiteAggregate JSON blob. */
  aggregateJson:   longtext('aggregate_json').notNull(),
  /** CrawlResult JSON — discovery metadata. */
  crawlResultJson: longtext('crawl_result_json'),
  pagesAudited:    int('pages_audited').notNull(),
  scannedAt:       timestamp('scanned_at').notNull(),
  expiresAt:       timestamp('expires_at'),
  createdAt:       timestamp('created_at').notNull().defaultNow(),
});
/**
 * newsletter_subscribers — email addresses collected from the footer subscribe form.
 * Migrated from JSON file storage to DB.
 */
export const scheduledAudits = mysqlTable('scheduled_audits', {
  id:          int('id').primaryKey().autoincrement(),
  userId:      varchar('user_id', { length: 36 }).notNull().references(() => user.id, { onDelete: 'cascade' }),
  url:         varchar('url', { length: 512 }).notNull(),
  frequency:   varchar('frequency', { length: 16 }).notNull().default('weekly'),
  active:      boolean('active').notNull().default(true),
  lastRunAt:   timestamp('last_run_at'),
  nextRunAt:   timestamp('next_run_at').notNull(),
  lastScore:   int('last_score'),
  lastAuditId: varchar('last_audit_id', { length: 24 }),
  createdAt:   timestamp('created_at').notNull().defaultNow(),
});

export const analyticsEvents = mysqlTable('analytics_events', {
  id:        int('id').primaryKey().autoincrement(),
  event:     varchar('event', { length: 64 }).notNull(),
  page:      varchar('page', { length: 256 }).notNull().default(''),
  label:     varchar('label', { length: 128 }).notNull().default(''),
  value:     varchar('value', { length: 256 }),
  session:   varchar('session', { length: 64 }).notNull().default(''),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const newsletterSubscribers = mysqlTable('newsletter_subscribers', {
  id:           int('id').primaryKey().autoincrement(),
  email:        varchar('email', { length: 255 }).notNull().unique(),
  source:       varchar('source', { length: 64 }).default('footer'),
  active:       boolean('active').notNull().default(true),
  subscribedAt: timestamp('subscribed_at').notNull().defaultNow(),
});
