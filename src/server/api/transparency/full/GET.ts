import type { Request, Response } from 'express';
import fs from 'fs';
import transparencySummaryHandler from '../GET';

const FULL_AUDIT_PATH = '/shared-storage/public/assets/self-audit-full.json';

export default function handler(req: Request, res: Response): void {
  try {
    if (fs.existsSync(FULL_AUDIT_PATH)) {
      const data = JSON.parse(fs.readFileSync(FULL_AUDIT_PATH, 'utf-8'));
      res.json(data);
      return;
    }
    transparencySummaryHandler(req, res);
  } catch (err) {
    console.error('transparency.full.read-error', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}
