import { useLayoutEffect } from 'react';

/** A failed decorative renderer download must not trap navigation in its closing phase. */
export default function FallbackTransition({ phase, onClosed, onOpened }: {
  phase: 'idle' | 'closing' | 'waiting' | 'opening'; onClosed?: () => void; onOpened?: () => void;
}) {
  useLayoutEffect(() => {
    if (phase === 'closing') onClosed?.();
    if (phase === 'opening') onOpened?.();
  }, [phase, onClosed, onOpened]);
  return <div className="page-loading transition-fallback" role="status">Loading…</div>;
}
