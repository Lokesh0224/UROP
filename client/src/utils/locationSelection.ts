import type { Place } from '../services/geocoding';
import type { LocationData } from '../types';

/** Leaflet uses [latitude, longitude]; the server owns GeoJSON [longitude, latitude]. */
export function reportLocation(latitude: number, longitude: number, place?: Place): LocationData {
  return { latitude, longitude, country: place?.country ?? '', state: place?.state ?? '', district: place?.district ?? '', city: place?.city ?? '', locality: place?.locality ?? '' };
}

export function requestCurrentPosition(geolocation: Pick<Geolocation, 'getCurrentPosition'>, onSuccess: (latitude: number, longitude: number) => void, onError: () => void) {
  geolocation.getCurrentPosition((result) => onSuccess(result.coords.latitude, result.coords.longitude), onError, { enableHighAccuracy: true, timeout: 10000 });
}
