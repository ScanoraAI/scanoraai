/**
 * Production fallback for the `#airo/secrets` virtual module.
 *
 * In the dev preview container, `#airo/secrets` resolves to
 * `airo-secrets/src/index.ts` via the Node `imports` field in package.json,
 * which reads from a task-local config.json. In a deployed Node.js Hosting
 * environment that folder is NOT present in the artifact, AND secrets are
 * injected directly as environment variables — so reading `process.env`
 * is the correct production behaviour.
 *
 * vite.config.ts aliases `#airo/secrets` to this file in production builds.
 */

export function getSecret(name: string): string | undefined {
  const value = process.env[name];
  if (value === undefined || value === '') return undefined;
  return value;
}

export function listSecretNames(): string[] {
  return Object.keys(process.env).filter(
    (k) =>
      // Heuristic: skip standard system env vars; return likely app secrets.
      !k.startsWith('npm_') &&
      !['PATH', 'HOME', 'PWD', 'SHELL', 'USER', 'NODE_ENV', 'PORT', 'HOST'].includes(k),
  );
}
