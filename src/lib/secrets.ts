/**
 * secrets.ts — universal getSecret() shim
 *
 * On Airo:   secrets are injected via the #airo/secrets virtual module.
 *            vite.config.ts aliases #airo/secrets → secretsStub.ts which
 *            reads from process.env in production builds, so process.env
 *            works on Airo production too.
 * On Vercel: #airo/secrets doesn't exist; secrets are plain process.env vars.
 *
 * This shim is what every call-site imports.  It reads from process.env
 * directly, which works on both platforms once the build is done.
 */
export function getSecret(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}
