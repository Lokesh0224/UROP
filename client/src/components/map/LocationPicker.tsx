import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { requestCurrentPosition } from '../../utils/locationSelection';
import { LocationSearch } from './LocationSearch';
import { PlaceNavigation } from './PlaceNavigation';
import { Place } from '../../services/geocoding';
import { MapPin, Loader2 } from 'lucide-react';

delete (L.Icon.Default.prototype as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface LocationPickerProps {
  initialPosition?: [number, number];
  onLocationSelect: (lat: number, lng: number, place?: Place) => void;
  height?: string;
  selectedAddress?: string;
  isResolvingAddress?: boolean;
}

const MapSelection: React.FC<{ position: [number, number] | null; onSelect: (lat: number, lng: number) => void }> = ({ position, onSelect }) => {
  const map = useMap();
  useEffect(() => {
    const element = map.getContainer();
    element.setAttribute('role', 'region');
    element.setAttribute('aria-label', 'Report location map. Use arrow keys to pan, then choose Use map center.');
  }, [map]);
  useEffect(() => { if (position) map.setView(position, map.getZoom()); }, [map, position]);
  useMapEvents({ click: (event) => onSelect(event.latlng.lat, event.latlng.lng) });
  return <button type="button" onClick={() => { const center = map.getCenter(); onSelect(center.lat, center.lng); }} className="absolute bottom-6 left-3 z-[1000] min-h-11 px-3 bg-white text-[#2C5339] border border-gray-300 rounded-lg font-semibold text-sm">Use map center</button>;
};

export const LocationPicker: React.FC<LocationPickerProps> = ({ initialPosition, onLocationSelect, height = '400px', selectedAddress = '', isResolvingAddress = false }) => {
  const [position, setPosition] = useState<[number, number] | null>(initialPosition ?? null);
  const [latitude, setLatitude] = useState(initialPosition?.[0].toString() ?? '');
  const [longitude, setLongitude] = useState(initialPosition?.[1].toString() ?? '');
  const [isLocating, setIsLocating] = useState(false);
  const [searchedPlace, setSearchedPlace] = useState<Place | null>(null);
  const gpsAttempt = React.useRef(0);
  useEffect(() => () => { gpsAttempt.current++; }, []);
  const [error, setError] = useState('');

  const select = (lat: number, lng: number, place?: Place) => {
    gpsAttempt.current++;
    setIsLocating(false);
    setSearchedPlace(place ?? null);
    setPosition([lat, lng]);
    setLatitude(lat.toString());
    setLongitude(lng.toString());
    setError('');
    onLocationSelect(lat, lng, place);
  };
  const useCoordinates = () => {
    const lat = Number(latitude), lng = Number(longitude);
    if (!latitude.trim() || !longitude.trim() || !Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setError('Enter latitude from −90 to 90 and longitude from −180 to 180.');
      return;
    }
    select(lat, lng);
  };
  const getCurrentLocation = () => {
    if (!navigator.geolocation) { setError('Location access is unavailable. Select on the map or enter coordinates.'); return; }
    setIsLocating(true);
    const attempt = ++gpsAttempt.current;
    requestCurrentPosition(navigator.geolocation, (latitude, longitude) => {
      if (attempt !== gpsAttempt.current) return;
      select(latitude, longitude);
      setIsLocating(false);
    }, () => {
      if (attempt !== gpsAttempt.current) return;
      setIsLocating(false);
      setError('Your location could not be read. Select on the map or enter coordinates.');
    });
  };

  const address = searchedPlace?.address || selectedAddress;

  return (
    <div className="space-y-3">
      <LocationSearch showSelectedAddress={false} selectedAddress={searchedPlace?.address} onSelect={(place) => select(place.latitude, place.longitude, place)} onClear={() => setSearchedPlace(null)} />
      <button type="button" onClick={getCurrentLocation} disabled={isLocating} className="min-h-11 px-3 bg-white rounded-lg border border-gray-300 text-[#2C5339] font-semibold flex items-center gap-2">
        {isLocating ? <Loader2 className="w-5 h-5 animate-spin" /> : <MapPin className="w-5 h-5" />}
        {isLocating ? 'Finding your location…' : 'Use my location'}
      </button>
      <div className="relative z-0" style={{ height }}>
        <MapContainer center={initialPosition ?? [13.0827, 80.2707]} zoom={15} keyboard={true} style={{ height: '100%', width: '100%', borderRadius: '12px' }} scrollWheelZoom={true}>
          <TileLayer attribution='<a href="https://www.geoapify.com/">Geoapify</a> · &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <PlaceNavigation place={searchedPlace} />
          <MapSelection position={searchedPlace ? null : position} onSelect={select} />
          {position && <Marker position={position} title="Selected report location" alt="Selected report location" />}
        </MapContainer>
      </div>
      {position && <p role="status" className="rounded-lg bg-[#F5F5F0] px-3 py-2 text-sm leading-relaxed text-[#4B4B45] break-words">
        <span className="sr-only">Selected location: </span>
        {isResolvingAddress ? 'Finding address…' : address || `Address unavailable · ${position[0].toFixed(5)}, ${position[1].toFixed(5)}`}
      </p>}
      <details>
        <summary className="cursor-pointer text-sm text-[#3F654C] underline underline-offset-2">Enter coordinates</summary>
        <div className="mt-3 space-y-3">
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-semibold text-[#2D2D2D]">Latitude<input type="number" step="any" min={-90} max={90} value={latitude} onChange={(event) => setLatitude(event.target.value)} className="mt-1 w-full min-h-11 px-3 border border-gray-300 rounded-lg text-base" /></label>
        <label className="text-sm font-semibold text-[#2D2D2D]">Longitude<input type="number" step="any" min={-180} max={180} value={longitude} onChange={(event) => setLongitude(event.target.value)} className="mt-1 w-full min-h-11 px-3 border border-gray-300 rounded-lg text-base" /></label>
      </div>
      <button type="button" onClick={useCoordinates} className="min-h-11 px-3 border border-gray-300 rounded-lg text-[#2C5339] font-semibold">Use coordinates</button>
        </div>
      </details>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {!position && <p role="status" className="text-sm text-[#4B4B45]">Place a pin to continue.</p>}
    </div>
  );
};
