import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { Place } from '../../services/geocoding';
import { navigateToPlace } from '../../utils/placeNavigation';
export { placePosition } from '../../utils/placeNavigation';
export function PlaceNavigation({ place }: { place: Place | null }) {
  const map = useMap();
  useEffect(() => {
    if (place) navigateToPlace(map, place, window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, [map, place]);
  return null;
}
