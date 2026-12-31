/**
 * Independent rendered accessibility is deliberately unavailable.
 * DNS validation of the initial URL does not constrain a browser's redirects,
 * subresources, service workers or WebSockets. Do not re-enable this provider
 * until rendering runs behind independently enforced public-only network egress.
 * A missing measurement must never be represented as a passing WCAG scan.
 */
import type { Provider } from './types.js';

export const axeAccessibilityProvider: Provider = {
  id: 'axe-core',
  name: 'axe-core (Deque)',
  defaultTimeoutMs: 0,
  unavailableReason: 'Independent rendered accessibility is unavailable until isolated browser networking is configured. Lighthouse and structural checks are separate, partial evidence.',
  async run() { return null; },
};
