/**
 * Own-site proof — honest by construction.
 * Scores stay null until a dated, reproducible audit run is recorded here.
 * Never fill these from illustrative examples or estimates.
 */
export interface OwnSiteProof {
  domain: string;
  label: string;
  auditedOn: string | null; // ISO date of the recorded run
  overallScore: number | null;
  reportUrl: string | null;
  note: string;
}

export const OWN_SITE_PROOF: OwnSiteProof[] = [
  { domain: 'scanoraai.com', label: 'Our own product site', auditedOn: '2026-12-30', overallScore: null, reportUrl: 'https://scanoraai.com/report/yAFNgqf8RLJqbWDR', note: 'Historic figure only: the 30 Dec 2026 single-page audit scored 83/100 (performance 96, SEO 78, UX 83, design 65, LCP 0.6s) under the previous measurement method — desktop-inclusive Lighthouse with scores clamped to 8–96. It is not today\u2019s score and a fresh run will not reproduce it. The report link shows that dated run, marked historic.' },
  { domain: 'ignitejk.in', label: 'Our own exam-prep site', auditedOn: '2026-12-22', overallScore: null, reportUrl: 'https://scanoraai.com/report/3PYk5RF2eZdevmzF', note: 'Historic figure only: the 22 Dec 2026 single-page audit scored 81/100 (Grade B) under the previous measurement method. Not today\u2019s score. The report link shows that dated run, marked historic.' },
];

export default function OwnSiteProofSection() {
  const published = OWN_SITE_PROOF.filter(p => p.auditedOn);
  return (
    <section aria-label="Own-site audit proof" className="px-4 pb-10 max-w-7xl mx-auto">
      <div className="rounded-2xl border p-6" style={{ borderColor: 'rgba(99,102,241,0.25)', background: 'rgba(99,102,241,0.06)' }}>
        <h2 className="text-xl font-bold text-white mb-2">Proof on our own sites</h2>
        <p className="text-sm mb-4" style={{ color: 'rgba(148,163,184,0.85)' }}>
          We run ScanoraAI on properties we operate. Scores below are published only from dated,
          reproducible audit runs — no illustrative numbers.
        </p>
        {published.length === 0 ? (
          <p className="text-sm" style={{ color: 'rgba(148,163,184,0.85)' }}>
            Dated own-site audit results are being prepared for scanoraai.com and ignitejk.in.
            Until then, run a free audit on any site and judge the report itself.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {published.map(p => (
              <li key={p.domain} className="rounded-xl border p-4" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
                <p className="font-semibold text-white">{p.domain}</p>
                <p className="text-sm" style={{ color: 'rgba(148,163,184,0.85)' }}>{p.label} · audited {p.auditedOn}{p.overallScore !== null ? ` · overall ${p.overallScore}/100` : ' · historic run, not today\u2019s score'}</p>
                <p className="text-sm" style={{ color: 'rgba(148,163,184,0.85)' }}>{p.note}</p>
                {p.reportUrl && <a className="underline text-sm" href={p.reportUrl}>View report</a>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
