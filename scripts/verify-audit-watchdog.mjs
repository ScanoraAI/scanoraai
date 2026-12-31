// Deterministic local test of actual POST handler/runner, no network,
// persistence, auth, or provider calls. Node 22+ VM modules/TS stripping.
// Run: node --experimental-vm-modules scripts/verify-audit-watchdog.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {stripTypeScriptTypes} from 'node:module';
import vm from 'node:vm';
import * as pathModule from 'node:path';
import * as cryptoModule from 'node:crypto';
import * as asyncHooks from 'node:async_hooks';
import * as net from 'node:net';

const file='src/server/api/audit/POST.ts';
const before=execFileSync('git',['show','42b2372119f21e635079df8cd0f7cb1ac47b4cf4:'+file],{encoding:'utf8'});
const after=readFileSync(file,'utf8');
const defer=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve}};
const drain=async()=>{for(let i=0;i<8;i++)await new Promise(setImmediate)};
let checks=0;
function check(label,condition){assert.ok(condition,label);checks++;console.log('PASS',label)}
function silent(){}

async function loadSource(source, imports, extras={}){
  const context=vm.createContext({
    console:{log:silent,info:silent,warn:silent,error:silent},
    URL,Headers,Response,ReadableStream,AbortController,AbortSignal,TextEncoder,TextDecoder,
    Date,Math,Promise,Buffer,Uint8Array,ArrayBuffer,
    setInterval:()=>1,clearInterval:silent,setTimeout,clearTimeout,
    fetch:()=>{throw Error('REAL FETCH FORBIDDEN')},...extras,
  });
  const cache=new Map();
  async function moduleFor(spec){
    assert.ok(Object.hasOwn(imports,spec),'unmocked import '+spec);
    if(!cache.has(spec)){
      const attrs=imports[spec];
      cache.set(spec,new vm.SyntheticModule(Object.keys(attrs),function(){
        for(const [k,v] of Object.entries(attrs))this.setExport(k,v);
      },{context,identifier:'mock:'+spec}));
    }
    return cache.get(spec);
  }
  const mod=new vm.SourceTextModule(stripTypeScriptTypes(source,{mode:'transform'}),{
    context,identifier:'actual-source',
    importModuleDynamically:async(spec)=>{
      const dep=await moduleFor(spec);
      if(dep.status==='unlinked')await dep.link(()=>{throw Error('nested mock import')});
      if(dep.status==='linked')await dep.evaluate();
      return dep;
    },
  });
  await mod.link(moduleFor);
  await mod.evaluate();
  return mod.namespace;
}

const target='https://fixture.invalid/';
const measure=()=>({go:true,probe:{},lh:null,lhMobile:null,challenge:null});
const report=()=>({domain:'fixture.invalid',scannedAt:'2026-12-31T10:00:00Z',scores:{overall:0},grades:{overall:'F'},signals:[]});

async function harness(source, phase){
  const delay=defer(), timerMap=new Map(), seen={history:0,db:0,disk:0,providers:0,location:0,measurements:0,aborted:false};
  let id=0;
  const imports={
    'node:fs':{existsSync:()=>false,mkdirSync:silent,readFileSync:()=>{throw Error('disk read forbidden')},writeFileSync:()=>seen.disk++},
    'node:os':{tmpdir:()=>'/no-real-fixture-files'},
    'node:path':pathModule,
    'node:crypto':cryptoModule,
    '../../../lib/ai-engine.js':{generateAuditReport:report},
    '../../../lib/audit-history.js':{computeDelta:()=>null,saveHistory:()=>seen.history++},
    '../../../lib/url-validation.js':{isValidWebUrl:url=>({valid:true,normalized:url})},
    '../../audit-store.js':{generateAuditId:()=> 'fixture-id',saveAudit:async()=>{seen.db++;return false}},
    '../../lib/server-location.js':{getServerLocation:async()=>{seen.location++;return phase==='location'?delay.promise:'Unknown location'}},
    '../../lib/rate-limiter.js':{checkRateLimit:()=>({allowed:true})},
    '../../lib/ssrf-guard.js':{
      safeFetch:()=>{throw Error('real fetch forbidden')},SsrfError:Error,ResponseTooLargeError:Error,AuditResourceBudgetError:Error,assertAuditFetchBudget:silent,
      withAuditFetchBudget:async(run,_limits,signal)=>{signal?.addEventListener('abort',()=>{seen.aborted=true});return run()},
    },
    './lighthouse-retry.js':{fetchLighthouseWithRetryOutcome:()=>{throw Error('PSI forbidden')}},
    '../../../lib/pagespeed.js':{fetchLighthouseOutcome:()=>{throw Error('PSI forbidden')}},
    './measurements.js':{collectAuditMeasurements:async()=>{seen.measurements++;return phase==='measurement'?delay.promise:phase==='reject'?{go:false,gate:'fixture',message:'No valid evidence'}:measure()},applyPsiChallengeProvenance:silent},
    '../../../lib/providers/orchestrator.js':{runProviders:async()=>{seen.providers++;if(phase==='provider')await delay.promise}},
    '../../user-session.js':{getCurrentUser:async()=>null},
    '../../db/client.js':{db:null},'../../db/schema.js':{orders:{}},'drizzle-orm':{eq:silent},
  };
  const ns=await loadSource(source,imports,{
    setTimeout:(cb,ms)=>{const key=++id;timerMap.set(key,{cb,ms});return key},
    clearTimeout:key=>timerMap.delete(key),
  });
  async function start(url=target){
    let response;
    const res={status(code){assert.equal(code,202);return this},json(data){response=data}};
    await ns.default({headers:{accept:'application/json'},body:{url}},res);
    await drain();
    assert.ok(response?.jobId);
    return response;
  }
  return {start,seen,delay,job:jobId=>ns.getJob(jobId),
    timeout(){const timer=[...timerMap.values()].find(x=>x.ms===240000);assert.ok(timer,'watchdog scheduled');timer.cb()},
    get timerCount(){return timerMap.size},
  };
}

const original=await harness(before,'location'), old=await original.start();
check('baseline exposes result/history while location prerequisite is unresolved',original.job(old.jobId).status==='pending'&&original.job(old.jobId).result&&original.seen.history===1);
original.timeout();await drain();
check('baseline initially reports deadline error',original.job(old.jobId).status==='error');
original.delay.resolve('Unknown location');await drain();
check('baseline late result replaces timeout and writes persistence',original.job(old.jobId).status==='done'&&original.seen.db===1&&original.seen.disk===1);
check('baseline late completion also contaminates shared cache',(await original.start()).cached===true);

const location=await harness(after,'location'), loc=await location.start();
check('new job exposes no pending result/history',location.job(loc.jobId).status==='pending'&&!location.job(loc.jobId).result&&location.seen.history===0);
location.timeout();await drain();
check('deadline aborts direct-fetch scope and removes timer',location.seen.aborted&&location.timerCount===0);
location.delay.resolve('Unknown location');await drain();
const terminal=location.job(loc.jobId);
check('late location completion cannot replace terminal error',terminal.status==='error'&&terminal.error.includes('too long')&&!terminal.result);
check('late completion cannot mutate history, disk or DB',location.seen.history===0&&location.seen.disk===0&&location.seen.db===0);
check('retry after timeout does not receive late cached result',!(await location.start()).cached);

const measurement=await harness(after,'measurement'), met=await measurement.start();
measurement.timeout();await drain();measurement.delay.resolve(measure());await drain();
check('late measurement cannot launch scoring/providers or publish',measurement.job(met.jobId).status==='error'&&measurement.seen.providers===0&&measurement.seen.history===0&&measurement.seen.db===0);
const provider=await harness(after,'provider'), prov=await provider.start();
provider.timeout();await drain();provider.delay.resolve();await drain();
check('late provider cannot launch location or publish',provider.job(prov.jobId).status==='error'&&provider.seen.location===0&&provider.seen.history===0&&provider.seen.db===0);
const rejected=await harness(after,'measurement'), rej=await rejected.start();
rejected.timeout();await drain();rejected.delay.resolve({go:false,gate:'fixture',message:'late rejection'});await drain();
check('late raw rejection cannot overwrite deadline message',rejected.job(rej.jobId).error.includes('too long'));
const normal=await harness(after,'normal'), success=await normal.start();
check('genuine partial result retains real zero score and terminal done',normal.job(success.jobId).status==='done'&&normal.job(success.jobId).result.scores.overall===0);
check('normal success publishes exactly once and clears watchdog',normal.seen.history===1&&normal.seen.db===1&&normal.seen.disk===1&&normal.timerCount===0);
check('valid normal cache hit preserved',(await normal.start()).cached===true);
const raw=await harness(after,'reject'), rawResult=await raw.start();
check('normal raw gate rejection stays error with genuine reason and no writes',raw.job(rawResult.jobId).status==='error'&&raw.job(rawResult.jobId).error==='No valid evidence'&&raw.seen.db===0&&raw.seen.history===0&&raw.timerCount===0);

// Actual budget and safe fetch retain timeout signal; mocked transport only.
const guard=await loadSource(readFileSync('src/server/lib/ssrf-guard.ts','utf8'),{
  'node:dns/promises':{default:{lookup:()=>{throw Error('DNS forbidden')}}},
  'node:async_hooks':asyncHooks,
  'node:net':net,
  undici:{Agent:class{constructor(){throw Error('real transport forbidden')}}},
});
const controller=new AbortController(), dnsWait=defer();
let transportCalls=0;
const sf=guard.createSafeFetcher(()=>dnsWait.promise,async()=>{transportCalls++;return new Response('unreachable')});
const pending=guard.withAuditFetchBudget(()=>sf(target),undefined,controller.signal);
await drain();controller.abort(new Error('fixture watchdog'));
await assert.rejects(pending,/fixture watchdog/);
dnsWait.resolve([{address:'8.8.8.8',family:4}]);await drain();
check('real budget aborts pending DNS wait and prevents transport',transportCalls===0);
let cancelled=false;
const stream=guard.createSafeFetcher(async()=>[{address:'8.8.8.8',family:4}],async()=>new Response(new ReadableStream({cancel(){cancelled=true}})));
const streamController=new AbortController();
const streaming=guard.withAuditFetchBudget(()=>stream(target),undefined,streamController.signal);
await drain();streamController.abort(new Error('fixture watchdog'));
await assert.rejects(streaming,/fixture watchdog/);
check('real budget aborts pending response reader',cancelled);
const clean=guard.createSafeFetcher(async()=>[{address:'8.8.8.8',family:4}],async()=>new Response('valid'));
check('new audit budget unaffected by another cancelled scope',await guard.withAuditFetchBudget(async()=>await(await clean(target)).text())==='valid');
console.log('PASS',checks,'watchdog checks (offline, actual route/guard, mocked dependencies)');
