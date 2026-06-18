/**
 * BetterAuth Server Configuration
 */
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '@/server/db/client';
import { user, session, account, verification } from '@/server/db/schema';
import { getSecret } from '@/lib/secrets';

// We import the email tool directly at the top so it never gets lost in production!
import { sendEmail } from '@/server/email'; 

let _auth: ReturnType<typeof betterAuth> | null = null;

export function getAuth() {
  if (_auth) return _auth;

  const authSecret = getSecret('BETTER_AUTH_SECRET');
  if (!authSecret || typeof authSecret !== 'string') {
    throw new Error('BETTER_AUTH_SECRET is not set or invalid');
  }

  if (!db) {
    throw new Error('Database not configured.');
  }

  const auth = betterAuth({
    database: drizzleAdapter(db, {
      provider: 'mysql',
      schema: { user, session, account, verification },
    }),

    secret: authSecret,

    ...(() => {
      const explicit = getSecret('BETTER_AUTH_URL');
      if (typeof explicit === 'string' && explicit.length > 0) {
        return { baseURL: explicit };
      }
      return {};
    })(),

    user: {
      additionalFields: {
        isAdmin: { type: 'boolean', defaultValue: false, input: false, returned: true },
      },
    },

    trustedOrigins: (request?: Request) => {
      if (!request) return [];
      const origin = request.headers.get('origin');
      if (!origin) return [];
      try {
        const hostname = new URL(origin).hostname;
        if (hostname === 'scanoraai.com' || hostname === 'www.scanoraai.com') return [origin];
        if (hostname.endsWith('.airoapp.ai') || hostname.endsWith('.test-airoapp.ai')) return [origin];
        if (hostname === 'localhost' || hostname === '127.0.0.1') return [origin];
        return [];
      } catch {
        return [];
      }
    },

    ...(process.env.AIRO_PREVIEW === 'true' ? {
      advanced: {
        defaultCookieAttributes: { sameSite: 'none', secure: true, partitioned: true },
        crossSubDomainCookies: { enabled: true }
      },
    } : {
      advanced: {
        crossSubDomainCookies: { enabled: true }
      }
    }),

    // --- HERE IS THE FIX ---
    emailAndPassword: {
      enabled: true,
      sendResetPassword: async ({ user, url }: { user: { email: string }, url: string }) => {
        try {
          console.log('Sending native BetterAuth reset email to:', user.email);
          await sendEmail({
            to: user.email,
            replyTo: 'admin@scanoraai.com',
            subject: 'Reset your ScanoraAI password',
            html: `
              <div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#0f0f1a;color:#e2e8f0;border-radius:12px">
                <h1 style="font-size:20px;font-weight:700;margin:0 0 12px;color:#f1f5f9">Reset your password</h1>
                <p style="font-size:15px;line-height:1.6;color:#94a3b8;margin:0 0 20px">
                  We received a request to reset the password for your ScanoraAI account.
                </p>
                <a href="${url}" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#6366f1,#a763f1);color:#fff;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px">
                  Reset password →
                </a>
              </div>
            `,
            text: `Click this link to reset your password:\n${url}`,
          });
        } catch (err) {
          console.error('BetterAuth Email Error:', String(err));
        }
      },
      resetPasswordTokenExpiresIn: 3600,

      onPasswordReset: async ({ user }: { user: { email: string; name?: string | null } }) => {
        try {
          await sendEmail({
            to: user.email,
            replyTo: "admin@scanoraai.com",
            subject: "Your ScanoraAI password has been reset",
            html: `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#0f0f1a;color:#e2e8f0;border-radius:12px"><h1 style="font-size:20px;font-weight:700;margin:0 0 12px;color:#f1f5f9">Password reset successful</h1><p style="font-size:15px;line-height:1.6;color:#94a3b8;margin:0 0 20px">Your password has been successfully reset. If you did not make this change, please contact us immediately.</p><a href="https://scanoraai.com/login" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#6366f1,#a763f1);color:#fff;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px">Sign in →</a></div>`,
            text: "Your ScanoraAI password has been successfully reset.",
          });
        } catch (err) {
          console.error("Password reset confirmation email error:", String(err));
        }
      },
    },

    emailVerification: {
      sendOnSignUp: false,          // don't auto-send on every registration
      autoSignInAfterVerification: false,
      sendVerificationEmail: async ({ user, url }: { user: { email: string }, url: string }) => {
        try {
          const { sendEmail } = await import('../../server/email.js');
          await sendEmail({
            to: user.email,
            replyTo: 'admin@scanoraai.com',
            subject: 'Verify your ScanoraAI email address',
            html: `
              <div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#0f0f1a;color:#e2e8f0;border-radius:12px">
                <h1 style="font-size:20px;font-weight:700;margin:0 0 12px;color:#f1f5f9">Verify your email</h1>
                <p style="font-size:15px;line-height:1.6;color:#94a3b8;margin:0 0 20px">
                  Click the button below to confirm your ScanoraAI email address.
                  This link expires in 24 hours.
                </p>
                <a href="${url}" style="display:inline-block;padding:12px 24px;background:linear-gradient(135deg,#6366f1,#a763f1);color:#fff;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px">
                  Verify email →
                </a>
                <p style="font-size:13px;color:#64748b;margin:20px 0 0">
                  If you didn't create a ScanoraAI account, you can safely ignore this email.
                </p>
              </div>
            `,
            text: `Click this link to verify your ScanoraAI email address:\n${url}\n\nIf you didn't create an account, ignore this email.`,
          });
        } catch (err) {
          console.error('Verification email error:', String(err));
        }
      },
    },

        databaseHooks: {
      user: {
        create: {
          after: async (newUser: { id: string; email: string; name?: string | null }) => {
            try {
              const mod = await import('../../server/welcome-email.js');
              await mod.sendWelcomeEmail({
                email: newUser.email,
                name: newUser.name ?? '',
                userId: newUser.id,
              });
            } catch (err) {
              console.error('Welcome email error');
            }
          },
        },
      },
    },
  });

  _auth = auth as unknown as ReturnType<typeof betterAuth>;
  return auth;
}

export type Session = ReturnType<typeof getAuth>['$Infer']['Session'];
export type User = ReturnType<typeof getAuth>['$Infer']['Session']['user'];
