import type { Request, Response } from 'express';

const startedAt = new Date().toISOString();
const startedMs = Date.now();

export default function handler(_req: Request, res: Response): void {
  const uptimeSec = Math.floor((Date.now() - startedMs) / 1000);
  res.json({
    status: 'ok',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    startedAt,
    uptimeSeconds: uptimeSec,
    node: process.version,
    env: process.env.NODE_ENV ?? 'unknown',
  });
}
