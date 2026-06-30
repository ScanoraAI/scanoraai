import { Request, Response } from 'express';

export default async function POST(req: Request, res: Response) {
  try {
    const { email, url, optInTips, source } = req.body;

    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Valid email required' });
    }

    // In a real application, this would write to a database or a CRM (like Hubspot, Mailchimp)
    console.log(`[Lead Capture] New lead captured from ${source || 'unknown'}:`);
    console.log(`  - Email: ${email}`);
    console.log(`  - URL: ${url}`);
    console.log(`  - Opted in for weekly tips: ${optInTips ? 'YES' : 'NO'}`);

    // We respond with success.
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('[Lead Capture Error]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
