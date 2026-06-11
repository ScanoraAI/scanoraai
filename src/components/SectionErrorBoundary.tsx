/**
 * SectionErrorBoundary
 *
 * FIX 10: Wraps every major page section so that a single provider failure
 * or SSR hydration error does not blank the entire page silently.
 *
 * Usage:
 *   <SectionErrorBoundary sectionName="Hero">
 *     <Suspense fallback={<HeroSkeleton />}>
 *       <HeroSection />
 *     </Suspense>
 *   </SectionErrorBoundary>
 */
import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  sectionName: string;
  /** Optional custom fallback UI. Defaults to a minimal inline message. */
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage?: string;
}

export class SectionErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error?.message ?? 'Unknown error' };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    // Log to console in development; wire to Sentry in production
    if (import.meta.env.DEV) {
      console.error(
        `[ScanoraAI] Section "${this.props.sectionName}" failed to render:`,
        error,
        info.componentStack,
      );
    } else {
      // TODO: replace with Sentry.captureException(error, { extra: info });
      console.error(`[ScanoraAI] Section "${this.props.sectionName}" error:`, error?.message);
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    if (this.props.fallback) return this.props.fallback;

    return (
      <section
        className="py-12 text-center"
        aria-label={`${this.props.sectionName} section unavailable`}
        role="region"
      >
        <p className="text-slate-400 text-sm">
          This section failed to load.{' '}
          <a
            href="/"
            className="text-indigo-400 underline hover:text-indigo-300 transition-colors"
          >
            Refresh the page
          </a>
        </p>
      </section>
    );
  }
}
