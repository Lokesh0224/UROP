import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLocationSearch, nextSuggestion } from './locationSearch';
import { parsePlaces, searchPlaces, Place } from '../services/geocoding';
import { reportLocation, requestCurrentPosition } from './locationSelection';
import { navigateToPlace, placePosition } from './placeNavigation';
const place = parsePlaces({ results: [{ place_id: 'one', name: 'Test street', formatted: 'Test street, Chennai', lat: 13.1, lon: 80.2 }] })[0];
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
describe('location autocomplete', () => {
  it('waits 300 ms and replaces the pending query', async () => {
    vi.useFakeTimers(); const search = vi.fn().mockResolvedValue([place]); const store = createLocationSearch(search);
    store.setQuery('Ch'); await vi.advanceTimersByTimeAsync(500); expect(search).not.toHaveBeenCalled();
    store.setQuery('Che'); await vi.advanceTimersByTimeAsync(200); store.setQuery('Chennai');
    await vi.advanceTimersByTimeAsync(299); expect(search).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1); expect(search).toHaveBeenCalledOnce(); expect(search.mock.calls[0][0]).toBe('Chennai'); expect(store.getSnapshot().results).toEqual([place]); store.dispose();
  });
  it('aborts and ignores an older response even if transport ignores abort', async () => {
    vi.useFakeTimers(); let oldResolve!: (places: Place[]) => void;
    const search = vi.fn().mockImplementationOnce(() => new Promise<Place[]>((resolve) => { oldResolve = resolve; })).mockResolvedValueOnce([]);
    const store = createLocationSearch(search); store.setQuery('old'); await vi.advanceTimersByTimeAsync(300);
    const signal = search.mock.calls[0][1] as AbortSignal; store.setQuery('new'); expect(signal.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(300); oldResolve([place]); await Promise.resolve(); expect(store.getSnapshot()).toMatchObject({ query: 'new', status: 'success', results: [] }); store.dispose();
  });
  it('exposes empty results and recoverable errors', async () => {
    vi.useFakeTimers(); const store = createLocationSearch(vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce([]));
    store.setQuery('test'); await vi.advanceTimersByTimeAsync(300); expect(store.getSnapshot()).toMatchObject({ status: 'error', error: 'Offline' });
    store.setQuery('test'); await vi.advanceTimersByTimeAsync(300); expect(store.getSnapshot()).toMatchObject({ status: 'success', results: [] }); store.dispose();
  });
  it('clears immediately and prevents late responses on unmount', async () => {
    vi.useFakeTimers(); let resolve!: (places: Place[]) => void;
    const store = createLocationSearch(() => new Promise((done) => { resolve = done; })); const listener = vi.fn(); store.subscribe(listener);
    store.setQuery('test'); await vi.advanceTimersByTimeAsync(300); store.clear(); expect(store.getSnapshot().query).toBe(''); store.dispose(); const calls = listener.mock.calls.length; resolve([place]); await Promise.resolve(); expect(listener).toHaveBeenCalledTimes(calls); expect(store.getSnapshot().results).toEqual([]);
  });
  it('times out and permits retry without an automatic request loop', async () => {
    vi.useFakeTimers(); const search = vi.fn(() => new Promise<Place[]>(() => {})); const store = createLocationSearch(search);
    store.setQuery('test'); await vi.advanceTimersByTimeAsync(12300); expect(store.getSnapshot().error).toContain('timed out'); await vi.advanceTimersByTimeAsync(30000); expect(search).toHaveBeenCalledOnce(); store.dispose();
  });
  it('supports cyclic keyboard navigation without invalid empty selection', () => {
    expect(nextSuggestion('ArrowDown', -1, 2)).toBe(0); expect(nextSuggestion('ArrowDown', 1, 2)).toBe(0); expect(nextSuggestion('ArrowUp', -1, 2)).toBe(1); expect(nextSuggestion('ArrowDown', -1, 0)).toBe(-1);
  });
});
describe('provider and map contract', () => {
  it('rejects invalid coordinates while accepting zero and limiting six suggestions', () => {
    expect(parsePlaces({ results: [{ lat: 91, lon: 80, formatted: 'bad' }, { lat: 0, lon: 0, formatted: 'Origin' }] })).toHaveLength(1);
    expect(parsePlaces({ results: Array(9).fill({ lat: 13, lon: 80, formatted: 'Place' }) })).toHaveLength(6);
    expect(() => parsePlaces({})).toThrow('unreadable');
  });
  it('uses a soft Chennai bias, six results and cancellable requests', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ results: [] }) }); vi.stubGlobal('fetch', fetch);
    const signal = new AbortController().signal; await searchPlaces('Chennai', signal, 'public-test-key');
    const url = new URL(fetch.mock.calls[0][0]); expect(url.searchParams.get('bias')).toBe('proximity:80.2707,13.0827'); expect(url.searchParams.has('filter')).toBe(false); expect(url.searchParams.get('limit')).toBe('6'); expect(fetch.mock.calls[0][1].signal).toBe(signal);
  });
  it('handles rate limiting and credential failures without leaking provider URLs', async () => {
    const fetch = vi.fn().mockResolvedValueOnce({ ok: false, status: 429 }).mockResolvedValueOnce({ ok: false, status: 403 }); vi.stubGlobal('fetch', fetch);
    await expect(searchPlaces('test', new AbortController().signal, 'test')).rejects.toThrow('Wait a moment');
    await expect(searchPlaces('test', new AbortController().signal, 'test')).rejects.toThrow('unavailable');
  });
  it('does not call a provider without a configured key', async () => { const fetch = vi.fn(); vi.stubGlobal('fetch', fetch); await expect(searchPlaces('test', new AbortController().signal, '')).rejects.toThrow('not configured'); expect(fetch).not.toHaveBeenCalled(); });
  it('navigates with Leaflet latitude/longitude and respects reduced motion', () => {
    const map = { stop: vi.fn(), flyTo: vi.fn() }; navigateToPlace(map, place, false); expect(map.flyTo).toHaveBeenLastCalledWith([13.1, 80.2], 16, { animate: true, duration: 0.7 });
    navigateToPlace(map, place, true); expect(map.flyTo).toHaveBeenLastCalledWith([13.1, 80.2], 16, { animate: false, duration: 0.7 }); expect(placePosition(place)).toEqual([13.1, 80.2]);
  });
});

describe('report location selection', () => {
  it('applies provider coordinates and address without swapping axes', () => {
    expect(reportLocation(place.latitude, place.longitude, place)).toMatchObject({ latitude: 13.1, longitude: 80.2 });
  });
  it('keeps manual coordinates and clears an older address', () => {
    expect(reportLocation(0, -80)).toEqual({ latitude: 0, longitude: -80, locality: '', city: '', district: '', state: '', country: '' });
  });
  it('preserves GPS latitude/longitude and its timeout/error behavior', () => {
    const select = vi.fn(), fail = vi.fn();
    const getCurrentPosition = vi.fn((success, _error, options) => { expect(options).toEqual({ enableHighAccuracy: true, timeout: 10000 }); success({ coords: { latitude: 13.4, longitude: 80.5 } }); });
    requestCurrentPosition({ getCurrentPosition }, select, fail); expect(select).toHaveBeenCalledWith(13.4, 80.5);
    requestCurrentPosition({ getCurrentPosition: (_success, error) => error?.({} as GeolocationPositionError) }, select, fail); expect(fail).toHaveBeenCalledOnce();
  });
});

describe('full-address fallback', () => {
  it('uses full geocoding only when autocomplete is empty and rejects low-confidence streets', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ results: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ results: [
        { formatted: 'Wrong neighbourhood', lat: 13, lon: 80, rank: { confidence: 0 } },
        { formatted: 'Exact address', lat: 13.1, lon: 80.2, rank: { confidence: 0.95 } },
      ] }) });
    vi.stubGlobal('fetch', fetch);
    const signal = new AbortController().signal;
    const results = await searchPlaces('a complete street address', signal, 'test-key');
    expect(results.map(item => item.address)).toEqual(['Exact address']);
    expect(new URL(fetch.mock.calls[1][0]).pathname).toBe('/v1/geocode/search');
    expect(fetch.mock.calls[1][1].signal).toBe(signal);
  });
  it('keeps good autocomplete results without an extra provider request', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ results: [{ formatted: 'Puzhal, Chennai', lat: 13.159, lon: 80.203 }] }) });
    vi.stubGlobal('fetch', fetch);
    expect(await searchPlaces('Puzhal', new AbortController().signal, 'test-key')).toHaveLength(1);
    expect(fetch).toHaveBeenCalledOnce();
  });
  it('does not present uncertain fallback matches as the requested street', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ results: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ results: [{ formatted: 'Murugesan Street in another neighbourhood', lat: 13, lon: 80, rank: { confidence: 0 } }] }) });
    vi.stubGlobal('fetch', fetch);
    expect(await searchPlaces('Puzhal Murugesan Street', new AbortController().signal, 'test-key')).toEqual([]);
  });
});
