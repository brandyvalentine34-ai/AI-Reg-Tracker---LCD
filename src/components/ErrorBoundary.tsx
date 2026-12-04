import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './ui';

interface Props {
  children: ReactNode;
  onReset?: () => void;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div
          role="alert"
          className="mx-auto my-8 max-w-lg rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-[var(--shadow-card)]"
        >
          <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-base font-bold text-slate-900">Unable to display this view</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            An unexpected display error occurred. Your saved watchlist, market footprint, and action progress are intact.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button
              variant="primary"
              onClick={() => {
                this.setState({ error: null });
                this.props.onReset?.();
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </Button>
            <Button onClick={() => window.location.reload()}>Reload page</Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
