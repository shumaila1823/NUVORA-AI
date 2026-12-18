import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering issue occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('NUVORA ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#070d0b] text-[#f2f6f4] flex items-center justify-center p-6">
          <div className="max-w-md w-full nuvora-surface rounded-2xl p-8 text-center">
            <h1 className="font-display text-xl font-semibold mb-2">Something interrupted this view</h1>
            <p className="text-sm text-[#a2b2ab] mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-emerald-500 text-[#050b09] text-sm font-semibold hover:bg-emerald-400 transition-colors"
            >
              Reload application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
