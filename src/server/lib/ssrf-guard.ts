/**
 * Server-side SSRF protection for outbound probes and fetches.
 *
 * Validates that a target hostname does not resolve to loopback, private,
 * link-local, CGNAT, or reserved IPv4/IPv6 ranges, and then makes the request
 * through the pinned connector: the address that was validated is the address
 * that is connected to, so a second DNS answer cannot move the connection.
 *
 * The address rules live in ./ip-rules.ts and the connector in
 * ./pinned-request.ts; this module is the stable surface the call sites use.
 */
import { isPrivateOrReservedIp, SsrfError } from './ip-rules.js';
import { DEFAULT_MAX_REDIRECTS, pinnedRequest, resolveValidated } from './pinned-request.js';
import type { PinnedOptions } from './pinned-request.js';

export { isPrivateOrReservedIp, SsrfError };
export type { PinnedOptions };

/**
 * Validate a hostname without making a request. Used by the probes that open
 * their own TLS socket (ssl-check, tls-cert-health); those should call
 * resolveValidated instead and connect to the address it returns.
 */
export async function assertPublicHostname(hostname: string): Promise<void> {
  await resolveValidated(hostname);
}

function headersToRecord(headers: HeadersInit | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!headers) return out;
  if (typeof Headers !== 'undefined' && headers instanceof Headers) {
    headers.forEach((value, key) => {
      out[key] = value;
    });
    return out;
  }
  if (Array.isArray(headers)) {
    for (const [key, value] of headers as Array<[string, string]>) out[key] = value;
    return out;
  }
  for (const [key, value] of Object.entries(headers as Record<string, string>)) {
    if (typeof value === 'string') out[key] = value;
  }
  return out;
}

/**
 * The outbound fetch every probe uses for a user-supplied target.
 *
 * Same signature as before, so call sites did not change, but the request now
 * goes through the pinned connector: one resolution per hop, connection to the
 * validated address, TLS with servername set to the validated host and the
 * chain checked against it, 8 MiB per response, 32 MiB per operation, 128
 * hops, one shared AbortSignal, typed terminal failures.
 */
export async function safeFetch(
  url: string,
  init: RequestInit & { maxRedirects?: number } = {},
): Promise<Response> {
  const { maxRedirects, redirect: _ignoredRedirect, headers, ...rest } = init as RequestInit & {
    maxRedirects?: number;
    redirect?: RequestRedirect;
  };

  const { response, pin } = await pinnedRequest(url, {
    method: rest.method ?? 'GET',
    headers: headersToRecord(headers),
    body: typeof rest.body === 'string' || Buffer.isBuffer(rest.body) ? (rest.body as string | Buffer) : null,
    signal: rest.signal ?? undefined,
    maxRedirects: maxRedirects ?? DEFAULT_MAX_REDIRECTS,
  });

  // The audit trail: which address was connected to and which host the
  // certificate was checked against. No headers, no body, no credentials.
  console.log(
    'outbound.pin ' +
      JSON.stringify({
        host: pin.host,
        connectedIp: pin.connectedIp,
        certCheckedHost: pin.certCheckedHost,
        servername: pin.servername,
        hops: pin.hops,
        bytes: pin.bytes,
        status: pin.status,
      }),
  );

  return response;
}
