import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /**
   * Rendered when a child throws. Defaults to a blank height placeholder
   * so the page layout does not collapse when a lazy section fails to load.
   */
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: unknown;
}

/**
 * Class-based error boundary that catches render/lifecycle errors in its
 * subtree and swaps in a safe fallback instead of crashing the whole page.
 *
 * Usage:
 *   <ErrorBoundary>
 *     <Suspense fallback={<div className="h-32" />}>
 *       <SomeLazySection />
 *     </Suspense>
 *   </ErrorBoundary>
 *
 * For below-fold lazy sections the default fallback (a blank 128 px spacer)
 * is intentional — the section simply doesn't render rather than blocking
 * the rest of the page. Pass a custom `fallback` prop for sections where a
 * visible error message is more appropriate.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: unknown, info: { componentStack: string }) {
    // Non-blocking — surface to console in dev; in prod this is where you
    // would forward to Sentry / Datadog if the project adds error tracking.
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary] caught render error:', error, info.componentStack);
    }
  }

  render() {
    if (this.state.hasError) {
      // Default: invisible 128 px spacer — keeps surrounding layout intact
      return this.props.fallback ?? <div className="h-32" aria-hidden="true" />;
    }
    return this.props.children;
  }
}
