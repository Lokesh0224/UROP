export interface Place {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  locality: string;
  city: string;
  district: string;
  state: string;
  country: string;
}

export const geocodingKey = import.meta.env.VITE_GEOAPIFY_API_KEY?.trim() ?? '';
export const hasGeocodingKey = Boolean(geocodingKey);

export function parsePlaces(data: unknown): Place[] {
  const results = (data as { results?: Record<string, unknown>[] })?.results;
  if (!Array.isArray(results)) throw new Error('Location search returned an unreadable response. Please retry.');
  return results.flatMap((p) => {
    if (!p || typeof p.lat !== 'number' || typeof p.lon !== 'number' || !Number.isFinite(p.lat) || !Number.isFinite(p.lon) || Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180 || typeof p.formatted !== 'string') return [];
    const value = (key: string) => typeof p[key] === 'string' ? p[key] as string : '';
    return [{ id: value('place_id') || `${p.lon},${p.lat}:${p.formatted}`, name: value('name') || value('address_line1') || p.formatted, address: p.formatted, latitude: p.lat, longitude: p.lon, locality: value('suburb') || value('street') || value('address_line1'), city: value('city') || value('town') || value('village'), district: value('county') || value('city'), state: value('state'), country: value('country') }];
  }).slice(0, 6);
}

export async function searchPlaces(query: string, signal: AbortSignal, key = geocodingKey): Promise<Place[]> {
  if (!key) throw new Error('Address search is not configured. Use the map or coordinates instead.');
  const params = new URLSearchParams({ text: query, apiKey: key, format: 'json', limit: '6', lang: 'en', bias: 'proximity:80.2707,13.0827' });
  const request = async (endpoint: 'autocomplete' | 'search') => {
    const response = await fetch(`https://api.geoapify.com/v1/geocode/${endpoint}?${params}`, { signal, credentials: 'omit', referrerPolicy: 'strict-origin-when-cross-origin' });
    if (!response.ok) throw new Error(response.status === 429 ? 'Address search is busy. Wait a moment, then retry.' : response.status === 401 || response.status === 403 ? 'Address search is unavailable. Use the map or coordinates, or contact support.' : 'Could not search locations. Check your connection and retry.');
    return response.json();
  };
  const suggestions = parsePlaces(await request('autocomplete'));
  if (suggestions.length || signal.aborted) return suggestions;
  // Full addresses can be absent from autocomplete. Reject low-confidence
  // fallback matches so similarly named streets are not presented as exact hits.
  const fallback = await request('search');
  if (!Array.isArray(fallback.results)) throw new Error('Location search returned an unreadable response. Please retry.');
  return parsePlaces({ results: fallback.results.filter((result: { rank?: { confidence?: number } }) =>
    typeof result.rank?.confidence === 'number' && result.rank.confidence >= 0.8
  ) });
}
