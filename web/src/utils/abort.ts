// Older WebKit and Chromium implement AbortController without the newer helpers.
export function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) throw signal.reason ?? new DOMException('Aborted', 'AbortError');
}

export function combineSignals(first: AbortSignal, second: AbortSignal): AbortSignal {
  if (first.aborted) return first;
  if (second.aborted) return second;
  if (typeof AbortSignal.any === 'function') return AbortSignal.any([first, second]);

  const controller = new AbortController();
  const forward = (event: Event) => {
    first.removeEventListener('abort', forward);
    second.removeEventListener('abort', forward);
    controller.abort((event.target as AbortSignal).reason);
  };
  first.addEventListener('abort', forward);
  second.addEventListener('abort', forward);
  return controller.signal;
}

export function timeoutSignal(ms: number, parent?: AbortSignal | null): AbortSignal {
  if (parent?.aborted) return parent;
  if (typeof AbortSignal.timeout === 'function') {
    const timeout = AbortSignal.timeout(ms);
    return parent ? combineSignals(parent, timeout) : timeout;
  }
  const controller = new AbortController();
  const signal = parent ? combineSignals(parent, controller.signal) : controller.signal;
  const timer = setTimeout(() => controller.abort(new DOMException('Timed out', 'TimeoutError')), ms);
  signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  return signal;
}
