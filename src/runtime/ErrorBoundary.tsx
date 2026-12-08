import { Component, type ReactNode } from 'react';
import './recovery.css';
export function RecoveryScreen({ onRetry }: { onRetry?: () => void }) {
  return <main className="recovery" role="alert"><h1>Let’s try again</h1><p>This page could not load. Your browser may have lost its connection.</p><div>{onRetry && <button onClick={onRetry}>Retry</button>}<button onClick={() => window.location.reload()}>Reload</button><a href={import.meta.env.BASE_URL}>Return Home</a></div></main>;
}
export class ErrorBoundary extends Component<{ children: ReactNode; fallback?: ReactNode; onError?: () => void; onRetry?: () => void; resetKey?: string | number }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError?.(); }
  componentDidUpdate(previous: Readonly<typeof this.props>) { if (previous.resetKey !== this.props.resetKey && this.state.failed) this.setState({ failed: false }); }
  render() { return this.state.failed ? this.props.fallback ?? <RecoveryScreen onRetry={() => { this.props.onRetry?.(); this.setState({ failed: false }); }} /> : this.props.children; }
}
