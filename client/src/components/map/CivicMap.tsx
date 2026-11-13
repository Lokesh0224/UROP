import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { resolveImageUrl } from '../../utils/image';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Place } from '../../services/geocoding';
import { PlaceNavigation, placePosition } from './PlaceNavigation';
import { Issue } from '../../types';
import { MapPin, TrendingUp } from 'lucide-react';

// Fix Leaflet default marker icon issue with Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom severity-based marker icons
const createSeverityIcon = (severity: string, selected = false) => {
  const colors: Record<string, string> = {
    Critical: '#E74C3C',
    High: '#E67E22',
    Medium: '#F39C12',
    Low: '#3498DB',
  };

  const color = colors[severity] || '#95A5A6';

  return L.divIcon({
    className: selected ? 'custom-marker marker-selected' : 'custom-marker',
    html: `
      <div style="
        background: ${color};
        width: 28px;
        height: 28px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        border: 3px solid white;
        box-shadow: 0 3px 8px rgba(0,0,0,0.3);
      ">
        <div style="
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          transform: rotate(45deg);
        ">
        </div>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  });
};

interface MapRecenterProps {
  center: [number, number];
  zoom: number;
  suspended?: boolean;
}

const MapRecenter: React.FC<MapRecenterProps> = ({ center, zoom, suspended }) => {
  const map = useMap();

  useEffect(() => {
    if (!suspended) map.setView(center, zoom);
  }, [center[0], center[1], zoom, map, suspended]);

  return null;
};

interface CivicMapProps {
  issues: Issue[];
  selectedIssueId?: string;
  searchedPlace?: Place | null;
  center?: [number, number];
  zoom?: number;
  onMarkerClick?: (issue: Issue) => void;
  showPopups?: boolean;
  height?: string;
  className?: string;
}

export const CivicMap: React.FC<CivicMapProps> = ({
  issues,
  selectedIssueId,
  searchedPlace = null,
  center = [13.0827, 80.2707], // Chennai default
  zoom = 12,
  onMarkerClick,
  showPopups = true,
  height = '500px',
  className = '',
}) => {
  const getSeverityColor = (severity: string) => {
    const colors: Record<string, string> = {
      Critical: 'bg-red-500',
      High: 'bg-orange-500',
      Medium: 'bg-yellow-500',
      Low: 'bg-blue-500',
    };
    return colors[severity] || 'bg-gray-500';
  };

  return (
    <div className={`relative ${className}`} style={{ height }}>
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%', borderRadius: '12px' }}
        scrollWheelZoom={true}
      >
        <MapRecenter center={center} zoom={zoom} suspended={Boolean(searchedPlace)} />
        <PlaceNavigation place={searchedPlace} />
        {searchedPlace && <Marker position={placePosition(searchedPlace)} title={`Searched place: ${searchedPlace.address}`} alt={`Searched place: ${searchedPlace.address}`}><Popup><strong>Searched place</strong><p>{searchedPlace.address}</p></Popup></Marker>}

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {issues
          .filter((issue) => issue.location?.latitude && issue.location?.longitude)
          .map((issue) => (
            <Marker
              key={issue._id}
              keyboard={true}
              title={`${issue.isSample ? 'Sample: ' : ''}${issue.description}`}
              alt={`${issue.isSample ? 'Sample: ' : ''}${issue.description}`}
              position={[issue.location.latitude, issue.location.longitude]}
              icon={createSeverityIcon(issue.severity, issue._id === selectedIssueId)}
              eventHandlers={{
                click: () => onMarkerClick?.(issue),
              }}
            >
              {showPopups && (
                <Popup>
                  <div className="w-64 p-2">
                    {issue.photoUrl && (
                      <img
                        src={resolveImageUrl(issue.photoUrl)}
                        alt="Issue"
                        className="w-full h-32 object-cover rounded-lg mb-2"
                      />
                    )}

                    <div className="space-y-2">
                      {issue.isSample && <p className="font-semibold text-amber-900">Sample report · Counts are illustrative</p>}
                      <div className="flex items-center justify-between">
                        <span
                          className={`inline-flex px-2 py-1 rounded-md text-xs font-semibold text-white ${getSeverityColor(
                            issue.severity
                          )}`}
                        >
                          {issue.severity}
                        </span>
                        <div className="flex items-center space-x-1 text-xs text-gray-600">
                          <TrendingUp className="w-3 h-3" />
                          <span>{issue.upvotes}</span>
                        </div>
                      </div>

                      <p className="text-sm text-gray-800 line-clamp-2">{issue.description}</p>

                      <div className="flex items-start space-x-1 text-xs text-gray-500">
                        <MapPin className="w-3 h-3 mt-0.5 flex-shrink-0" />
                        <span className="line-clamp-2">
                          {[
                            issue.location.locality,
                            issue.location.city,
                            issue.location.district,
                          ]
                            .filter(Boolean)
                            .join(', ')}
                        </span>
                      </div>

                      <div className="text-xs text-gray-400">
                        {new Date(issue.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </div>
                    </div>
                  </div>
                </Popup>
              )}
            </Marker>
          ))}
      </MapContainer>
    </div>
  );
};
