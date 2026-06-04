import { getSecret } from '@/lib/secrets';

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  from?: string;
}

export async function sendEmail(options: SendEmailOptions): Promise<void> {
  const apiKey = await getSecret('RESEND_API_KEY');
  const fromEmail = (await getSecret('FROM_EMAIL')) ?? 'noreply@scanoraai.com';

  if (!apiKey) {
    console.error(JSON.stringify({ event: 'email.error', reason: 'missing_resend_api_key' }));
    return;
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: options.from ?? fromEmail,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
      reply_to: options.replyTo,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error(JSON.stringify({ event: 'email.error', status: response.status, error }));
    throw new Error(`Resend API error: ${response.status}`);
  }

  const result = await response.json();
  console.log(JSON.stringify({ event: 'email.sent', id: result.id, to: options.to }));
}