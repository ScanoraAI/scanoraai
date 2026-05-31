/**
 * StackHealthSection — WordPress core / plugin / theme version table.
 *
 * Reads from report.signals (filtered for wp-stack:* IDs). Renders only when
 * the audit detected WordPress; on non-WP sites this component returns null
 * silently, so it adds zero visual noise to non-WP reports.
 *
 * The version table is reconstructed from signal `detail` strings, which
 * follow the deterministic format emitted by wp-stack-health.ts:
 *   "name (detected → latest)"
 * If the format ever drifts, the table degrades to "see signals below"
 * rather than crashing — see `parseDetailRows` and the empty fallback.
 */
import type { AuditReport } from '@/lib/ai-engine';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ShieldAlert, ShieldCheck, AlertTriangle } from 'lucide-react';

type Status = 'up-to-date' | 'outdated' | 'critical';

interface StackRow {
  type: 'core' | 'plugin' | 'theme';
  name: string;
  detected: string;
  latest: string;
  status: Status;
}

/** Parse "name (1.0.0 → 2.0.0); name2 (...)" out of a signal detail string. */
function parseDetailRows(detail: string, type: StackRow['type']): StackRow[] {
  const rows: StackRow[] = [];
  // Split on semicolons, then "name (a → b)"
  const parts = detail.split(/;\s*/);
  for (const part of parts) {
    const m = part.match(/^([^(]+)\s*\(([^→]+?)\s*→\s*([^)]+?)\)/);
    if (m) {
      rows.push({
        type,
        name: m[1]!.trim(),
        detected: m[2]!.trim(),
        latest: m[3]!.trim(),
        status: 'outdated',
      });
    }
  }
  return rows;
}

export function StackHealthSection({ report }: { report: AuditReport }) {
  const signals = report.signals.filter((s) => s.id.startsWith('wp-stack:'));
  if (signals.length === 0) return null;

  const rows: StackRow[] = [];
  let coreOk = false;
  let coreOkRow: StackRow | null = null;

  for (const sig of signals) {
    if (sig.id === 'wp-stack:healthy') {
      // Format: "Core 6.4.2 (latest: 6.4.2). All detected plugins/themes current."
      const m = sig.detail.match(/Core\s+([0-9.]+)\s+\(latest:\s+([0-9.]+)\)/i);
      if (m) {
        coreOk = true;
        coreOkRow = {
          type: 'core',
          name: 'WordPress',
          detected: m[1]!,
          latest: m[2]!,
          status: 'up-to-date',
        };
      }
    } else if (sig.id === 'wp-stack:core-outdated') {
      // Title format: "WordPress core is outdated (5.8.0 → 6.4.2)" or "...N major versions behind (5.8.0 → 6.4.2)"
      const m = sig.title.match(/\(([^→]+?)\s*→\s*([^)]+?)\)/);
      if (m) {
        rows.push({
          type: 'core',
          name: 'WordPress',
          detected: m[1]!.trim(),
          latest: m[2]!.trim(),
          status: sig.severity === 'Critical' ? 'critical' : 'outdated',
        });
      }
    } else if (sig.id === 'wp-stack:plugins-outdated') {
      const parsed = parseDetailRows(sig.detail, 'plugin');
      for (const r of parsed) {
        if (sig.severity === 'Critical') r.status = 'critical';
        rows.push(r);
      }
    } else if (sig.id === 'wp-stack:themes-outdated') {
      rows.push(...parseDetailRows(sig.detail, 'theme'));
    }
  }

  if (coreOkRow) rows.unshift(coreOkRow);

  // If parsing failed for everything, don't show an empty table — trust the
  // signals list instead.
  if (rows.length === 0) return null;

  const allHealthy = coreOk && rows.length === 1;

  return (
    <Card className="mt-4 border-border" data-testid="stack-health-section">
      <CardHeader>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              {allHealthy ? (
                <ShieldCheck className="h-5 w-5 text-green-500" />
              ) : (
                <ShieldAlert className="h-5 w-5 text-amber-500" />
              )}
              WordPress Stack Health
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              Cross-checked against{' '}
              <a
                href="https://api.wordpress.org/core/version-check/1.7/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                api.wordpress.org
              </a>
              {' · '}
              <Badge variant="outline" className="ml-1 text-[10px]">VERIFIED</Badge>
            </p>
          </div>
          <div className="text-xs text-muted-foreground">
            {rows.filter((r) => r.status !== 'up-to-date').length} of {rows.length} need attention
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="pb-2 pr-4 font-medium">Component</th>
                <th className="pb-2 pr-4 font-medium">Name</th>
                <th className="pb-2 pr-4 font-medium">Detected</th>
                <th className="pb-2 pr-4 font-medium">Latest</th>
                <th className="pb-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={`${r.type}-${r.name}-${i}`} className="border-b border-border/50 last:border-b-0">
                  <td className="py-2 pr-4 capitalize text-muted-foreground">{r.type}</td>
                  <td className="py-2 pr-4 font-medium">{r.name}</td>
                  <td className="py-2 pr-4 font-mono text-xs">{r.detected}</td>
                  <td className="py-2 pr-4 font-mono text-xs">{r.latest}</td>
                  <td className="py-2">
                    {r.status === 'up-to-date' && (
                      <Badge className="bg-green-500/15 text-green-600 hover:bg-green-500/15 border-0">
                        <ShieldCheck className="h-3 w-3 mr-1" />
                        Up to date
                      </Badge>
                    )}
                    {r.status === 'outdated' && (
                      <Badge className="bg-amber-500/15 text-amber-600 hover:bg-amber-500/15 border-0">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        Outdated
                      </Badge>
                    )}
                    {r.status === 'critical' && (
                      <Badge className="bg-red-500/15 text-red-600 hover:bg-red-500/15 border-0">
                        <ShieldAlert className="h-3 w-3 mr-1" />
                        Critical
                      </Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground mt-3">
          Detection is passive — we only see plugins and themes whose assets load on the public homepage. Inactive,
          back-end-only, and premium plugins not listed on wordpress.org won&apos;t appear. We never guess.
        </p>
      </CardContent>
    </Card>
  );
}
