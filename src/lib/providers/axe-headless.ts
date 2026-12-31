/**
 * Compatibility entry points for the disabled headless augmentation.
 * Operator flags cannot bypass the public-only browser egress requirement.
 * No browser process, DNS lookup, page request or static substitute is run.
 */
import type { AuditSignal, RealProbeData } from '../ai-engine.js';

export function isHeadlessAxeEnabled(): boolean { return false; }

export async function runHeadlessAxe(
  _url: string,
  _signal: AbortSignal,
  _probe?: RealProbeData,
  _staticViolationIds: ReadonlySet<string> = new Set(),
): Promise<AuditSignal[] | null> { return null; }
