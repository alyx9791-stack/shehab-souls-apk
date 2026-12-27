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

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const msg = error instanceof Error ? error.message : String(error ?? 'Unknown error');
    return { hasError: true, message: msg.slice(0, 180) };
  }

  componentDidCatch(error: unknown): void {
    if (typeof console !== 'undefined' && typeof console.error === 'function') {
      console.error('[Shehab Souls] Recovered runtime error:', error);
    }
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  private handleReload = (): void => {
    try {
      window.location.reload();
    } catch {
      this.setState({ hasError: false, message: '' });
    }
  };

  render(): React.ReactNode {
    if (!this.state.hasError) return this.props.children;
    const isAr =
      typeof document !== 'undefined' && document.documentElement.lang === 'ar';

    return (
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        className="fixed inset-0 z-[200] flex items-center justify-center bg-[#090807] text-[#efe8dc] p-5"
      >
        <div className="w-full max-w-md border border-[#d99b4c]/55 bg-[#14100d] p-6 text-center shadow-2xl flex flex-col gap-3">
          <h1 className="text-lg font-bold tracking-wider text-[#f5d29c]">
            {isAr ? 'حدث خطأ غير متوقع' : 'Unexpected Error Recovered'}
          </h1>
          <p className="text-xs text-[#c7baa6] leading-relaxed">
            {isAr
              ? 'تم حفظ تقدمك تلقائياً. يمكنك متابعة اللعب فوراً أو إعادة تحميل الشاشة.'
              : 'Your progress is safely stored. Retry to continue or reload the game.'}
          </p>
          {this.state.message && (
            <p className="text-[10px] font-mono text-[#9c8e7a] bg-black/40 border border-white/10 px-2.5 py-1.5 break-words">
              {this.state.message}
            </p>
          )}
          <div className="flex items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleRetry}
              className="px-4 py-2 text-xs font-semibold border border-[#d99b4c] bg-[#4a3015] text-[#fef3c7] hover:bg-[#633f1b]"
            >
              {isAr ? 'متابعة' : 'Retry'}
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="px-4 py-2 text-xs font-semibold border border-[#5a4e40] bg-[#1a1510] text-[#d4c5b2] hover:text-white"
            >
              {isAr ? 'إعادة تحميل' : 'Reload'}
            </button>
          </div>
        </div>
      </div>
    );
  }
}
