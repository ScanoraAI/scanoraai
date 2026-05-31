/**
 * AppErrorBoundary — global React error boundary with self-healing.
 *
 * Self-healing strategy:
 *  1. On first crash: auto-retry once after 2 seconds (clears React error state).
 *  2. If retry also crashes: show user-facing recovery UI with manual reload button.
 *  3. Clears stale sessionStorage audit cache that may cause hydration crashes.
 */
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  retried: boolean;
  retrying: boolean;
}

export default class AppErrorBoundary extends Component<Props, State> {
  private retryTimer: ReturnType<typeof setTimeout> | null = null;

  override state: State = {
    hasError: false,
    error: null,
    retried: false,
    retrying: false,
  };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    // Log for visibility
    console.error('[AppErrorBoundary] Caught error:', error, info.componentStack);

    // If this is a Google Translate DOM mutation crash (insertBefore), clear
    // the googtrans cookie so the next load starts clean in English.
    if (error.message?.includes('insertBefore') || error.message?.includes('removeChild')) {
      try {
        const host = window.location.hostname;
        const exp = 'expires=Thu, 01 Jan 1970 00:00:00 GMT';
        ['', host, `.${host}`].forEach(d => {
          const dp = d ? `; domain=${d}` : '';
          document.cookie = `googtrans=; path=/${dp}; ${exp}`;
          document.cookie = `googtrans=; path=/${dp}; ${exp}; SameSite=None; Secure`;
        });
        console.warn('[AppErrorBoundary] Cleared googtrans cookie to prevent GT crash loop.');
      } catch { /* ignore */ }
    }

    // Clear stale audit session cache that can cause crashes on re-render
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key?.startsWith('audit_job_') || key?.startsWith('audit_result_')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(k => sessionStorage.removeItem(k));
    } catch {
      // sessionStorage unavailable — ignore
    }

    // Auto-retry once after 2 seconds if we haven't already
    if (!this.state.retried) {
      this.setState({ retrying: true });
      this.retryTimer = setTimeout(() => {
        this.setState({ hasError: false, error: null, retried: true, retrying: false });
      }, 2000);
    }
  }

  override componentWillUnmount() {
    if (this.retryTimer) clearTimeout(this.retryTimer);
  }

  private handleReload = () => {
    // Hard reload clears all in-memory state
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = '/';
  };

  override render() {
    const { hasError, error, retried, retrying } = this.state;

    if (!hasError) return this.props.children;

    // Still in auto-retry countdown
    if (retrying) {
      return (
        <div style={{
          minHeight: '100vh', display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          background: '#0f0f1a', color: '#e5e7eb',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          gap: '16px', padding: '24px', textAlign: 'center',
        }}>
          <div style={{ fontSize: '32px' }}>⟳</div>
          <p style={{ fontSize: '16px', color: '#9ca3af' }}>
            Something went wrong. Attempting to recover automatically…
          </p>
        </div>
      );
    }

    // Retry also failed — show manual recovery UI
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        background: '#0f0f1a', color: '#e5e7eb',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        gap: '20px', padding: '24px', textAlign: 'center',
      }}>
        <div style={{ fontSize: '48px' }}>⚠️</div>
        <h1 style={{ fontSize: '22px', fontWeight: 700, margin: 0 }}>
          Something went wrong
        </h1>
        <p style={{ fontSize: '14px', color: '#9ca3af', maxWidth: '400px', margin: 0 }}>
          {retried
            ? 'Automatic recovery failed. Please reload the page or go back to the homepage.'
            : 'An unexpected error occurred.'}
        </p>
        {error && (
          <details style={{ fontSize: '12px', color: '#6b7280', maxWidth: '500px', textAlign: 'left' }}>
            <summary style={{ cursor: 'pointer', marginBottom: '8px' }}>Error details</summary>
            <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: 0 }}>
              {error.message}
            </pre>
          </details>
        )}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            onClick={this.handleReload}
            style={{
              padding: '10px 24px', borderRadius: '8px', border: 'none',
              background: '#6366f1', color: '#fff', fontSize: '14px',
              fontWeight: 600, cursor: 'pointer',
            }}
          >
            Reload page
          </button>
          <button
            onClick={this.handleGoHome}
            style={{
              padding: '10px 24px', borderRadius: '8px',
              border: '1px solid #374151', background: 'transparent',
              color: '#e5e7eb', fontSize: '14px', fontWeight: 600, cursor: 'pointer',
            }}
          >
            Go to homepage
          </button>
        </div>
      </div>
    );
  }
}
