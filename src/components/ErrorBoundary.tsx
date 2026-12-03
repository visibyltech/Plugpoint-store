import React from 'react';
import { BUSINESS_INFO } from '../types/store';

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
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed && parsed.error) {
          friendlyMessage = `${parsed.error} (${parsed.path || 'database'})`;
        }
      } catch {
        // Keep original message
      }

      return (
        <div className="min-h-screen bg-[#0B0B0D] text-white flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#141417] border border-[#D4AF37]/30 rounded-xl p-8 space-y-5">
            <div className="flex items-center gap-3">
              <img
                src={BUSINESS_INFO.logoUrl}
                alt={BUSINESS_INFO.name}
                className="w-11 h-11 rounded-full object-cover border border-[#D4AF37]/60"
              />
              <div>
                <h1 className="text-lg font-semibold text-white">{BUSINESS_INFO.name}</h1>
                <p className="text-xs text-zinc-400">Application Recovery</p>
              </div>
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed">{friendlyMessage}</p>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-xs font-semibold bg-[#D4AF37] text-black rounded-lg hover:bg-[#E2C04B] transition-colors"
              >
                Reload Storefront
              </button>
              <a
                href="/"
                className="px-4 py-2 text-xs font-medium border border-zinc-700 text-zinc-200 rounded-lg hover:bg-zinc-800 transition-colors"
              >
                Return Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
