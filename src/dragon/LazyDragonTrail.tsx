import { ErrorBoundary } from '../runtime/ErrorBoundary';
import { lazy, Suspense } from 'react';

function Fallback() {
  return <img className="dragon-fallback" src={`${import.meta.env.BASE_URL}images/dragon-head.webp`} alt="" aria-hidden="true" />;
}

const Trail = lazy(() => import('./DragonTrail').catch(() => ({ default: Fallback })));

/** Content renders independently while the unchanged 3D renderer loads. */
export default function LazyDragonTrail({ variant = 'default' }: { variant?: 'default' | 'about' }) {
  return <ErrorBoundary fallback={<Fallback />}><Suspense fallback={null}><Trail variant={variant} /></Suspense></ErrorBoundary>;
}
