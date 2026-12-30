import { Component, type ErrorInfo, type ReactNode } from "react";

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

/**
 * Root error screen: an unexpected error in any page (or a page's code that could not be loaded after a new release)
 * shows "Something went wrong" with Reload and Home, instead of a blank page.
 */
class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Unexpected error on the page", error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div role="alert" className="flex min-h-screen flex-col items-center justify-center bg-white px-6 py-16 font-sans">
        <div className="max-w-md space-y-6 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">Something went wrong</h1>
          <p className="text-base leading-relaxed font-normal text-slate-500">
            Sorry, this page ran into a problem. Reload to try again, or go back to the home page.
          </p>
          <div className="flex flex-col items-center justify-center gap-3 pt-4 sm:flex-row">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full cursor-pointer rounded-xl border border-slate-200 px-6 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
            >
              Reload
            </button>
            <a
              href="/"
              className="w-full cursor-pointer rounded-xl bg-[#E75B28] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-orange-600 sm:w-auto"
            >
              Home
            </a>
          </div>
        </div>
      </div>
    );
  }
}

export default AppErrorBoundary;
