/**
 * queue.ts  —  BullMQ job queue scaffold
 *
 * All audit jobs are enqueued here instead of being run inline.
 * This means:
 *   - Audits survive server restarts (persisted in Redis)
 *   - Workers can scale horizontally (multiple dynos / containers)
 *   - Rate limits and concurrency are enforced in one place
 *   - Job status is queryable at any time
 *
 * Setup:
 *   1. Set REDIS_URL in your environment (e.g. redis://localhost:6379)
 *   2. Start a worker process: `tsx src/workers/audit-worker.ts`
 *   3. Enqueue jobs with `auditQueue.add(...)`
 *
 * The queue is intentionally thin — all business logic lives in
 * the audit orchestrator, not here.
 */

import { Queue, Worker, QueueEvents, type Job } from 'bullmq';
import { createRedisClient } from './redis';

// ─── Connection ───────────────────────────────────────────────────────────────

const connection = {
  // BullMQ accepts an ioredis-compatible client or a connection config object.
  // We use a config object so BullMQ can manage its own connection lifecycle.
  host: process.env.REDIS_HOST ?? 'localhost',
  port: Number(process.env.REDIS_PORT ?? 6379),
  password: process.env.REDIS_PASSWORD,
  tls: process.env.REDIS_TLS === 'true' ? {} : undefined,
};

// ─── Queue definitions ────────────────────────────────────────────────────────

export interface AuditJobData {
  auditId: string;
  url: string;
  userId?: string;
  options?: {
    runFiveMedian?: boolean;   // run 5× and take median Lighthouse score
    mobileWeight?: number;     // 0–1, default 0.5 per roadmap
    providers?: string[];      // override which providers to run
  };
}

export interface AuditJobResult {
  auditId: string;
  overallScore: number;
  completedAt: string;
}

/**
 * The primary audit queue.
 * Default job options:
 *   - 2 attempts total (1 retry on failure)
 *   - 1 hour timeout (generous for Playwright + Lighthouse)
 *   - Completed jobs kept for 24 h; failed jobs kept for 72 h
 */
export const auditQueue = new Queue<AuditJobData, AuditJobResult>('audits', {
  connection,
  defaultJobOptions: {
    attempts: 2,
    backoff: { type: 'exponential', delay: 5_000 },
    removeOnComplete: { age: 60 * 60 * 24 },      // 24 h
    removeOnFail:    { age: 60 * 60 * 72 },       // 72 h
  },
});

/**
 * Scheduled re-scan queue.
 * Jobs are added by the scheduler when a monitored site is due for a rescan.
 */
export const scheduledAuditQueue = new Queue<AuditJobData, AuditJobResult>('scheduled-audits', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 10_000 },
    removeOnComplete: { age: 60 * 60 * 24 * 7 }, // 7 days
    removeOnFail:    { age: 60 * 60 * 24 * 7 },
  },
});

// ─── Queue events (for SSE streaming to the client) ───────────────────────────

export const auditQueueEvents = new QueueEvents('audits', { connection });

/**
 * Enqueue a new audit job.
 * Returns the BullMQ Job object so the caller can extract the job ID.
 */
export async function enqueueAudit(
  data: AuditJobData,
  jobId?: string,
): Promise<Job<AuditJobData, AuditJobResult>> {
  return auditQueue.add('audit', data, {
    jobId: jobId ?? data.auditId,
    // Deduplicate: if a job with the same ID already exists, BullMQ
    // will skip the add and return the existing job.
  });
}

/**
 * Enqueue a scheduled re-scan.
 */
export async function enqueueScheduledAudit(
  data: AuditJobData,
): Promise<Job<AuditJobData, AuditJobResult>> {
  return scheduledAuditQueue.add('scheduled-audit', data, {
    jobId: `scheduled:${data.auditId}:${Date.now()}`,
  });
}

/**
 * Create the audit worker.
 * Call this in `src/workers/audit-worker.ts`, NOT in the API server process.
 * Processor is imported lazily to avoid loading heavy deps in the web process.
 */
export function createAuditWorker(
  processor: (job: Job<AuditJobData, AuditJobResult>) => Promise<AuditJobResult>,
  concurrency = 3,
) {
  return new Worker<AuditJobData, AuditJobResult>('audits', processor, {
    connection,
    concurrency,
    limiter: {
      max: 10,          // max 10 jobs per
      duration: 60_000, // 60 seconds
    },
  });
}

// ─── Rate-limiting helpers ────────────────────────────────────────────────────

/**
 * Simple per-IP rate limiter backed by Redis.
 * Returns true if the request should be allowed, false if it should be blocked.
 */
export async function checkRateLimit(
  key: string,
  maxRequests: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  const redis = await createRedisClient();
  const redisKey = `ratelimit:${key}`;
  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - windowSeconds;

  await redis.zremrangebyscore(redisKey, 0, windowStart);
  const count = await redis.zcard(redisKey);

  if (count >= maxRequests) {
    const oldestScore = await redis.zrange(redisKey, 0, 0, 'WITHSCORES');
    const resetAt = oldestScore[1] ? Number(oldestScore[1]) + windowSeconds : now + windowSeconds;
    await redis.quit();
    return { allowed: false, remaining: 0, resetAt };
  }

  await redis.zadd(redisKey, now, `${now}:${Math.random()}`);
  await redis.expire(redisKey, windowSeconds);
  await redis.quit();

  return { allowed: true, remaining: maxRequests - count - 1, resetAt: now + windowSeconds };
}
