export function bounded<T>(work: Promise<T>, ms: number, signal?: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    let done = false;
    const finish = (callback: () => void) => { if (done) return; done = true; clearTimeout(timer); signal?.removeEventListener('abort', abort); callback(); };
    const abort = () => finish(() => reject(new DOMException('Cancelled', 'AbortError')));
    const timer = setTimeout(() => finish(() => reject(new Error('Loading timed out. Please retry.'))), ms);
    signal?.addEventListener('abort', abort, { once: true });
    work.then(value => finish(() => resolve(value)), error => finish(() => reject(error)));
    if (signal?.aborted) abort();
  });
}
