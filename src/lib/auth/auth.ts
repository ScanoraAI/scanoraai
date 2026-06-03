/**
 * BetterAuth Server Configuration
 *
 * Supports both Email/Password and OAuth authentication.
 * Enable/disable methods by uncommenting the relevant sections.
 *
 * Secrets (via getSecret from #airo/secrets):
 * - BETTER_AUTH_SECRET: Session encryption key (auto-generated during install)
 * - OAuth credentials (GOOGLE_CLIENT_ID, etc.) for social login
 *
 * CORS/Trusted Origins:
 * - Only trusts origins matching the server's hostname
 */

import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';

import { db } from '@/server/db/client';
import { user, session, account, verification } from '@/server/db/schema';
import { getSecret } from '@/lib/secrets';

// Lazy singleton — betterAuth() must NOT run at module init time.
//
// The BETTER_AUTH_SECRET is loaded from the alloc config at runtime, so the
// auth instance must be constructed after the secrets are available (i.e. on
// the first HTTP request, not at import time).
//
// Pattern mirrors how db/client.ts defers the actual MySQL connection — the
// pool object is safe to create at init, but anything that reads schema state
// or secrets must be deferred to request time.
let _auth: ReturnType<typeof betterAuth> | null = null;

export function getAuth() {
  if (_auth) return _auth;

  const authSecret = getSecret('BETTER_AUTH_SECRET');
  if (!authSecret || typeof authSecret !== 'string') {
    throw new Error('BETTER_AUTH_SECRET is not set or invalid — run requestSecrets() first');
  }

  if (!db) {
    throw new Error('Database not configured. Install the database skill first, then configure auth.');
  }

  const auth = betterAuth({
    // Schema passed explicitly — avoids BetterAuth's runtime schema inference.
    database: drizzleAdapter(db, {
      provider: 'mysql',
      schema: { user, session, account, verification },
    }),

    secret: authSecret,

    // Base URL — required for absolute callback/redirect URLs in production
    // (password reset, email verification, OAuth). In preview/dev, BetterAuth
    // can derive this from the request, so we only set it when an explicit
    // BETTER_AUTH_URL secret is configured. For app.scanoraai.com, set
    // BETTER_AUTH_URL=https://app.scanoraai.com in production secrets.
    ...(() => {
      const explicit = getSecret('BETTER_AUTH_URL');
      if (typeof explicit === 'string' && explicit.length > 0) {
        return { baseURL: explicit };
      }
      return {};
    })(),

    // Protect admin status field from user input
    user: {
      additionalFields: {
        isAdmin: {
          type: 'boolean',
          defaultValue: false,
          input: false,  // Prevent clients from writing this field
          returned: true,
        },
      },
    },

    // CORS: Trusts .airoapp.ai subdomains and localhost by default.
    // If your app has a custom domain, add it here or set BETTER_AUTH_TRUSTED_ORIGINS.
    trustedOrigins: (request?: Request) => {
      if (!request) return [];

      const origin = request.headers.get('origin');
      if (!origin) return [];

      try {
        const originUrl = new URL(origin);
        const hostname = originUrl.hostname;

        // Trust production domain
        if (hostname === 'scanoraai.com' || hostname === 'www.scanoraai.com') {
          return [origin];
        }

        // Trust all airoapp.ai subdomains (preview/build)
        if (hostname.endsWith('.airoapp.ai') || hostname.endsWith('.test-airoapp.ai')) {
          return [origin];
        }

        // Trust localhost for development
        if (hostname === 'localhost' || hostname === '127.0.0.1') {
          return [origin];
        }

        return [];
      } catch {
        return [];
      }
    },

    // In preview mode the site runs in an iframe embedded by the builder on a different
    // origin, so cookies need SameSite=None + Secure + Partitioned (CHIPS) for cross-site
    // access. In publish mode (standalone) we use the safer SameSite=Lax default.
    ...(process.env.AIRO_PREVIEW === 'true' && {
      advanced: {
        defaultCookieAttributes: {
          sameSite: 'none' as const,
          secure: true,
          partitioned: true,
        },
      },
    }),

    emailAndPassword: {
  enabled: true,
  sendResetPassword: async ({ user, url }: { user: { email: string }, url: string }) => {
    const mod = await import('../../server/reset-password-email.js');
    await mod.sendResetPasswordEmail({
      email: user.email,
      resetUrl: url,
    });
  },
  resetPasswordTokenExpiresIn: 3600, // 1 hour

},

    // Fire welcome email immediately after a new user record is created.
    // Server-side hook — does NOT depend on session-cookie timing the way a
    // client-side fetch after signUp.email() does. Errors are swallowed so a
    // mail-gateway hiccup never blocks signup.
    databaseHooks: {
      user: {
        create: {
          after: async (newUser: { id: string; email: string; name?: string | null }) => {
            // Loud entry log — confirms the hook actually fires. If this never
            // appears in logs after signup, BetterAuth isn't invoking the hook.
            console.log(JSON.stringify({
              event: 'welcome_email.hook.entry',
              userId: newUser?.id,
              email: newUser?.email,
            }));
            try {
              // Use a relative path here, NOT the @/ alias — dynamic imports
              // through Vite SSR + alias resolution have caused silent module
              // resolution failures in this stack before.
              const mod = await import('../../server/welcome-email.js');
              await mod.sendWelcomeEmail({
                email: newUser.email,
                name: newUser.name ?? '',
                userId: newUser.id,
              });
            } catch (err) {
              console.error(JSON.stringify({
                event: 'welcome_email.hook.error',
                userId: newUser?.id,
                error: err instanceof Error ? err.message : String(err),
                stack: err instanceof Error ? err.stack?.split('\n').slice(0, 4).join(' | ') : undefined,
              }));
            }
          },
        },
      },
    },

    // socialProviders: {
    //   google: {
    //     clientId: getSecret('GOOGLE_CLIENT_ID') as string,
    //     clientSecret: getSecret('GOOGLE_CLIENT_SECRET') as string,
    //   },
    //   github: {
    //     clientId: getSecret('GITHUB_CLIENT_ID') as string,
    //     clientSecret: getSecret('GITHUB_CLIENT_SECRET') as string,
    //   },
    // },
  });

  _auth = auth as unknown as ReturnType<typeof betterAuth>;
  return auth;
}

export type Session = ReturnType<typeof getAuth>['$Infer']['Session'];
export type User = ReturnType<typeof getAuth>['$Infer']['Session']['user'];
