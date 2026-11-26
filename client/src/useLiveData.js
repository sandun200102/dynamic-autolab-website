import { useEffect, useState } from 'react';
import { api } from './helpers.js';

export function useLiveData(path, initialValue, cacheKey) {
  const [data, setData] = useState(() => {
    if (cacheKey) {
      try {
        const cached = JSON.parse(localStorage.getItem(cacheKey));
        if (cached) return cached;
      } catch {
        // Browsing still works when storage is disabled or unavailable.
      }
    }
    return initialValue;
  });
  const [connection, setConnection] = useState('connecting');

  useEffect(() => {
    const controller = new AbortController();
    let retry;
    let pending = false;
    async function refresh() {
      if (pending || controller.signal.aborted) return;
      window.clearTimeout(retry);
      pending = true;
      try {
        const result = await api(path, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
        });
        if (controller.signal.aborted) return;
        setData(result);
        setConnection('connected');
        if (cacheKey) {
          try { localStorage.setItem(cacheKey, JSON.stringify(result)); } catch {
            // Public data can still be shown without a persistent cache.
          }
        }
      } catch {
        if (controller.signal.aborted) return;
        setConnection('unavailable');
        retry = window.setTimeout(refresh, 12000);
      } finally {
        pending = false;
      }
    }
    refresh();
    window.addEventListener('online', refresh);
    return () => {
      controller.abort();
      window.clearTimeout(retry);
      window.removeEventListener('online', refresh);
    };
  }, [path, cacheKey]);

  return { data, connection };
}
