import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ChartErrorBoundaryProps {
  /** Chart name used in the fallback message. */
  name: string;
  children: ReactNode;
  /** Optional hook for error reporting (e.g. an observability service). */
  onError?: (error: Error, info: ErrorInfo) => void;
}

interface ChartErrorBoundaryState {
  hasError: boolean;
}

/** Isolates a chart failure so the rest of the dashboard keeps working. */
export class ChartErrorBoundary extends Component<
  ChartErrorBoundaryProps,
  ChartErrorBoundaryState
> {
  override state: ChartErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ChartErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error, info);
  }

  private readonly handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  override render(): ReactNode {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        role="alert"
        className="flex h-64 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-red-200 bg-red-50 p-6 text-center"
      >
        <p className="text-sm font-medium text-red-800">
          The {this.props.name} could not be displayed.
        </p>
        <button
          type="button"
          onClick={this.handleRetry}
          className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
        >
          Try again
        </button>
      </div>
    );
  }
}
