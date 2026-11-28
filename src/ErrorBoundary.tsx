import { Component, type ReactNode } from "react";

// If a screen crashes, show a way out instead of a blank page. Nothing leaves the browser: the
// error is shown so a student can pass it on, and their progress (in this browser's storage) is untouched.

interface State { error: Error | null }

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error("Pillow crashed:", error);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const home = `${import.meta.env.BASE_URL}`;
    return (
      <main className="home" role="alert">
        <h1 className="wordmark">Something Broke</h1>
        <p className="home-sub">This screen hit an error. Your progress is safe: it’s saved in this browser.</p>
        <p className="crash-actions">
          <a className="btn-filled" href={home}>Back to Pillow</a>
          <button type="button" className="btn-gray" onClick={() => location.reload()}>Try Again</button>
        </p>
        <details className="crash-detail">
          <summary>What went wrong</summary>
          <pre>{error.message}</pre>
        </details>
      </main>
    );
  }
}
