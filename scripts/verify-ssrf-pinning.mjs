// Offline regression of the actual SSRF guard and direct TLS/sitemap callers.
// All DNS, HTTP and TLS activity is mocked. The Undici interoperability test
// uses MockAgent with network access disabled.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import dns from 'node:dns/promises';
import tls from 'node:tls';
import { syncBuiltinESMExports } from 'node:module';
import { EventEmitter } from 'node:events';
import { pathToFileURL } from 'node:url';
import { Agent, MockAgent } from 'undici';
import { build } from 'esbuild';

const root=process.cwd(),temp=await fs.mkdtemp(path.join(root,'.ssrf-fixture-'));
const originalFetch=globalThis.fetch, originalLookup=dns.lookup, originalTlsConnect=tls.connect;
const originalRateDir=process.env.RATE_LIMIT_DIR;
process.env.RATE_LIMIT_DIR=path.join(temp,'rate-limit');
let checks=0;
function check(label,condition){assert.ok(condition,label);checks++;console.log('PASS',label);}
const PUBLIC4={address:'8.8.8.8',family:4},PUBLIC6={address:'2001:4860:4860::8888',family:6};
const PRIVATE={address:'127.0.0.1',family:4};
function lookupValue(lookup,host,options={}){
  return new Promise((resolve,reject)=>lookup(host,options,(err,address,family)=>err?reject(err):resolve(options.all?address:{address,family})));
}

try{
  await build({
    absWorkingDir:root,
    entryPoints:['src/server/lib/ssrf-guard.ts','src/lib/providers/tls-cert-health.ts','src/lib/providers/robots-sitemap.ts','src/server/api/ssl-check/POST.ts'],
    outdir:temp,outbase:'src',bundle:true,platform:'node',format:'esm',packages:'external',splitting:true,
    alias:{'@':path.join(root,'src')},logLevel:'silent',
  });
  const load=async file=>import(pathToFileURL(path.join(temp,file)).href);
  const guard=await load('server/lib/ssrf-guard.js');
  const {isPrivateOrReservedIp,makePinnedLookup,createSafeFetcher,createValidatedLookup,safeFetch,SsrfError}=guard;
  const {probeTlsCert}=await load('lib/providers/tls-cert-health.js');
  const {robotsSitemapProvider}=await load('lib/providers/robots-sitemap.js');
  const {default:sslCheck}=await load('server/api/ssl-check/POST.js');

  check('private and special-use IPv4 ranges rejected',[
    '0.0.0.0','10.0.0.1','100.64.0.1','127.0.0.1','169.254.169.254','172.16.0.1',
    '192.0.0.1','192.0.2.2','192.88.99.1','192.168.1.1','198.18.0.1','198.51.100.1',
    '203.0.113.1','224.0.0.1','255.255.255.255',
  ].every(isPrivateOrReservedIp));
  check('normal public IPv4/IPv6 remain eligible',!isPrivateOrReservedIp(PUBLIC4.address)&&!isPrivateOrReservedIp(PUBLIC6.address));
  check('expanded, mapped, local and special IPv6 rejected',[
    '::','::1','0:0:0:0:0:0:0:1','::ffff:127.0.0.1','::ffff:7f00:1',
    '0:0:0:0:0:ffff:7f00:1','::ffff:169.254.169.254','::192.0.2.1','fc00::1',
    'fd12::1','fe80::1','ff02::1','64:ff9b::7f00:1','2001::1','2001:db8::1','2002:7f00:1::1','3fff::1',
  ].every(isPrivateOrReservedIp));
  check('public IPv4 mapped address allowed by its IPv4 classification',!isPrivateOrReservedIp('::ffff:8.8.8.8'));
  check('invalid scoped/malformed addresses fail closed',isPrivateOrReservedIp('garbage')&&isPrivateOrReservedIp('fe80::1%eth0'));

  const pinned=makePinnedLookup('Fixture.Invalid.',[PUBLIC4,PUBLIC6]);
  check('lookup returns only public vetted addresses for original hostname',JSON.stringify(await lookupValue(pinned,'fixture.invalid',{all:true}))===JSON.stringify([PUBLIC4,PUBLIC6]));
  check('lookup honors requested family without DNS fallback',(await lookupValue(pinned,'fixture.invalid',{family:6})).address===PUBLIC6.address);
  await assert.rejects(lookupValue(pinned,'different.invalid',{}),SsrfError);
  check('unexpected connection hostname fails closed',true);
  await assert.rejects(lookupValue(makePinnedLookup('fixture.invalid',[PUBLIC4]),'fixture.invalid',{family:6}),SsrfError);
  check('missing requested family fails closed rather than re-resolving',true);
  assert.throws(()=>makePinnedLookup('fixture.invalid',[PUBLIC4,PRIVATE]),SsrfError);
  check('mixed public/private address sets rejected in full',true);

  let dnsCalls=0,requests=0;
  const rebinding=createSafeFetcher(async()=>{
    dnsCalls++;
    return dnsCalls===1?[PUBLIC4]:[PRIVATE];
  },async(url,init,lookup)=>{
    requests++;
    assert.equal(url,'https://fixture.invalid/path');
    assert.equal(new Headers(init.headers).get('Host'),null);
    assert.equal((await lookupValue(lookup,'fixture.invalid',{})).address,PUBLIC4.address);
    assert.equal((await lookupValue(lookup,'fixture.invalid',{})).address,PUBLIC4.address);
    return new Response('body remains readable');
  });
  const response=await rebinding('https://fixture.invalid/path',{headers:{Host:'untrusted.invalid'}});
  check('entry point pins validated address across simulated rebinding and preserves original URL/Host',requests===1&&dnsCalls===1&&await response.text()==='body remains readable');

  const blocked=createSafeFetcher(async()=>[PUBLIC4,PRIVATE],async()=>{throw new Error('must not request')});
  await assert.rejects(blocked('https://fixture.invalid/'),SsrfError);
  check('mixed DNS blocked before transport',true);
  for(const url of ['file:///etc/passwd','http://localhost./','http://127.1/','http://[0:0:0:0:0:0:0:1]/','https://user:pass@fixture.invalid/','https://fixture.invalid:8080/']){
    await assert.rejects(blocked(url),SsrfError);
  }
  check('private literals, shorthand, unsupported schemes, credentials and nonstandard ports fail closed',true);

  const resolved=[],connected=[];
  let cancelled=false;
  const redirect=createSafeFetcher(async host=>{resolved.push(host);return host==='first.invalid'?[PUBLIC4]:[PRIVATE]},async(url)=>{
    connected.push(url);
    return new Response(new ReadableStream({cancel(){cancelled=true}}),{status:302,headers:{Location:'https://blocked.invalid/path'}});
  });
  await assert.rejects(redirect('https://first.invalid/'),SsrfError);
  check('redirect destination resolves independently and private hop never connects',resolved.join(',')==='first.invalid,blocked.invalid'&&connected.length===1);
  check('discarded redirect body cancelled',cancelled);
  const hops=[];
  const publicRedirect=createSafeFetcher(async host=>host==='a.invalid'?[PUBLIC4]:[PUBLIC6],async(url,init,lookup)=>{
    const host=new URL(url).hostname;const address=(await lookupValue(lookup,host,{})).address;
    hops.push({url,address,auth:new Headers(init.headers).get('authorization'),cookie:new Headers(init.headers).get('cookie')});
    return hops.length===1?new Response('',{status:302,headers:{Location:'https://b.invalid/'}}):new Response('ok');
  });
  const publicResult=await publicRedirect('https://a.invalid/',{headers:{authorization:'Bearer fixture',cookie:'secret=fixture'}});
  check('public redirects each pin their own vetted address and cross-origin credentials stripped',await publicResult.text()==='ok'&&hops[0].address===PUBLIC4.address&&hops[1].address===PUBLIC6.address&&hops[1].auth===null&&hops[1].cookie===null);
  let limitCalls=0;
  const headOnly=createSafeFetcher(async()=>[PUBLIC4],async()=>{limitCalls++;return new Response(null,{status:301,headers:{Location:'http://127.0.0.1/'}})});
  const head=await headOnly('https://fixture.invalid/',{method:'HEAD',maxRedirects:0});
  check('HEAD status inspection preserves Location but does not follow it',head.status===301&&limitCalls===1);
  const abort=new AbortController();abort.abort();
  await assert.rejects(rebinding('https://fixture.invalid/',{signal:abort.signal}));
  check('already-aborted request does not resolve or connect',dnsCalls===1&&requests===1);

  // Exercise the actual production safeFetch adapter without a network:
  // global fetch must receive a real per-hop Undici Agent.
  let dispatch;
  dnsCalls=0;
  dns.lookup=async()=>{dnsCalls++;return [PUBLIC4]};
  globalThis.fetch=async(url,init)=>{
    assert.equal(new URL(url).hostname,'fixture.invalid');
    assert.equal(init.redirect,'manual');
    assert.ok(init.dispatcher instanceof Agent);
    dispatch=init.dispatcher;
    return new Response('fixture streamed response');
  };
  const realAdapter=await safeFetch('https://fixture.invalid/');
  check('production adapter uses actual Undici dispatcher, response still readable after graceful close',dispatch.closed&&dnsCalls===1&&await realAdapter.text()==='fixture streamed response');
  globalThis.fetch=async(_url,init)=>{dispatch=init.dispatcher;throw new Error('fixture transport failure')};
  await assert.rejects(safeFetch('https://fixture.invalid/'),/fixture transport failure/);
  check('production transport error destroys its dispatcher',dispatch.destroyed);

  // Node global fetch interoperates with the locked Undici Dispatcher, with
  // network access explicitly disabled by MockAgent.
  const mockAgent=new MockAgent();
  mockAgent.disableNetConnect();
  mockAgent.get('https://fixture.invalid').intercept({path:'/test',method:'GET'}).reply(200,'undici mock body');
  const undiciResult=await originalFetch('https://fixture.invalid/test',{dispatcher:mockAgent});
  check('locked Undici dispatcher compatible with Node fetch and body consumption (MockAgent)',await undiciResult.text()==='undici mock body');
  await mockAgent.close();

  // Direct certificate provider uses same pin and verified original name.
  let tlsCalls=0, tlsOpts, tlsLookup;
  dns.lookup=async()=>[PRIVATE];
  tls.connect=()=>{tlsCalls++;throw Error('must not connect')};
  syncBuiltinESMExports();
  check('TLS provider rejects private DNS before socket construction',await probeTlsCert('fixture.invalid')===null&&tlsCalls===0);
  dns.lookup=async()=>[PUBLIC4];
  tls.connect=(opts,callback)=>{
    tlsCalls++;tlsOpts=opts;
    const socket=new EventEmitter();
    Object.assign(socket,{authorized:false,authorizationError:'SELF_SIGNED_CERT_IN_CHAIN',
      getPeerCertificate:()=>({subject:{CN:'fixture.invalid'},issuer:{CN:'issuer.invalid'},subjectaltname:'DNS:fixture.invalid',valid_to:'Jan 01 2030 GMT',valid_from:'Jan 01 2020 GMT'}),
      destroy:()=>{}});
    (async()=>{tlsLookup=await lookupValue(opts.lookup,opts.host,{});callback()})();
    return socket;
  };
  syncBuiltinESMExports();
  const cert=await probeTlsCert('fixture.invalid');
  check('TLS provider pins public address and preserves original SNI/hostname verification',tlsCalls===1&&tlsOpts.servername==='fixture.invalid'&&tlsLookup.address===PUBLIC4.address&&cert?.hostnameMatches===true);

  // SSL inspector endpoint: its original-host TLS diagnostic may fail,
  // but www fallback must independently reject a private resolution.
  const sslDns=[],sslTls=[],sslHttp=[];
  dns.lookup=async host=>{sslDns.push(host);return host.startsWith('www.')?[PRIVATE]:[PUBLIC4]};
  tls.connect=opts=>{
    sslTls.push(opts.host);assert.equal(opts.servername,opts.host);assert.equal(typeof opts.lookup,'function');
    const socket=new EventEmitter();socket.destroy=()=>{};
    queueMicrotask(()=>socket.emit('error',new Error('fixture certificate unavailable')));
    return socket;
  };
  syncBuiltinESMExports();
  globalThis.fetch=async (url,init)=>{
    sslHttp.push(url);assert.ok(init.dispatcher instanceof Agent);
    return init.method==='HEAD'?new Response(null,{status:301,headers:{location:'https://fixture.invalid/'}}):
      new Response('discarded header probe body',{headers:{'strict-transport-security':'max-age=31536000'}});
  };
  const sslResponse={statusCode:200,body:null,status(code){this.statusCode=code;return this;},json(body){this.body=body;return this;}};
  await sslCheck({headers:{'x-forwarded-for':'192.0.2.99'},socket:{},body:{domain:'fixture.invalid'}},sslResponse);
  check('SSL endpoint validates www fallback independently and never opens private TLS socket',sslResponse.statusCode===200&&sslDns.includes('www.fixture.invalid')&&sslTls.join(',')==='fixture.invalid'&&sslResponse.body.tls.available===false);
  check('SSL endpoint HTTP probes use pinned dispatcher and do not follow status-inspection redirect',sslHttp.length===2);

  // Actual robots provider: untrusted sitemap directive and leaf URLs must
  // never be passed to the transport, while public fallback still works.
  const sitemapRequests=[];
  dns.lookup=async()=>[PUBLIC4];
  globalThis.fetch=async(url,init)=>{
    sitemapRequests.push(url);
    assert.ok(init.dispatcher instanceof Agent);
    const pathname=new URL(url).pathname;
    if(pathname==='/robots.txt')return new Response('User-agent: *\nSitemap: http://127.0.0.1/private.xml\n',{headers:{'content-type':'text/plain'}});
    if(pathname==='/sitemap.xml')return new Response('<?xml version="1.0"?><urlset><url><loc>http://169.254.169.254/private</loc></url><url><loc>https://fixture.invalid/public</loc></url></urlset>',{headers:{'content-type':'application/xml'}});
    return new Response(null,{status:200});
  };
  const sitemap=await robotsSitemapProvider.run('https://fixture.invalid/',undefined,new AbortController().signal);
  check('robots/sitemap provider refuses private derived URLs but retains legitimate public fallback',sitemap!==null&&sitemapRequests.some(url=>url.endsWith('/sitemap.xml'))&&!sitemapRequests.some(url=>/127\.0\.0\.1|169\.254\.169\.254/.test(url)));

  console.log('RESULT: '+checks+' SSRF pinning assertions passed (mock DNS/HTTP/TLS only)');
}finally{
  globalThis.fetch=originalFetch;dns.lookup=originalLookup;tls.connect=originalTlsConnect;syncBuiltinESMExports();
  if(originalRateDir===undefined)delete process.env.RATE_LIMIT_DIR;else process.env.RATE_LIMIT_DIR=originalRateDir;
  await fs.rm(temp,{recursive:true,force:true});
}
