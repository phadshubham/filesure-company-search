import { AlertCircle, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('FileSure ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg-paper)] p-6">
          <div className="max-w-md rounded-2xl border border-rose-300 bg-[var(--bg-surface)] p-6 text-center shadow-sm">
            <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
            <h1 className="mt-3 text-lg font-semibold text-[var(--text-ink)]">
              Something went wrong
            </h1>
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reload Application</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
