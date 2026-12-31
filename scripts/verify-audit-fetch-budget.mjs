// Local regression: real previous/current guard, probe and pre-scan gate, mocked transport.
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import dns from 'node:dns/promises';
import {syncBuiltinESMExports} from 'node:module';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=process.cwd(),temp=await fs.mkdtemp(path.join(root,'.audit-budget-fixture-'));
const originalFetch=globalThis.fetch, originalLookup=dns.lookup;
Object.assign(process.env,{DB_HOST:'127.0.0.1',DB_PORT:'1',DB_USER:'local_fixture',DB_PASSWORD:'local_fixture',DB_NAME:'local_fixture',BETTER_AUTH_URL:'http://127.0.0.1',BETTER_AUTH_SECRET:'local-fixture-only-not-a-real-secret-32bytes'});
globalThis.fetch=async()=>{throw new Error('External fetch prohibited in fixture')};
const resolve=async()=>[{address:'8.8.8.8',family:4}];
const url='https://fixture.invalid/';
let checks=0;
function check(name,condition){assert.ok(condition,name);console.log('PASS',name);checks++;}
try{
  // The parent is the precise baseline with per-response cap but no aggregate scope.
  const baseline=execFileSync('git',['show','6f34fc54dc8410193fea37c8884bec74e2814a50:src/server/lib/ssrf-guard.ts'],{encoding:'utf8'});
  await fs.writeFile(path.join(temp,'baseline.ts'),baseline);
  await build({absWorkingDir:root,entryPoints:[path.join(temp,'baseline.ts')],outfile:path.join(temp,'old.mjs'),bundle:true,platform:'node',format:'esm',packages:'external',logLevel:'silent'});
  await build({absWorkingDir:root,entryPoints:['src/server/lib/ssrf-guard.ts','src/server/api/audit/POST.ts','src/lib/pre-scan-gate.ts','src/lib/providers/robots-sitemap.ts'],outdir:temp,outbase:'src',bundle:true,platform:'node',format:'esm',packages:'external',splitting:true,alias:{'@':path.join(root,'src')},logLevel:'silent'});
  const load=async p=>import(pathToFileURL(path.join(temp,p)).href);
  const old=await load('old.mjs');
  const current=await load('server/lib/ssrf-guard.js');
  const probeModule=await load('server/api/audit/POST.js');
  const gate=await load('lib/pre-scan-gate.js');
  const {robotsSitemapProvider}=await load('lib/providers/robots-sitemap.js');
  const {withAuditFetchBudget,createSafeFetcher,AuditResourceBudgetError,ResponseTooLargeError,assertAuditFetchBudget}=current;
  const oldFetch=old.createSafeFetcher(resolve,async()=>new Response('123456'));
  const oldResults=await Promise.all([oldFetch(url),oldFetch(url)]);
  check('exact old guard admits two 6-byte responses over proposed 10-byte aggregate', (await oldResults[0].text()).length+(await oldResults[1].text()).length===12);

  const sf=createSafeFetcher(resolve,async()=>new Response('123456'));
  await withAuditFetchBudget(async()=>{
    const outcomes=await Promise.allSettled([sf(url),sf(url)]);
    check('concurrent chunks cannot exceed shared budget',outcomes.filter(r=>r.status==='fulfilled').length<=1&&outcomes.some(r=>r.status==='rejected'&&r.reason instanceof AuditResourceBudgetError));
    assert.throws(()=>assertAuditFetchBudget(),AuditResourceBudgetError);
  },{bytes:10,hops:10});
  await Promise.all([
    withAuditFetchBudget(async()=>{check('parallel audit A has independent full budget',await(await sf(url)).text()==='123456');},{bytes:6,hops:2}),
    withAuditFetchBudget(async()=>{check('parallel audit B has independent full budget',await(await sf(url)).text()==='123456');},{bytes:6,hops:2}),
  ]);
  await withAuditFetchBudget(async()=>{
    check('nested probe reuses outer budget',await withAuditFetchBudget(async()=>await(await sf(url)).text())==='123456');
    await assert.rejects(sf(url),AuditResourceBudgetError);
  },{bytes:10,hops:10});
  check('budget not leaked into next unrelated call',await(await sf(url)).text()==='123456');
  let scopePending,scopeCanceled=false;
  const abandoned=createSafeFetcher(resolve,async()=>new Response(new ReadableStream({cancel(){scopeCanceled=true;}})));
  await withAuditFetchBudget(async()=>{
    scopePending=abandoned(url).catch(error=>error);
    await new Promise(resolve=>setImmediate(resolve));
  },{bytes:10,hops:10});
  check('scope completion aborts abandoned reader',String(await scopePending).includes('audit-fetch-scope-ended')&&scopeCanceled);

  let canceled=false;
  const slow=new ReadableStream({cancel(){canceled=true;}});
  const stalled=createSafeFetcher(resolve,async()=>new Response(slow));
  await withAuditFetchBudget(async()=>{
    const result=await Promise.allSettled([stalled(url),sf(url)]);
    check('budget refusal aborts another pending reader',result.every(r=>r.status==='rejected'&&r.reason instanceof AuditResourceBudgetError)&&canceled);
  },{bytes:5,hops:10});
  let hops=0;
  const redirect=createSafeFetcher(resolve,async()=>{hops++;return new Response(null,{status:302,headers:{location:'/next'}});});
  await withAuditFetchBudget(async()=>{await assert.rejects(redirect(url),AuditResourceBudgetError);},{bytes:10,hops:2});
  check('redirect hops count; no third transport after exhaustion',hops===2);
  let dnsStarted=false,transport=false;
  const unresolved=createSafeFetcher(async()=>{dnsStarted=true;return new Promise(()=>{});},async()=>{transport=true;return new Response('bad');});
  await withAuditFetchBudget(async()=>{
    const result=await Promise.allSettled([unresolved(url),sf(url)]);
    check('unresolved DNS await returns on shared abort; no transport after abort',dnsStarted&&!transport&&result[0].status==='rejected'&&result[0].reason instanceof AuditResourceBudgetError);
  },{bytes:5,hops:10});
  // Actual raw probe, pinned mocked DNS + fetch; no real DNS, HTTP, third-party API or model.
  dns.lookup=resolve;syncBuiltinESMExports();
  let rawCanceled=false,requests=0;
  globalThis.fetch=async(input,init)=>{
    requests++;
    if(init.method==='HEAD')return new Response(null,{status:200});
    const target=new URL(input);
    if(target.pathname==='/'){
      return new Response(new ReadableStream({cancel(){rawCanceled=true;}}));
    }
    return new Response(new Uint8Array(12));
  };
  const result=await withAuditFetchBudget(()=>probeModule.probeUrl(url),{bytes:10,hops:20});
  check('actual raw probe reports distinct aggregate limit and cancels stalled sibling',result.failureReason==='budget'&&result.reachable===false&&rawCanceled&&requests>=3);
  const decision=gate.evaluatePreScanGate({originalHost:'fixture.invalid',finalUrl:url,statusCode:result.statusCode,failureReason:result.failureReason,pageTitle:null,html:'',contentLength:0});
  check('aggregate refusal is explicit no score',decision.go===false&&decision.gate==='budget'&&decision.message.includes('No scores'));
  let canceledOversize=false;
  globalThis.fetch=async(input,init)=>{
    if(init.method==='HEAD')return new Response(null,{status:200});
    if(new URL(input).pathname==='/')return new Response(new ReadableStream({cancel(){canceledOversize=true;}}));
    return new Response(new Uint8Array(current.MAX_DECODED_BODY_BYTES+1));
  };
  const oversize=await withAuditFetchBudget(()=>probeModule.probeUrl(url),{bytes:current.MAX_AUDIT_DECODED_BYTES,hops:20});
  check('individual oversized resource still distinct and aborts sibling group',oversize.failureReason==='oversize'&&canceledOversize);
  // Same budget on legitimate main/fallback probe, with a full valid response.
  globalThis.fetch=async(input,init)=>{
    const target=new URL(input);
    if(init.method==='HEAD')return new Response(null,{status:200});
    return new Response(target.pathname==='/'?'<html lang="en"><head><title>Fixture</title></head><body><h1>Fixture</h1></body></html>':target.pathname==='/robots.txt'?'User-agent: *\nDisallow:':'<urlset/>',{headers:{'Content-Type':target.pathname==='/'?'text/html':'text/plain'}});
  };
  const valid=await withAuditFetchBudget(()=>probeModule.probeUrl(url),{bytes:4096,hops:30});
  check('legitimate HTML retains its real title and full input',valid.reachable===true&&valid.pageTitle==='Fixture'&&valid.rawHtml.includes('<h1>Fixture</h1>'));
  let fallbackAttempts=0;
  globalThis.fetch=async(input,init)=>{
    const target=new URL(input);
    if(init.method==='HEAD' && target.hostname==='fixture.invalid'){
      fallbackAttempts++;throw Error('ECONNREFUSED');
    }
    if(init.method==='HEAD')return new Response(null,{status:200});
    return new Response(target.pathname==='/'?'<html lang="en"><head><title>Fallback</title></head><body><h1>Fallback</h1></body></html>':target.pathname==='/robots.txt'?'User-agent: *\nDisallow:':'<urlset/>',{headers:{'Content-Type':target.pathname==='/'?'text/html':'text/plain'}});
  };
  const fallback=await withAuditFetchBudget(()=>probeModule.probeUrl(url),{bytes:4096,hops:30});
  check('legitimate www fallback remains reachable across shared budget',fallbackAttempts>0&&fallback.reachable&&fallback.wwwFallbackUsed&&fallback.pageTitle==='Fallback');
  globalThis.fetch=async()=>new Response(new Uint8Array(12),{headers:{'Content-Type':'text/plain'}});
  await withAuditFetchBudget(async()=>{
    await assert.rejects(robotsSitemapProvider.run(url,undefined,new AbortController().signal),AuditResourceBudgetError);
    check('deep robots/sitemap provider reports unavailable rather than missing/clean evidence',true);
  },{bytes:10,hops:20});
  console.log('RESULT: '+checks+' aggregate resource assertions passed, mock transport only');
}finally{
  globalThis.fetch=originalFetch;dns.lookup=originalLookup;syncBuiltinESMExports();
  await fs.rm(temp,{recursive:true,force:true});
  // POST module creates an unref-less job-store maintenance interval.
  if(globalThis.__scanoraAuditJobsCleaner)clearInterval(globalThis.__scanoraAuditJobsCleaner);
}
