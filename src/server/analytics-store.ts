/** Funnel event persistence — auto-create pattern mirrors audit-store. */
import { sql, gte } from 'drizzle-orm';
import { db } from './db/client.js';
import { analyticsEvents } from './db/schema.js';

let ensured = false;
export async function ensureAnalyticsTable(): Promise<void> {
  if (ensured) return;
  await db.execute(sql.raw(`
    CREATE TABLE IF NOT EXISTS \`analytics_events\` (
      \`id\` int NOT NULL AUTO_INCREMENT,
      \`event\` varchar(64) NOT NULL,
      \`page\` varchar(256) NOT NULL DEFAULT '',
      \`label\` varchar(128) NOT NULL DEFAULT '',
      \`value\` varchar(256) NULL,
      \`session\` varchar(64) NOT NULL DEFAULT '',
      \`created_at\` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (\`id\`),
      INDEX \`analytics_events_event_idx\` (\`event\`),
      INDEX \`analytics_events_created_idx\` (\`created_at\`)
    )`));
  ensured = true;
}

export async function recordAnalyticsEvent(e: {
  event: string; page: string; label: string; value?: string; session: string;
}): Promise<void> {
  await ensureAnalyticsTable();
  await db.insert(analyticsEvents).values(e);
}

export async function funnelCounts30d(): Promise<Record<string, number>> {
  try {
    await ensureAnalyticsTable();
    const since = new Date(Date.now() - 30 * 24 * 3600_000);
    const rows = await db.select({
      event: analyticsEvents.event,
      n: sql<number>`COUNT(*)`,
    }).from(analyticsEvents).where(gte(analyticsEvents.createdAt, since))
      .groupBy(analyticsEvents.event);
    return Object.fromEntries(rows.map(r => [r.event, Number(r.n) || 0]));
  } catch { return {}; }
}
