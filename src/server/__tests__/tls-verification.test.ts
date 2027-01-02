/**
 * The entry points must never be able to boot with TLS verification off.
 *
 * app.js is the Passenger start script and app.cjs the Node one; a clean
 * checkout of the repo used to set NODE_TLS_REJECT_UNAUTHORIZED=0 in app.js
 * under a comment calling itself an SSL kill-switch, so any fresh checkout
 * served traffic with certificate verification disabled. The production host
 * was patched by hand and uncommitted, which meant the repository and the live
 * entry point disagreed.
 *
 * These are source-level guards, like report-containment.test.ts: they fail if
 * the kill-switch comes back or the refusal is removed.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (relative: string) => readFileSync(new URL(relative, import.meta.url), 'utf8');

const appJs = read('../../../app.js');
const appCjs = read('../../../app.cjs');

describe('app.js', () => {
  it('does not disable TLS verification', () => {
    expect(appJs).not.toMatch(/NODE_TLS_REJECT_UNAUTHORIZED/);
  });

  it('does not force a development environment', () => {
    expect(appJs).not.toMatch(/NODE_ENV\s*=\s*['"]development['"]/);
  });
});

describe('app.cjs', () => {
  it('refuses to start when TLS verification is disabled', () => {
    expect(appCjs).toMatch(/NODE_TLS_REJECT_UNAUTHORIZED/);
    expect(appCjs).toMatch(/refusing to start/);
    expect(appCjs).toMatch(/process\.exit\(1\)/);
  });

  it('forces production regardless of the incoming environment', () => {
    expect(appCjs).toMatch(/process\.env\.NODE_ENV\s*=\s*['"]production['"]/);
  });

  it('still refuses to start without an auth secret', () => {
    expect(appCjs).toMatch(/BETTER_AUTH_SECRET is not set; refusing to start/);
  });
});
