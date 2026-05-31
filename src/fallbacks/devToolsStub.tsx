/**
 * Production stub for dev-tools imports.
 *
 * The `dev-tools/` folder is a builder-only workspace (AiroErrorBoundary,
 * PageNotFound, etc.) that ships with the dev preview container but is NOT
 * part of the deploy artifact. Static `import` statements in src/ (e.g.
 * `import AiroErrorBoundary from '../dev-tools/src/AiroErrorBoundary'`) cause
 * Rollup to fail with "Could not resolve" during production builds.
 *
 * In vite.config.ts we alias `../dev-tools/src/AiroErrorBoundary` and friends
 * to this file in production. The imports still type-check (the alias only
 * applies at build time), and runtime renders a harmless pass-through —
 * which is fine because the call sites are guarded by
 * `import.meta.env.MODE === 'development'` anyway.
 */
import type { ReactNode } from 'react';

// AiroErrorBoundary stub — pass-through wrapper (default export)
export default function DevToolsStub({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

// Named export for PageNotFound (and any other dev-tools default consumers)
export const PageNotFound = DevToolsStub;
