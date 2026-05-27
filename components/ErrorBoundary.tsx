'use client';

import { Component, ReactNode } from 'react';
import { Button } from './ui/button';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex h-screen w-full flex-col items-center justify-center gap-6 bg-bg-primary text-fg-primary">
          <div className="flex flex-col items-center gap-4 rounded-swift-xl border border-border-subtle bg-bg-elevated p-8 text-center">
            <h2 className="text-2xl font-bold">Something went wrong</h2>
            <p className="max-w-md text-fg-secondary">
              {this.state.error?.message || 'An unexpected error occurred'}
            </p>
            <div className="flex gap-4">
              <Button
                onClick={this.handleReset}
                className="rounded-swift bg-fg-primary px-5 py-2.5 text-sm font-medium text-bg-primary hover:opacity-90 transition-opacity"
              >
                Try Again
              </Button>
              <Button
                onClick={() => window.location.href = '/'}
                className="rounded-swift bg-accent-muted border border-border-subtle px-5 py-2.5 text-sm font-medium text-fg-primary hover:bg-accent-hover transition-colors"
              >
                Go Home
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
