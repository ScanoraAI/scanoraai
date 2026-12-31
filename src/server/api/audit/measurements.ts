/** Shared raw-pre-gate + PSI acquisition policy for single and multi-page jobs.
 * Dependency injection keeps the order/rejection behavior locally testable.
 */
import { evaluatePreScanGate, type PreScanGateInput, type PreScanGateResult } from '../../../lib/pre-scan-gate.js';
import type { LighthouseMetrics, LighthouseOutcome } from '../../../lib/pagespeed.js';
import type { AuditReport } from '../../../lib/ai-engine.js';

type RawProbe = Omit<PreScanGateInput,'originalHost'|'html'> & {rawHtml?:string};
type Rejected = Extract<PreScanGateResult,{go:false}>;
export type ChallengeProvenance = NonNullable<AuditReport['psiAccessChallenge']>;
type Measured<P> = { go:true; probe:P; lh:LighthouseMetrics | null; lhMobile:LighthouseMetrics | null; challenge:ChallengeProvenance | null };
export async function collectAuditMeasurements<P extends RawProbe>(
  url:string,
  deps: { probe:()=>Promise<P>; desktop:()=>Promise<LighthouseOutcome>; mobile:()=>Promise<LighthouseOutcome> },
):Promise<Rejected|Measured<P>> {
  const probe=await deps.probe();
  const host=(()=>{try{return new URL(url).hostname}catch{return url}})();
  const gate=evaluatePreScanGate({
    originalHost:host, finalUrl:probe.finalUrl, statusCode:probe.statusCode,
    failureReason:probe.failureReason, pageTitle:probe.pageTitle, html:probe.rawHtml??'',
    contentLength:probe.contentLength,
  });
  // Do not spend PSI quota on a known raw access challenge/unreachable page.
  if(!gate.go)return gate;

  // These independent form-factor measurements begin together only after the
  // raw gate. No alternate form factor is substituted for a blocked one.
  const settle = async (measure:()=>Promise<LighthouseOutcome>):Promise<LighthouseOutcome> => {
    try{return await measure()}catch{return {kind:'unavailable'}}
  };
  const [desktop,mobile]=await Promise.all([settle(deps.desktop),settle(deps.mobile)]);
  const desktopRejected=desktop.kind==='unavailable'?0:desktop.challengeRunsRejected;
  const mobileRejected=mobile.kind==='unavailable'?0:mobile.challengeRunsRejected;
  const lh=desktop.kind==='measured'?desktop.metrics:null;
  const lhMobile=mobile.kind==='measured'?mobile.metrics:null;
  if(!lh&&!lhMobile&&(desktopRejected>0||mobileRejected>0)){
    return {go:false,gate:'access_challenge',message:`"${host}" returned a browser/security verification page to Lighthouse. No valid lab measurement was available, so no scores were generated. Check your hosting or access settings and use a supported audit route; we will not bypass the verification.`};
  }
  const challenge=desktopRejected>0||mobileRejected>0?{
    desktop: desktopRejected===0?'none' as const:lh?'partial' as const:'unavailable' as const,
    mobile: mobileRejected===0?'none' as const:lhMobile?'partial' as const:'unavailable' as const,
    desktopRunsRejected:desktopRejected,mobileRunsRejected:mobileRejected,
  }:null;
  return {go:true,probe,lh,lhMobile,challenge};
}

/** Only valid measurement objects reach the engine. Mark a blocked strategy
 * unavailable; never copy a desktop score into an inaccessible mobile slot.
 */
export function applyPsiChallengeProvenance(
  report:AuditReport,
  challenge:ChallengeProvenance|null,
  desktop:LighthouseMetrics|null,
  mobile:LighthouseMetrics|null,
):void {
  if(!challenge)return;
  report.psiAccessChallenge=challenge;
  if(challenge.mobile==='unavailable'){
    report.metrics.mobileScore=null;
  }
  if(!desktop && mobile){
    // The separately measured mobile lab score is not a desktop score or a
    // substitute for missing desktop CWV. Preserve actual field measurements.
    report.metrics.mobileScore=mobile.performanceScore;
    if(mobile.crux.available)report.fieldData={...mobile.crux};
  }
}
