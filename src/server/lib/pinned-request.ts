/**
 * Pinned outbound HTTP(S): the address we validated is the address we connect
 * to, and the certificate is checked against the host, not the address.
 *
 * The old path (ssrf-guard.safeFetch) resolved a hostname, validated every
 * address, and then called plain fetch(url) - which resolved the name a second
 * time. A DNS answer that changed between the two lookups moved the connection
 * to an address the guard never saw: the classic rebinding window. Everything
 * here exists to close that window and to make every way it can fail a typed,
 * terminal failure.
 *
 * Shape of one request:
 *   1. resolve once (dns.lookup, all addresses), validate every address;
 *   2. pick one address and connect to it - TLS with servername set to the
 *      validated host and the chain checked against that host, or a plain
 *      socket for http;
 *   3. send the request over that socket with node:http, never through a fetch
 *      layer that could resolve again;
 *   4. follow redirects manually, re-resolving and re-validating each hop, up
 *      to 128 hops, with one AbortSignal shared across all of them;
 *   5. cap each response at 8 MiB and the whole operation at 32 MiB.
 *
 * There is no retry, no second address, no fallback to fetch, and no user-agent
 * or viewport substitution anywhere on this path. On failure it throws a typed
 * PinnedRequestError (or SsrfError for a blocked address) and the caller sees
 * the failure.
 */
import dns from 'node:dns/promises';
import http from 'node:http';
import net from 'node:net';
import tls from 'node:tls';
import { brotliDecompressSync, gunzipSync, inflateSync } from 'node:zlib';

import { isPrivateOrReservedIp, SsrfError } from './ip-rules.js';

export type PinnedErrorCode =
  | 'dns'
  | 'connect'
  | 'tls'
  | 'pin-mismatch'
  | 'size'
  | 'hops'
  | 'aborted'
  | 'protocol'
  | 'invalid'
  | 'blocked'
  | 'decode';

export class PinnedRequestError extends Error {
  readonly code: PinnedErrorCode;
  readonly detail?: Record<string, unknown>;

  constructor(code: PinnedErrorCode, message: string, detail?: Record<string, unknown>) {
    super(message);
    this.name = 'PinnedRequestError';
    this.code = code;
    if (detail) this.detail = detail;
  }
}

export const DEFAULT_MAX_REDIRECTS = 128;
export const DEFAULT_MAX_RESPONSE_BYTES = 8 * 1024 * 1024;
export const DEFAULT_MAX_TOTAL_BYTES = 32 * 1024 * 1024;

export interface ResolvedTarget {
  /** The hostname as written in the URL, lower-cased. */
  hostname: string;
  /** The address the request will be connected to. */
  address: string;
  family: number;
  /** Every address the name resolved to, all of them validated. */
  addresses: string[];
}

/**
 * Resolve a hostname once and validate every address it returned.
 *
 * Returns the single address the request must connect to. Throws SsrfError for
 * a localhost/private/reserved target and PinnedRequestError('dns') when the
 * name cannot be resolved at all - a failure to resolve is not an empty answer.
 */
export async function resolveValidated(hostname: string): Promise<ResolvedTarget> {
  const clean = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!clean || clean === 'localhost' || clean.endsWith('.localhost')) {
    throw new SsrfError('Localhost targets are not allowed.');
  }
  if (net.isIP(clean) !== 0) {
    if (isPrivateOrReservedIp(clean)) {
      throw new SsrfError('Private or reserved IP targets are not allowed.');
    }
    return { hostname: clean, address: clean, family: net.isIP(clean), addresses: [clean] };
  }

  let records: Array<{ address: string; family: number }>;
  try {
    records = await dns.lookup(clean, { all: true });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code ?? 'EAI_AGAIN';
    throw new PinnedRequestError('dns', `DNS lookup failed for ${clean}`, { host: clean, code });
  }
  if (!records || records.length === 0) {
    throw new PinnedRequestError('dns', `No DNS records found for host: ${clean}`, {
      host: clean,
      code: 'ENODATA',
    });
  }
  for (const rec of records) {
    if (isPrivateOrReservedIp(rec.address)) {
      throw new SsrfError('Target resolves to a private or reserved IP address.');
    }
  }

  // One address, chosen once. No fallback to the others on failure: a second
  // address is a second thing to validate, and a retry is how a pin stops
  // being a pin.
  const chosen = records[0]!;
  return {
    hostname: clean,
    address: chosen.address,
    family: chosen.family,
    addresses: records.map((r) => r.address),
  };
}

function tlsErrorCode(err: NodeJS.ErrnoException): PinnedErrorCode {
  const code = err.code ?? '';
  if (code === 'ERR_TLS_CERT_ALTNAME_INVALID') return 'pin-mismatch';
  return 'tls';
}

/**
 * Open a socket to the address that was validated.
 *
 * For https the handshake sets servername to the validated host and checks the
 * chain against that host, so a certificate that is valid for the address but
 * not for the host is refused, and a second resolution cannot redirect us.
 */
export function connectPinned(
  target: ResolvedTarget,
  port: number,
  useTls: boolean,
  signal?: AbortSignal,
): Promise<net.Socket | tls.TLSSocket> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new PinnedRequestError('aborted', 'Request aborted before connecting'));
      return;
    }

    let settled = false;
    let socket: net.Socket | tls.TLSSocket | undefined;

    const finish = (err?: Error) => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener('abort', onAbort);
      if (err) {
        socket?.destroy();
        reject(err);
      } else if (socket) {
        resolve(socket);
      }
    };

    const onAbort = () => finish(new PinnedRequestError('aborted', 'Request aborted while connecting'));

    if (useTls) {
      socket = tls.connect(
        {
          host: target.address,
          port,
          servername: target.hostname,
          rejectUnauthorized: true,
          ALPNProtocols: ['http/1.1'],
          checkServerIdentity: (_host, cert) => tls.checkServerIdentity(target.hostname, cert),
        },
        () => finish(),
      );
    } else {
      socket = net.connect({ host: target.address, port }, () => finish());
    }

    signal?.addEventListener('abort', onAbort, { once: true });
    socket?.once('error', (err: NodeJS.ErrnoException) => {
      const code = useTls ? tlsErrorCode(err) : 'connect';
      finish(
        new PinnedRequestError(code, `Connection to ${target.address} failed for ${target.hostname}`, {
          host: target.hostname,
          connectedIp: target.address,
          code: err.code ?? null,
        }),
      );
    });
  });
}

/**
 * Test seams. Production callers never pass these: the resolver and the
 * connector are the two things a test needs to substitute so it can drive the
 * pin without a public host and without a test certificate. Nothing here
 * relaxes the address rules - a substituted resolver still has to return an
 * address the real connector would accept, and the substitution exists only in
 * the test process.
 */
export interface PinnedHooks {
  resolve?: (hostname: string) => Promise<ResolvedTarget>;
  connect?: (
    target: ResolvedTarget,
    port: number,
    useTls: boolean,
    signal?: AbortSignal,
  ) => Promise<net.Socket | tls.TLSSocket>;
}

/**
 * The hooks are a separate argument of a separate function on purpose. No
 * request value can reach them: pinnedRequest - the only entry point the rest
 * of the server imports - takes no hooks at all and passes this empty object.
 * pinnedRequestWithHooks is not re-exported from ssrf-guard, and a test asserts
 * that nothing under src outside the test files names it.
 */
const NO_HOOKS: PinnedHooks = Object.freeze({});

export interface PinnedOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string | Buffer | null;
  signal?: AbortSignal;
  maxRedirects?: number;
  maxResponseBytes?: number;
  maxTotalBytes?: number;
  timeoutMs?: number;
}

export interface PinRecord {
  host: string;
  connectedIp: string;
  /** The host the certificate chain was checked against. Null for plain http. */
  certCheckedHost: string | null;
  /** The SNI name presented in the handshake. Null for plain http. */
  servername: string | null;
  hops: number;
  bytes: number;
  status: number;
}

export interface PinnedResult {
  response: Response;
  pin: PinRecord;
}

interface RawResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: Buffer;
}


/**
 * Decode a response body according to its content-encoding.
 *
 * The pinned transport writes the request by hand, so it also owns what the
 * fetch layer used to do for us. A caller that asks for gzip, deflate or br
 * gets compressed wire bytes back, and handing those to a caller as text made
 * every audit of a compressing site parse binary as HTML. Decoding is capped
 * at the same per-response limit as the wire read, so a compression bomb is a
 * terminal size error rather than an allocation.
 */
export function decodeBody(wire: Buffer, encoding: string, maxDecoded: number): Buffer {
  const enc = encoding.trim().toLowerCase();
  if (!enc || enc === 'identity') return wire;
  const opts = { maxOutputLength: maxDecoded };
  try {
    if (enc.includes('br')) return brotliDecompressSync(wire, opts);
    if (enc.includes('gzip') || enc.includes('x-gzip')) return gunzipSync(wire, opts);
    if (enc.includes('deflate')) return inflateSync(wire, opts);
    // An encoding we cannot decode is a terminal failure, not a pass-through:
    // handing compressed bytes to a caller as if they were the page produces a
    // confident audit of nothing.
    throw new PinnedRequestError('decode', 'Unsupported content encoding', { encoding: enc, scope: 'response' });
  } catch (err) {
    if (err instanceof Error && /maxOutputLength|buffer/i.test(err.message)) {
      throw new PinnedRequestError('size', `Decoded response exceeded ${maxDecoded} bytes`, {
        limit: maxDecoded,
        scope: 'response',
      });
    }
    // The body could not be decoded. Same rule: fail, never pretend.
    throw new PinnedRequestError('decode', 'Response body could not be decoded', { encoding: enc, scope: 'response' });
  }
}

/** One request over the pinned socket, with the per-response byte cap. */
function requestOnce(
  target: ResolvedTarget,
  url: URL,
  opts: PinnedOptions,
  budget: { bytes: number; maxTotal: number },
  hooks: PinnedHooks,
): Promise<RawResponse> {
  const connect = hooks.connect ?? connectPinned;
  const useTls = url.protocol === 'https:';
  const port = Number(url.port || (useTls ? 443 : 80));
  const maxResponse = opts.maxResponseBytes ?? DEFAULT_MAX_RESPONSE_BYTES;
  const method = (opts.method ?? 'GET').toUpperCase();

  return connect(target, port, useTls, opts.signal).then(
    (socket) =>
      new Promise<RawResponse>((resolve, reject) => {
        const headers: Record<string, string> = {
          host: url.host,
          connection: 'close',
          ...(opts.headers ?? {}),
        };

        const req = http.request({
          method,
          host: target.hostname,
          port,
          path: `${url.pathname}${url.search}`,
          headers,
          createConnection: () => socket as net.Socket,
          signal: opts.signal,
        });

        req.on('error', (err: NodeJS.ErrnoException) => {
          if (err.name === 'AbortError' || opts.signal?.aborted) {
            reject(new PinnedRequestError('aborted', 'Request aborted', { host: target.hostname }));
            return;
          }
          reject(
            new PinnedRequestError('connect', `Request to ${target.hostname} failed`, {
              host: target.hostname,
              code: err.code ?? null,
            }),
          );
        });

        req.on('response', (res) => {
          const chunks: Buffer[] = [];
          let size = 0;

          res.on('data', (chunk: Buffer) => {
            size += chunk.length;
            budget.bytes += chunk.length;
            if (size > maxResponse) {
              res.destroy();
              req.destroy();
              reject(
                new PinnedRequestError('size', `Response exceeded ${maxResponse} bytes`, {
                  host: target.hostname,
                  limit: maxResponse,
                  scope: 'response',
                }),
              );
              return;
            }
            if (budget.bytes > budget.maxTotal) {
              res.destroy();
              req.destroy();
              reject(
                new PinnedRequestError('size', `Transfer exceeded ${budget.maxTotal} bytes`, {
                  host: target.hostname,
                  limit: budget.maxTotal,
                  scope: 'aggregate',
                }),
              );
              return;
            }
            chunks.push(chunk);
          });

          res.on('end', () => {
            const flat: Record<string, string> = {};
            for (const [key, value] of Object.entries(res.headers)) {
              if (value === undefined) continue;
              flat[key] = Array.isArray(value) ? value.join(', ') : String(value);
            }
            const wire = Buffer.concat(chunks);
            let body: Buffer;
            try {
              body = decodeBody(wire, String(flat['content-encoding'] ?? ''), maxResponse);
            } catch (err) {
              reject(err);
              return;
            }
            if (body.length > maxResponse) {
              reject(
                new PinnedRequestError('size', `Decoded response exceeded ${maxResponse} bytes`, {
                  host: target.hostname,
                  limit: maxResponse,
                  scope: 'response',
                }),
              );
              return;
            }
            resolve({
              status: res.statusCode ?? 0,
              statusText: res.statusMessage ?? '',
              headers: flat,
              body,
            });
          });

          res.on('error', (err: Error) => {
            reject(
              new PinnedRequestError('connect', `Response stream failed for ${target.hostname}`, {
                host: target.hostname,
                message: err.message,
              }),
            );
          });
        });

        if (opts.body) req.write(opts.body);
        req.end();
      }),
  );
}

/**
 * One pinned HTTP(S) request, following redirects by hand.
 *
 * Every hop is resolved once and validated; the connection always goes to the
 * address that was validated for that hop. The returned pin record names the
 * address that was connected to and the host the certificate was checked
 * against, so a later reader can see the pin held.
 */
/** The only request entry point the server uses. It cannot carry hooks. */
export async function pinnedRequest(url: string, opts: PinnedOptions = {}): Promise<PinnedResult> {
  return pinnedRequestWithHooks(url, opts, NO_HOOKS);
}

/**
 * @internal Test-only entry point. Not re-exported from ssrf-guard, and no
 * handler imports this module for anything but the error type and the resolver.
 */
export async function pinnedRequestWithHooks(
  url: string,
  opts: PinnedOptions,
  hooks: PinnedHooks,
): Promise<PinnedResult> {
  const maxRedirects = opts.maxRedirects ?? DEFAULT_MAX_REDIRECTS;
  const budget = { bytes: 0, maxTotal: opts.maxTotalBytes ?? DEFAULT_MAX_TOTAL_BYTES };
  let currentUrl = url;
  let lastPin: PinRecord | null = null;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    let parsed: URL;
    try {
      parsed = new URL(currentUrl);
    } catch {
      throw new PinnedRequestError('invalid', 'Invalid target URL.');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new PinnedRequestError('protocol', 'Unsupported URL protocol.');
    }
    if (parsed.username || parsed.password) {
      throw new PinnedRequestError('invalid', 'Credentials in URL are not allowed.');
    }
    // Address first, so a private address is refused as private whatever port
    // it asked for - the pin is what stops the request, not the port number.
    const target = await (hooks.resolve ?? resolveValidated)(parsed.hostname);

    // Port policy is unchanged and deliberate: 80 and 443 only. That is a
    // separate decision from the pin (see src/lib/url-validation.ts and the
    // 4999f3a guard commit), and it is enforced here as well as at validation.
    if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
      throw new SsrfError('Non-standard HTTP/HTTPS ports are not allowed.');
    }
    const raw = await requestOnce(target, parsed, opts, budget, hooks);
    lastPin = {
      host: target.hostname,
      connectedIp: target.address,
      certCheckedHost: parsed.protocol === 'https:' ? target.hostname : null,
      servername: parsed.protocol === 'https:' ? target.hostname : null,
      hops: hop,
      bytes: budget.bytes,
      status: raw.status,
    };

    if (raw.status >= 300 && raw.status < 400) {
      const location = raw.headers.location;
      if (!location) {
        return { response: toResponse(raw, opts.method), pin: lastPin };
      }
      if (hop >= maxRedirects) {
        // Terminal: a chain longer than the budget fails, it does not hand the
        // caller a 3xx and hope they notice.
        throw new PinnedRequestError('hops', `Exceeded ${maxRedirects} redirects`, {
          limit: maxRedirects,
          host: target.hostname,
        });
      }
      try {
        currentUrl = new URL(location, currentUrl).toString();
      } catch {
        throw new PinnedRequestError('invalid', 'Redirect location is not a valid URL.', {
          host: target.hostname,
        });
      }
      continue;
    }

    return { response: toResponse(raw, opts.method), pin: lastPin };
  }

  throw new PinnedRequestError('hops', `Exceeded ${maxRedirects} redirects`, { limit: maxRedirects });
}

function toResponse(raw: RawResponse, method?: string): Response {
  const nullBody = (method ?? 'GET').toUpperCase() === 'HEAD' || raw.status === 204 || raw.status === 304;
  return new Response(nullBody ? null : new Uint8Array(raw.body), {
    status: raw.status,
    statusText: raw.statusText,
    headers: raw.headers,
  });
}

/** Convenience wrapper that also returns the pin record for the audit trail. */
export async function pinnedFetchWithPin(url: string, opts: PinnedOptions = {}): Promise<PinnedResult> {
  if (!opts.signal && opts.timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error('pinned-timeout')), opts.timeoutMs);
    try {
      return await pinnedRequest(url, { ...opts, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }
  return pinnedRequest(url, opts);
}
