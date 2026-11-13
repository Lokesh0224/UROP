import type { Place } from '../services/geocoding';
export const placePosition = (place: Pick<Place, 'latitude' | 'longitude'>): [number, number] => [place.latitude, place.longitude];
export function navigateToPlace(map: { flyTo: (position: [number, number], zoom: number, options: { animate: boolean; duration: number }) => unknown; stop: () => unknown }, place: Place, reducedMotion: boolean) {
  map.stop();
  map.flyTo(placePosition(place), 16, { animate: !reducedMotion, duration: 0.7 });
}
