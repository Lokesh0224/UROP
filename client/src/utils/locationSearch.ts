import { Place } from '../services/geocoding';
export interface SearchState { query: string; status: 'idle' | 'loading' | 'success' | 'error'; results: Place[]; error: string }
export function createLocationSearch(search: (query: string, signal: AbortSignal) => Promise<Place[]>) {
  let state: SearchState = { query: '', status: 'idle', results: [], error: '' };
  let generation = 0;
  let debounce: ReturnType<typeof setTimeout> | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let abort: AbortController | undefined;
  const listeners = new Set<() => void>();
  const emit = (next: SearchState) => { state = next; listeners.forEach((fn) => fn()); };
  const cancel = () => { generation++; clearTimeout(debounce); clearTimeout(timeout); abort?.abort(); };
  return {
    getSnapshot: () => state,
    subscribe: (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; },
    setQuery(query: string) {
      cancel();
      emit({ query, status: query.trim().length >= 3 ? 'loading' : 'idle', results: [], error: '' });
      if (query.trim().length < 3) return;
      const current = generation;
      debounce = setTimeout(async () => {
        const controller = new AbortController(); abort = controller;
        timeout = setTimeout(() => {
          if (current !== generation) return;
          generation++; controller.abort();
          emit({ query, status: 'error', results: [], error: 'Location search timed out. Please retry.' });
        }, 12000);
        try {
          const results = await search(query.trim(), controller.signal);
          if (current === generation) emit({ query, status: 'success', results, error: '' });
        } catch (error) {
          if (current === generation) emit({ query, status: 'error', results: [], error: error instanceof Error ? error.message : 'Could not search locations. Please retry.' });
        } finally { if (current === generation) clearTimeout(timeout); }
      }, 300);
    },
    clear() { cancel(); emit({ query: '', status: 'idle', results: [], error: '' }); },
    dispose() { cancel(); listeners.clear(); },
  };
}
export function nextSuggestion(key: string, current: number, count: number) {
  if (!count) return -1;
  return key === 'ArrowDown' ? (current + 1) % count : key === 'ArrowUp' ? (current <= 0 ? count - 1 : current - 1) : current;
}
