import type { Request, Response } from 'express';
import { getSecret } from '@/lib/secrets';

/**
 * GET /api/lighthouse-status
 * Returns whether a PAGESPEED_API_KEY is configured.
 * Used by the UI to show a status badge and inform users about audit quality.
 */
export default function handler(_req: Request, res: Response): void {
  let hasKey = false;
  try {
    const raw = getSecret('PAGESPEED_API_KEY');
    hasKey = typeof raw === 'string' && raw.length > 10;
  } catch {
    hasKey = false;
  }

  res.json({
    hasKey,
    quota: hasKey ? '25,000 req/day' : '~400 req/day (keyless)',
    message: hasKey
      ? 'Lighthouse API key configured — full quota active.'
      : 'No API key — using keyless endpoint. Add PAGESPEED_API_KEY for higher quota.',
  });
}
