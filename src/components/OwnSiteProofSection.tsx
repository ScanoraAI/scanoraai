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
  // scanoraai.com: the 22 Dec 2026 site-audit crawl scored the homepage 82,
  // but that is a crawl page score with no standalone report URL, so it is
  // not published here until a dated single-site run is recorded.
  { domain: 'scanoraai.com', label: 'Our own product site', auditedOn: null, overallScore: null, reportUrl: null, note: 'Dated self-audit run pending publication.' },
  { domain: 'ignitejk.in', label: 'Our own exam-prep site', auditedOn: '2026-12-22', overallScore: 81, reportUrl: 'https://scanoraai.com/report/3PYk5RF2eZdevmzF', note: 'Free single-site audit run 22 Dec 2026: overall 81/100, Grade B.' },
];

export default function OwnSiteProofSection() {
  const published = OWN_SITE_PROOF.filter(p => p.auditedOn && p.overallScore !== null);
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
                <p className="text-sm" style={{ color: 'rgba(148,163,184,0.85)' }}>{p.label} · audited {p.auditedOn} · overall {p.overallScore}/100</p>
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
