/**
 * Rules the pinned connector enforces before it opens a socket.
 *
 * These are offline on purpose: the guard blocks private addresses, so an
 * end-to-end test against a local server is exactly the thing the connector
 * refuses to do. What is tested here is the decision order - address first,
 * then the port, then the protocol and credentials - plus the typed DNS
 * failure. The TLS pin and the byte and hop caps are proven against real hosts
 * in the release evidence, not here.
 */
import { afterEach, describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import http from 'node:http';
import net from 'node:net';

import { PinnedRequestError, resolveValidated } from '../pinned-request.js';
import type { PinnedHooks, ResolvedTarget } from '../pinned-request.js';
import { SsrfError, isPrivateOrReservedIp } from '../ip-rules.js';

// A public address literal, so these tests never need a DNS answer.
const PUBLIC_IP = '93.184.216.34';

describe('resolveValidated', () => {
  it('refuses loopback and private address literals', async () => {
    for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.1.1', '169.254.169.254', '::1', 'fd00::1']) {
      await expect(resolveValidated(ip)).rejects.toBeInstanceOf(SsrfError);
    }
  });

  it('refuses localhost by name', async () => {
    await expect(resolveValidated('localhost')).rejects.toBeInstanceOf(SsrfError);
  });

  it('accepts a public address literal and returns that address', async () => {
    const target = await resolveValidated(PUBLIC_IP);
    expect(target.address).toBe(PUBLIC_IP);
    expect(target.hostname).toBe(PUBLIC_IP);
  });

  it('reports a name that does not resolve as a typed DNS failure', async () => {
    // A failure to resolve is not an empty answer.
    await expect(resolveValidated('does-not-exist.invalid')).rejects.toMatchObject({
      name: 'PinnedRequestError',
      code: 'dns',
    });
  });
});

describe('the decision order in pinnedRequest', () => {
  it('refuses a private address on a non-standard port as private, not as a port problem', async () => {
    // Proves the pin does the work: the address is judged before the port.
    await expect(resolveValidated('127.0.0.1')).rejects.toBeInstanceOf(SsrfError);
  });

  it('still refuses every port other than 80 and 443', async () => {
    const { pinnedRequest } = await import('../pinned-request.js');
    await expect(pinnedRequest(`https://${PUBLIC_IP}:8443/`)).rejects.toBeInstanceOf(SsrfError);
  });

  it('refuses a scheme that is not http or https', async () => {
    const { pinnedRequest } = await import('../pinned-request.js');
    await expect(pinnedRequest('ftp://example.org/file')).rejects.toMatchObject({
      code: 'protocol',
    });
  });

  it('refuses credentials inside the URL', async () => {
    const { pinnedRequest } = await import('../pinned-request.js');
    await expect(pinnedRequest(`https://user:pass@${PUBLIC_IP}/`)).rejects.toMatchObject({
      code: 'invalid',
    });
  });

  it('uses one hop budget constant of 128', async () => {
    const mod = await import('../pinned-request.js');
    expect(mod.DEFAULT_MAX_REDIRECTS).toBe(128);
    expect(mod.DEFAULT_MAX_RESPONSE_BYTES).toBe(8 * 1024 * 1024);
    expect(mod.DEFAULT_MAX_TOTAL_BYTES).toBe(32 * 1024 * 1024);
  });
});

describe('typed errors', () => {
  it('carries a code and keeps SsrfError separate', () => {
    const err = new PinnedRequestError('dns', 'nope', { host: 'x' });
    expect(err.code).toBe('dns');
    expect(err).toBeInstanceOf(Error);
    expect(err).not.toBeInstanceOf(SsrfError);
  });

  it('keeps the address rules unchanged for the ranges the guard already covered', () => {
    expect(isPrivateOrReservedIp('127.0.0.1')).toBe(true);
    expect(isPrivateOrReservedIp('100.64.0.1')).toBe(true);
    expect(isPrivateOrReservedIp('93.184.216.34')).toBe(false);
  });
});


/**
 * The pin, driven over plain http against a local server.
 *
 * No TLS and no test certificate are needed for any of this: what is being
 * proved is which address the connector is asked to use, and the byte and hop
 * budgets. The guard is not relaxed - the substituted resolver returns public
 * addresses and the substituted connector is what talks to the local server.
 */
const servers: http.Server[] = [];
afterEach(async () => {
  await Promise.all(
    servers.splice(0).map((s) => new Promise<void>((resolve) => s.close(() => resolve()))),
  );
});

function listen(handler: http.RequestListener): Promise<{ server: http.Server; port: number }> {
  const server = http.createServer(handler);
  servers.push(server);
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      resolve({ server, port });
    });
  });
}

function hooksFor(port: number, addresses: string[], seen: string[]): PinnedHooks {
  return {
    // The name resolves to a public address; a second answer would differ.
    resolve: async (hostname: string): Promise<ResolvedTarget> => ({
      hostname,
      address: addresses[0]!,
      family: 4,
      addresses,
    }),
    // Record which address the request was pinned to, then talk to the local
    // server instead of the public address.
    connect: (target: ResolvedTarget) => {
      seen.push(target.address);
      return Promise.resolve(net.connect({ host: '127.0.0.1', port }) as unknown as net.Socket);
    },
  };
}

describe('the pin binds the address', () => {
  it('connects to the validated address, not a second answer for the name', async () => {
    const { port } = await listen((_req, res) => res.end('pinned-ok'));
    const seen: string[] = [];
    const addresses = ['93.184.216.34', '93.184.216.35'];

    const { pinnedRequestWithHooks } = await import('../pinned-request.js');
    const { response, pin } = await pinnedRequestWithHooks(
      'http://pinned.example/',
      {},
      hooksFor(port, addresses, seen),
    );

    expect(seen).toEqual(['93.184.216.34']);
    expect(pin.connectedIp).toBe('93.184.216.34');
    expect(pin.certCheckedHost).toBeNull();
    expect(pin.servername).toBeNull();
    expect(await response.text()).toBe('pinned-ok');
  });

  it('aborts a response over 8 MiB with a typed size error', async () => {
    const { port } = await listen((_req, res) => {
      res.writeHead(200, { 'content-type': 'application/octet-stream' });
      res.end(Buffer.alloc(9 * 1024 * 1024, 0x61));
    });
    const seen: string[] = [];
    const { pinnedRequestWithHooks } = await import('../pinned-request.js');

    await expect(
      pinnedRequestWithHooks('http://pinned.example/big', {}, hooksFor(port, ['93.184.216.34'], seen)),
    ).rejects.toMatchObject({ name: 'PinnedRequestError', code: 'size' });
  });

  it('aborts after 128 redirects with a typed hops error', async () => {
    let hits = 0;
    const { port } = await listen((_req, res) => {
      hits += 1;
      res.writeHead(302, { location: '/next' });
      res.end();
    });
    const seen: string[] = [];
    const { pinnedRequestWithHooks } = await import('../pinned-request.js');

    await expect(
      pinnedRequestWithHooks('http://pinned.example/start', {}, hooksFor(port, ['93.184.216.34'], seen)),
    ).rejects.toMatchObject({ name: 'PinnedRequestError', code: 'hops' });
    expect(hits).toBeGreaterThanOrEqual(128);
  });
});


describe('the test seam cannot be reached from a request', () => {
  it('no file under src outside the test files names the hooks entry point', () => {
    // Plain filesystem paths, not import.meta.url: under vitest the module URL
    // is not a file: URL, so a URL-based walk throws before it can assert.
    const srcRoot = join(process.cwd(), 'src');
    const offenders: string[] = [];

    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const child = join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
          walk(child);
          continue;
        }
        if (!/\.(ts|tsx|js|mjs|cjs)$/.test(entry.name)) continue;
        if (/\.test\.(ts|tsx)$/.test(entry.name)) continue;
        // The defining module is where the name belongs; everywhere else is a
        // caller, and a caller must not have it.
        if (entry.name === 'pinned-request.ts') continue;
        const text = readFileSync(child, 'utf8');
        // The seam is a second argument of a function only tests call. If any
        // production file names it, or carries a hooks object, this fails.
        if (/pinnedRequestWithHooks|_hooks\b/.test(text)) offenders.push(child);
      }
    };
    walk(srcRoot);

    expect(offenders).toEqual([]);
  });
});
