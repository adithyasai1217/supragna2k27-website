import { lazy, Suspense, type ComponentType } from 'react';
import { ErrorBoundary } from './ErrorBoundary';
import { bounded } from './loading';
export function recoverableLazy<P extends object>(loader: () => Promise<{ default: ComponentType<P> }>) {
  // Browsers cache rejected module imports. A new document is required to retry the same chunk URL.
  const Page = lazy(() => bounded(loader(), 20000));
  return function RecoverablePage(props: P) {
    return <ErrorBoundary onRetry={() => window.location.reload()}><Suspense fallback={<div className="page-loading" role="status">Loading…</div>}><Page {...props} /></Suspense></ErrorBoundary>;
  };
}
