import { readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Request, Response } from 'express';
import { testConnection } from '../../db/client.js';
import { getRazorpayDiagnostics } from '../../../lib/razorpay/razorpay.js';

const startedAt = new Date().toISOString();
const startedMs = Date.now();

/** Cap how long we'll wait on the DB ping so a hung connection can't hang
 *  the health check itself (and in turn anything monitoring it). */
function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);
}


/** The running checkout's own HEAD, read straight out of .git.
 *
 *  The deployed checkout is the truth, so it wins over the environment: on this
 *  host the Passenger environment carries a GIT_SHA that no file on the account
 *  can override (app.cjs only fills keys that are not already set, and Passenger
 *  does not inherit SetEnv from the docroot .htaccess), which is how this label
 *  went stale. Reading .git means it always matches what is actually deployed,
 *  with no panel or env step to forget. */
function gitHead(): { sha: string; at: string } {
  try {
    const here = dirname(fileURLToPath(import.meta.url));
    const roots = [process.cwd(), resolve(here, '..'), resolve(here, '..', '..')];
    for (const root of roots) {
      const gitDir = join(root, '.git');
      let head: string;
      try {
        head = readFileSync(join(gitDir, 'HEAD'), 'utf-8').trim();
      } catch {
        continue;
      }
      let sha = '';
      if (/^[0-9a-f]{40}$/i.test(head)) {
        sha = head;
      } else {
        const ref = /^ref:\s*(\S+)$/.exec(head);
        if (!ref) continue;
        try {
          sha = readFileSync(join(gitDir, ref[1]), 'utf-8').trim();
        } catch {
          try {
            const packed = readFileSync(join(gitDir, 'packed-refs'), 'utf-8');
            for (const line of packed.split('\n')) {
              const [candidate, name] = line.trim().split(/\s+/);
              if (name === ref[1] && /^[0-9a-f]{40}$/i.test(candidate)) sha = candidate;
            }
          } catch {
            /* no packed-refs either */
          }
        }
      }
      if (!/^[0-9a-f]{40}$/i.test(sha)) continue;
      let at = '';
      // A fast-forward merge rewrites the ref file, not HEAD, so the ref's
      // mtime is the deploy time; HEAD is only the fallback for a detached HEAD.
      const stamp = head.startsWith('ref:') ? join(gitDir, head.slice(5).trim()) : join(gitDir, 'HEAD');
      try {
        at = statSync(stamp).mtime.toISOString();
      } catch {
        try {
          at = statSync(join(gitDir, 'HEAD')).mtime.toISOString();
        } catch {
          /* ignore */
        }
      }
      return { sha, at };
    }
  } catch {
    /* ignore: fall back to the environment below */
  }
  return { sha: '', at: '' };
}

/** The build-time stamp written by the SSR build (vite build-stamp plugin).
 *
 *  This names the artifact, not the checkout: it is written once, when the
 *  server bundle is produced, and carries that bundle's sha256. Health prefers
 *  it so a commit made after the build cannot rename what is running. */
function readBuildStamp(): {
  commitSha: string;
  treeSha: string | null;
  ref: string | null;
  buildTime: string;
  bundleSha256: string | null;
} | null {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [join(here, 'build-info.json'), join(process.cwd(), 'dist', 'build-info.json')];
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(readFileSync(candidate, 'utf-8')) as Record<string, unknown>;
      const commitSha = typeof parsed.commitSha === 'string' ? parsed.commitSha : '';
      if (!/^[0-9a-f]{7,40}$/i.test(commitSha)) continue;
      return {
        commitSha,
        treeSha: typeof parsed.treeSha === 'string' && /^[0-9a-f]{7,40}$/i.test(parsed.treeSha) ? parsed.treeSha : null,
        ref: typeof parsed.ref === 'string' && parsed.ref.trim() ? parsed.ref.trim() : null,
        buildTime: typeof parsed.buildTime === 'string' ? parsed.buildTime : '',
        bundleSha256: typeof parsed.bundleSha256 === 'string' ? parsed.bundleSha256 : null,
      };
    } catch {
      /* no stamp here: fall through to the next candidate */
    }
  }
  return null;
}

export default async function handler(_req: Request, res: Response): Promise<void> {
  const uptimeSec = Math.floor((Date.now() - startedMs) / 1000);

  const dbStart = Date.now();
  const dbOk = await withTimeout(testConnection(), 3000, false);
  const dbLatencyMs = Date.now() - dbStart;

  const status = dbOk ? 'ok' : 'degraded';

  // The stamp wins: it names the bytes that are serving. The checkout's HEAD is
  // only a fallback for an artifact built without the stamp step, and the
  // environment is the last resort it always was.
  const stamp = readBuildStamp();
  const head = gitHead();

  res.status(dbOk ? 200 : 503).json({
    status,
    version: '1.0.0',
    commitSha: stamp?.commitSha || head.sha || process.env.GIT_SHA || process.env.COMMIT_SHA || 'unknown',
    buildTime: stamp?.buildTime || head.at || process.env.BUILD_TIME || 'unknown',
    artifact: {
      source: stamp ? 'build-stamp' : 'git-head',
      bundleSha256: stamp?.bundleSha256 ?? null,
      // The tree and the ref the artifact was built from, so the served
      // response ties itself to a tree and a ref, not only to a bundle hash.
      treeSha: stamp?.treeSha ?? null,
      ref: stamp?.ref ?? null,
    },
    timestamp: new Date().toISOString(),
    startedAt,
    uptimeSeconds: uptimeSec,
    node: process.version,
    env: process.env.NODE_ENV ?? 'unknown',
    payments: { razorpay: getRazorpayDiagnostics() },
    db: {
      connected: dbOk,
      latencyMs: dbLatencyMs,
    },
  });
}
