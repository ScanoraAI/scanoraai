import type { Request, Response } from 'express';
import { testConnection } from '../../db/client.js';
import { getRazorpayDiagnostics } from '../../../lib/razorpay/razorpay.js';

const startedAt = new Date().toISOString();
const startedMs = Date.now();

/** Cap how long we'll wait on the DB ping so a hung connection can't hang
 *  the health check itself (and in turn anything monitoring it). */
function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);
}

export default async function handler(_req: Request, res: Response): Promise<void> {
  const uptimeSec = Math.floor((Date.now() - startedMs) / 1000);

  const dbStart = Date.now();
  const dbOk = await withTimeout(testConnection(), 3000, false);
  const dbLatencyMs = Date.now() - dbStart;

  const status = dbOk ? 'ok' : 'degraded';

  res.status(dbOk ? 200 : 503).json({
    status,
    version: '1.0.0',
    commitSha: process.env.GIT_SHA || process.env.COMMIT_SHA || 'unknown',
    buildTime: process.env.BUILD_TIME || 'unknown',
    timestamp: new Date().toISOString(),
    startedAt,
    uptimeSeconds: uptimeSec,
    node: process.version,
    env: process.env.NODE_ENV ?? 'unknown',
    payments: { razorpay: getRazorpayDiagnostics() },
    db: {
      connected: dbOk,
      latencyMs: dbLatencyMs,
    },
  });
}
