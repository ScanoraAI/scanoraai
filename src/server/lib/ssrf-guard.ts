/**
 * Server-side SSRF protection for outbound probes and fetches.
 *
 * Resolve each destination once, reject any non-public address, and install a
 * connection-level lookup that can return ONLY that validated set. Merely
 * checking DNS before a normal fetch is not sufficient (DNS can change
 * between validation and connection). Keep the original URL/hostname for
 * HTTP Host and TLS SNI/certificate verification.
 */
import dns from 'node:dns/promises';
import { AsyncLocalStorage } from 'node:async_hooks';
import net, { type LookupFunction } from 'node:net';
import { Agent } from 'undici';

export class SsrfError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SsrfError';
  }
}

/** Maximum actual decoded body size, independent of compressed Content-Length. */
export const MAX_DECODED_BODY_BYTES = 8 * 1024 * 1024;
export class ResponseTooLargeError extends Error {
  constructor() {
    super("The website response exceeded ScanoraAI’s 8 MiB decoded response limit.");
    this.name = 'ResponseTooLargeError';
  }
}

// Cumulative admitted decoded bytes and outbound hops for one page audit,
// including parallel probes, retries, redirects and the deep sitemap provider.
// This is not a total process-memory limit or a cap on third-party API data.
export const MAX_AUDIT_DECODED_BYTES = 32 * 1024 * 1024;
export const MAX_AUDIT_FETCH_HOPS = 128;
export class AuditResourceBudgetError extends Error {
  constructor() {
    super('The audit reached its aggregate direct-fetch resource limit. Unfinished checks are unavailable.');
    this.name = 'AuditResourceBudgetError';
  }
}
class AuditFetchBudget {
  readonly controller = new AbortController();
  bytes = 0;
  hops = 0;
  constructor(readonly maxBytes: number, readonly maxHops: number) {}
  reserve(bytes: number, hops = 0) {
    this.controller.signal.throwIfAborted();
    // Synchronous check + reservation: concurrent readers cannot spend the
    // same remaining allocation even when their streams interleave.
    if (bytes > this.maxBytes - this.bytes || hops > this.maxHops - this.hops) {
      const error = new AuditResourceBudgetError();
      this.controller.abort(error);
      throw error;
    }
    this.bytes += bytes;
    this.hops += hops;
  }
}
const auditBudget = new AsyncLocalStorage<AuditFetchBudget>();

export async function withAuditFetchBudget<T>(
  run: () => Promise<T>,
  limits = { bytes: MAX_AUDIT_DECODED_BYTES, hops: MAX_AUDIT_FETCH_HOPS },
  deadlineSignal?: AbortSignal,
): Promise<T> {
  // Nested raw-probe callers participate in the existing page's budget.
  if (auditBudget.getStore()) return run();
  const budget = new AuditFetchBudget(limits.bytes, limits.hops);
  const onDeadline = () => budget.controller.abort(deadlineSignal?.reason);
  if (deadlineSignal?.aborted) onDeadline();
  else deadlineSignal?.addEventListener('abort', onDeadline, { once: true });
  return auditBudget.run(budget, async () => {
    try { return await run(); }
    finally {
      deadlineSignal?.removeEventListener('abort', onDeadline);
      budget.controller.abort(new Error('audit-fetch-scope-ended'));
    }
  });
}
export function assertAuditFetchBudget(): void {
  auditBudget.getStore()?.controller.signal.throwIfAborted();
}

/** Reject an outstanding resolver wait on abort, without pretending to cancel OS DNS. */
async function abortable<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  signal.throwIfAborted();
  let abort!: () => void;
  const cancelled = new Promise<never>((_, reject) => {
    abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
  });
  try { return await Promise.race([promise, cancelled]); }
  finally { signal.removeEventListener('abort', abort); }
}

/** Fully consume the decoded body before returning any evidence. Never return partial content. */
export async function boundDecodedResponse(response: Response, signal: AbortSignal, maxBytes = MAX_DECODED_BODY_BYTES): Promise<Response> {
  if (!response.body) return response;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  const cancel = () => { void reader.cancel(signal.reason).catch(() => undefined); };
  signal.addEventListener('abort', cancel, { once: true });
  try {
    signal.throwIfAborted();
    for (;;) {
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      total += value.byteLength;
      // Charge every decoded chunk read, including unsuccessful attempts.
      auditBudget.getStore()?.reserve(value.byteLength);
      if (total > maxBytes) throw new ResponseTooLargeError();
      chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    const bounded = new Response(bytes, { status: response.status, statusText: response.statusText, headers: response.headers });
    // Preserve observed network metadata; constructing a Response would otherwise lose it.
    Object.defineProperties(bounded, {
      url: { value: response.url },
      redirected: { value: response.redirected },
      type: { value: response.type },
    });
    return bounded;
  } catch (error) {
    // Never wait indefinitely for an origin's cancellation acknowledgement.
    void reader.cancel(error).catch(() => undefined);
    throw error;
  } finally {
    signal.removeEventListener('abort', cancel);
    reader.releaseLock();
  }
}

type PublicAddress = { address: string; family: 4 | 6 };
type ResolveAddresses = (host: string) => Promise<PublicAddress[]>;
const MAX_FETCH_LIFETIME_MS = 40_000; // preserve the existing 33s slow-page retry header budget

function normalizeHost(hostname: string): string {
  return hostname.trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '');
}

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let out = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    out = (out << 8) | n;
  }
  return out >>> 0;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase().replace(/^\[|\]$/g, '');
  const version = net.isIP(clean);
  if (version === 0) return true;

  if (version === 4) {
    const n = ipv4ToInt(clean);
    if (n === null) return true;
    const o1 = (n >>> 24) & 0xff;
    const o2 = (n >>> 16) & 0xff;
    const o3 = (n >>> 8) & 0xff;
    if (o1 === 0 || o1 === 10 || o1 === 127) return true;
    if (o1 === 100 && o2 >= 64 && o2 <= 127) return true;
    if (o1 === 169 && o2 === 254) return true;
    if (o1 === 172 && o2 >= 16 && o2 <= 31) return true;
    if (o1 === 192 && o2 === 0 && (o3 === 0 || o3 === 2)) return true;
    if (o1 === 192 && o2 === 88 && o3 === 99) return true;
    if (o1 === 192 && o2 === 168) return true;
    if (o1 === 198 && (o2 === 18 || o2 === 19 || (o2 === 51 && o3 === 100))) return true;
    if (o1 === 203 && o2 === 0 && o3 === 113) return true;
    if (o1 >= 224) return true;
    return false;
  }

  // Canonicalize expanded and IPv4-mapped spellings, so equivalent addresses
  // cannot bypass the same policy by using a different textual representation.
  let canonical: string;
  try { canonical = new URL(`http://[${clean}]/`).hostname.slice(1, -1); }
  catch { return true; }
  const mapped = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(canonical);
  if (mapped) {
    const hi = parseInt(mapped[1]!, 16);
    const lo = parseInt(mapped[2]!, 16);
    return isPrivateOrReservedIp(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
  }
  // Only currently assigned global-unicast IPv6 space is eligible. Reject
  // documentation, tunneling and the IETF special-purpose block as well.
  const first = parseInt(canonical.split(':')[0] || '0', 16);
  const second = parseInt(canonical.split(':')[1] || '0', 16);
  if (!Number.isFinite(first) || first < 0x2000 || first > 0x3fff) return true;
  if (first === 0x2001 && (second < 0x200 || second === 0xdb8)) return true;
  if (first === 0x2002 || (first === 0x3fff && second < 0x1000)) return true;
  return false;
}

async function resolvePublicAddresses(hostname: string): Promise<PublicAddress[]> {
  const host = normalizeHost(hostname);
  if (!host || host === 'localhost' || host.endsWith('.localhost')) {
    throw new SsrfError('Localhost targets are not allowed.');
  }
  const literalFamily = net.isIP(host);
  if (literalFamily === 4 || literalFamily === 6) {
    if (isPrivateOrReservedIp(host)) throw new SsrfError('Private or reserved IP targets are not allowed.');
    return [{ address: host, family: literalFamily }];
  }

  let records: unknown;
  try { records = await dns.lookup(host, { all: true }); }
  catch { throw new SsrfError(`Could not resolve public IP for host: ${host}`); }
  return validatePublicAddresses(records);
}

function validatePublicAddresses(input: unknown): PublicAddress[] {
  if (!Array.isArray(input) || !input.length) throw new SsrfError('No public DNS records found for target.');
  const output: PublicAddress[] = [];
  for (const item of input) {
    const address = typeof item?.address === 'string' ? item.address : '';
    const family = net.isIP(address);
    if ((family !== 4 && family !== 6) || family !== item.family || isPrivateOrReservedIp(address)) {
      throw new SsrfError('Target resolves to a private or reserved IP address.');
    }
    if (!output.some(record=>record.address===address && record.family===family)) output.push({address, family});
  }
  return output;
}

/** Connect-time lookup: no resolver fallthrough, even for a different host or family. */
export function makePinnedLookup(hostname: string, vetted: readonly PublicAddress[]): LookupFunction {
  const expected = normalizeHost(hostname);
  const addresses = validatePublicAddresses(vetted);
  return (requestedHost, options, callback) => {
    const family = options.family === 'IPv4' ? 4 : options.family === 'IPv6' ? 6 : options.family;
    const eligible = !family ? addresses : addresses.filter(record=>record.family===family);
    if (normalizeHost(requestedHost) !== expected || !eligible.length) {
      const error = Object.assign(new SsrfError('Connection lookup does not match validated target addresses.'), {code:'ENOTFOUND'});
      callback(error, '', 0);
      return;
    }
    if (options.all) {
      callback(null, eligible.map(record=>({...record})));
      return;
    }
    callback(null, eligible[0]!.address, eligible[0]!.family);
  };
}

/** Also used by direct certificate inspection; preserves the original TLS SNI. */
export async function createValidatedLookup(hostname: string): Promise<LookupFunction> {
  return makePinnedLookup(hostname, await resolvePublicAddresses(hostname));
}

export async function assertPublicHostname(hostname: string): Promise<void> {
  await resolvePublicAddresses(hostname);
}

type SafeInit = RequestInit & { maxRedirects?: number };
type PinnedRequest = (url:string,init:RequestInit,lookup:LookupFunction)=>Promise<Response>;

async function requestWithPinnedLookup(url:string,init:RequestInit,lookup:LookupFunction):Promise<Response> {
  // A fresh per-hop dispatcher prevents a pooled connection to an older
  // address from bypassing validation. Do not set rejectUnauthorized=false.
  const dispatcher = new Agent({connections:1,pipelining:1,connect:{lookup}});
  try {
    const response = await fetch(url,{...init,redirect:'manual',dispatcher} as RequestInit & {dispatcher:Agent});
    // close() waits for in-flight body consumption without destroying the
    // stream. Do NOT await it before returning the response to its consumer.
    void dispatcher.close().catch(()=>dispatcher.destroy().catch(()=>undefined));
    return response;
  } catch (error) {
    void dispatcher.destroy().catch(()=>undefined);
    throw error;
  }
}

/** Test seam for the same policy as safeFetch, without making real requests. */
export function createSafeFetcher(resolveAddresses:ResolveAddresses, request:PinnedRequest) {
  return async (url:string,init:SafeInit={}):Promise<Response> => {
    const {maxRedirects=5,redirect:_ignoredRedirect,...restInit}=init;
    const limit=Number.isSafeInteger(maxRedirects)?Math.max(0,Math.min(maxRedirects,10)):5;
    const deadline=AbortSignal.timeout(MAX_FETCH_LIFETIME_MS);
    const budget=auditBudget.getStore();
    const signals=[deadline, ...(restInit.signal?[restInit.signal]:[]), ...(budget?[budget.controller.signal]:[])];
    const signal=AbortSignal.any(signals);
    let currentUrl=url;
    const headers=new Headers(restInit.headers);
    // HTTP Host is derived from the original request URL, not a caller or
    // the numeric connection destination.
    headers.delete('host');

    for(let hop=0;hop<=limit;hop++){
      signal.throwIfAborted();
      let parsed:URL;
      try { parsed=new URL(currentUrl); }
      catch { throw new SsrfError('Invalid target URL.'); }
      if(parsed.protocol!=='http:'&&parsed.protocol!=='https:')throw new SsrfError('Unsupported URL protocol.');
      if(parsed.username||parsed.password)throw new SsrfError('Credentials in URL are not allowed.');
      if(parsed.port&&parsed.port!=='80'&&parsed.port!=='443')throw new SsrfError('Non-standard HTTP/HTTPS ports are not allowed.');

      const host=normalizeHost(parsed.hostname);
      if(!host||host==='localhost'||host.endsWith('.localhost')||(net.isIP(host)!==0&&isPrivateOrReservedIp(host))){
        throw new SsrfError('Private or reserved IP targets are not allowed.');
      }
      budget?.reserve(0,1);
      const addresses=await abortable(resolveAddresses(host),signal);
      const lookup=makePinnedLookup(host,addresses);
      signal.throwIfAborted();
      const response=await request(parsed.href,{...restInit,headers:new Headers(headers),signal,redirect:'manual'},lookup);
      if(signal.aborted){void response.body?.cancel().catch(()=>undefined);signal.throwIfAborted();}

      if(response.status>=300&&response.status<400){
        const location=response.headers.get('location');
        if(!location||hop>=limit)return boundDecodedResponse(response,signal); // HEAD callers with maxRedirects=0 need status/Location
        void response.body?.cancel().catch(()=>undefined);
        let next:URL;
        try{next=new URL(location,parsed.href)}catch{throw new SsrfError('Invalid redirect URL.')}
        if(next.origin!==parsed.origin){
          headers.delete('authorization');
          headers.delete('cookie');
          headers.delete('proxy-authorization');
        }
        currentUrl=next.href;
        continue;
      }
      return boundDecodedResponse(response,signal);
    }
    throw new SsrfError('Too many redirects.');
  };
}

export const safeFetch = createSafeFetcher(resolvePublicAddresses,requestWithPinnedLookup);
