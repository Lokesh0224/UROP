import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Loader2 } from 'lucide-react';

// Fix Leaflet default marker icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface LocationPickerProps {
  initialPosition?: [number, number];
  onLocationSelect: (lat: number, lng: number) => void;
  height?: string;
}

const MapClickHandler: React.FC<{
  onPositionChange: (lat: number, lng: number) => void;
}> = ({ onPositionChange }) => {
  useMapEvents({
    click(e) {
      onPositionChange(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

export const LocationPicker: React.FC<LocationPickerProps> = ({
  initialPosition,
  onLocationSelect,
  height = '400px',
}) => {
  const [position, setPosition] = useState<[number, number] | null>(
    initialPosition || null
  );
  const [isLocating, setIsLocating] = useState(false);

  const handlePositionChange = (lat: number, lng: number) => {
    const newPosition: [number, number] = [lat, lng];
    setPosition(newPosition);
    onLocationSelect(lat, lng);
  };

  const getCurrentLocation = () => {
    setIsLocating(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          handlePositionChange(pos.coords.latitude, pos.coords.longitude);
          setIsLocating(false);
        },
        (error) => {
          console.error('Geolocation error:', error);
          setIsLocating(false);
          // Fallback to Chennai
          if (!position) {
            handlePositionChange(13.0827, 80.2707);
          }
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else {
      setIsLocating(false);
      if (!position) {
        handlePositionChange(13.0827, 80.2707);
      }
    }
  };

  useEffect(() => {
    if (!initialPosition && !position) {
      getCurrentLocation();
    }
  }, []);

  const center: [number, number] = position || initialPosition || [13.0827, 80.2707];

  return (
    <div className="relative" style={{ height }}>
      <div className="absolute top-3 right-3 z-[1000] flex flex-col space-y-2">
        <button
          onClick={getCurrentLocation}
          disabled={isLocating}
          className="p-2.5 bg-white rounded-lg shadow-md hover:shadow-lg border border-gray-200 transition-all disabled:opacity-50"
          title="Use my location"
        >
          {isLocating ? (
            <Loader2 className="w-5 h-5 text-[#5D866C] animate-spin" />
          ) : (
            <MapPin className="w-5 h-5 text-[#5D866C]" />
          )}
        </button>
      </div>

      {position ? (
        <MapContainer
          center={center}
          zoom={15}
          style={{ height: '100%', width: '100%', borderRadius: '12px' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onPositionChange={handlePositionChange} />
          {position && <Marker position={position} />}
        </MapContainer>
      ) : (
        <div className="h-full w-full bg-gray-100 rounded-lg flex items-center justify-center">
          <div className="text-center space-y-2">
            <Loader2 className="w-8 h-8 text-[#5D866C] animate-spin mx-auto" />
            <p className="text-sm text-gray-600">Loading map...</p>
          </div>
        </div>
      )}

      {position && (
        <div className="mt-2 text-xs text-gray-600 bg-white p-2 rounded border border-gray-200">
          <span className="font-medium">Selected:</span> {position[0].toFixed(6)},{' '}
          {position[1].toFixed(6)}
        </div>
      )}
    </div>
  );
};
