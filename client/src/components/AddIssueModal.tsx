import React, { useState, useEffect } from 'react';
import { X, Camera, MapPin, AlertCircle, Loader2, Upload, Sparkles, Check } from 'lucide-react';
import { SeverityType } from '../types';
import { useAuth } from '../context/AuthContext';

interface AddIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    photoUrl?: string;
    description: string;
    severity: SeverityType;
    location: {
      latitude: number;
      longitude: number;
      country: string;
      state: string;
      district: string;
      city: string;
      locality: string;
    };
  }) => Promise<void>;
}

// Preset sample civic issue geotagged photos for quick testing
const PRESET_PHOTOS = [
  {
    label: 'Road Pothole',
    url: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800',
  },
  {
    label: 'Overflowing Bin',
    url: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800',
  },
  {
    label: 'Damaged Light',
    url: 'https://images.unsplash.com/photo-1509114397022-ed747cca3f65?w=800',
  },
  {
    label: 'Broken Walkway',
    url: 'https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=800',
  },
];

export const AddIssueModal: React.FC<AddIssueModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const { user } = useAuth();
  const [photoUrl, setPhotoUrl] = useState('');
  const [customPhotoInput, setCustomPhotoInput] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<SeverityType>('Medium');

  // Geolocation fields
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [country, setCountry] = useState('India');
  const [state, setState] = useState('Maharashtra');
  const [district, setDistrict] = useState('Mumbai Suburban');
  const [city, setCity] = useState('Mumbai');
  const [locality, setLocality] = useState('Bandra West');

  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationStatus, setLocationStatus] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Auto-trigger geolocation whenever modal opens
  useEffect(() => {
    if (isOpen) {
      detectGeolocation();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  const isPostQuotaExhausted = user ? user.postsLeft <= 0 : false;

  // HTML5 Geolocation API auto-fetch + reverse geocoding
  const detectGeolocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus('Geolocation is not supported by your browser.');
      return;
    }

    setIsDetectingLocation(true);
    setLocationStatus('Fetching GPS coordinates...');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        // Use full-precision coords from the browser
        setLatitude(lat);
        setLongitude(lng);

        setLocationStatus('Reverse-geocoding location address...');

        try {
          // OpenStreetMap Nominatim reverse geocoding endpoint
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
          );
          const data = await res.json();

          if (data && data.address) {
            const addr = data.address;
            setCountry(addr.country || 'India');
            setState(addr.state || addr.region || 'Maharashtra');
            setDistrict(addr.state_district || addr.county || 'Mumbai Suburban');
            setCity(addr.city || addr.town || addr.municipality || 'Mumbai');
            setLocality(
              addr.suburb || addr.neighbourhood || addr.residential || addr.road || 'Central Locality'
            );
            setLocationStatus('Location auto-detected successfully!');
          } else {
            setLocationStatus('Coordinates fetched! You can adjust details below.');
          }
        } catch (err) {
          setLocationStatus('GPS coordinates fetched! Reverse-geocoding fallback enabled.');
        } finally {
          setIsDetectingLocation(false);
        }
      },
      (err) => {
        setIsDetectingLocation(false);
        setLocationStatus('Unable to retrieve GPS location. Using default/manual input.');
      },
      { timeout: 15000, enableHighAccuracy: true, maximumAge: 0 }
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleClearPhoto = () => {
    setPhotoUrl('');
    setCustomPhotoInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPostQuotaExhausted) {
      setErrorMsg('You have reached your maximum annual limit of 10 posts.');
      return;
    }

    if (latitude === null || longitude === null) {
      setErrorMsg('Location not detected yet. Please click "Auto-Detect Live GPS" or wait.');
      return;
    }

    const finalPhoto = customPhotoInput || photoUrl;

    if (!description.trim()) {
      setErrorMsg('Please enter a description for the issue.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg('');

      await onSubmit({
        photoUrl: finalPhoto ? finalPhoto.trim() : '',
        description: description.trim(),
        severity,
        location: {
          latitude: latitude!,
          longitude: longitude!,
          country: country.trim(),
          state: state.trim(),
          district: district.trim(),
          city: city.trim(),
          locality: locality.trim(),
        },
      });

      onClose();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to post issue. Check inputs.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-[#0] z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-[#F5F5F0] w-full max-w-2xl rounded-3xl border border-[#C2A68C] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-[#E6D8C3] px-6 py-4 border-b border-[#C2A68C] flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-[#5D866C] text-white flex items-center justify-center">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#2B2B28]">Report New Civic Issue</h2>
              <p className="text-xs text-[#6B6B65]">Geotagged Issue Submission Form</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-[#6B6B65] hover:text-[#2B2B28] hover:bg-[#C2A68C]/30 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6">
          {/* Quota Exhausted Warning Guard */}
          {isPostQuotaExhausted && (
            <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
              <div>
                <p className="font-bold">Post Quota Limit Reached (10 / 10)</p>
                <p>You have reached your annual posting limit for this calendar year.</p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 1. Photo Selection & Geotag Preview */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-[#2B2B28] uppercase tracking-wider">
                1. Photo Upload <span className="text-[#6B6B65] font-normal lowercase">(Optional)</span>
              </label>

              {(photoUrl || customPhotoInput) && (
                <button
                  type="button"
                  onClick={handleClearPhoto}
                  className="text-xs text-red-600 hover:text-red-800 underline font-medium"
                >
                  Remove Photo
                </button>
              )}
            </div>

            {/* Photo Preview Container */}
            <div className="relative h-48 rounded-2xl overflow-hidden border-2 border-dashed border-[#C2A68C] bg-[#E6D8C3]/50 flex items-center justify-center">
              {photoUrl || customPhotoInput ? (
                <img
                  src={customPhotoInput || photoUrl}
                  alt="Issue Preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center p-4">
                  <Camera className="w-10 h-10 mx-auto text-[#5D866C]/60 mb-2" />
                  <p className="text-xs font-medium text-[#2B2B28]">No photo attached (Optional)</p>
                  <p className="text-[11px] text-[#6B6B65] mt-1">Select a photo preset below, upload a file, or submit without an image.</p>
                </div>
              )}

              <div className="absolute bottom-2 right-2 bg-black/70 backdrop-blur-md text-white px-2.5 py-1 rounded-lg text-[10px] font-mono flex items-center gap-1">
                {latitude === null ? (
                  <><Loader2 className="w-2.5 h-2.5 animate-spin" /> Detecting GPS...</>
                ) : (
                  <>GPS: {latitude.toFixed(6)}°, {longitude!.toFixed(6)}°</>
                )}
              </div>
            </div>

            {/* Preset Image Options */}
            <div>
              <p className="text-xs text-[#6B6B65] font-semibold mb-2">Sample Geotagged Photos (Optional):</p>
              <div className="grid grid-cols-4 gap-2">
                {PRESET_PHOTOS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setPhotoUrl(preset.url);
                      setCustomPhotoInput('');
                    }}
                    className={`relative rounded-xl overflow-hidden border-2 h-16 transition-all ${
                      photoUrl === preset.url && !customPhotoInput
                        ? 'border-[#5D866C] ring-2 ring-[#5D866C]/40'
                        : 'border-[#C2A68C] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                    <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[9px] truncate px-1 py-0.5 text-center">
                      {preset.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom File Upload or Image URL */}
            <div className="flex gap-2">
              <label className="cursor-pointer flex-1 bg-[#E6D8C3] hover:bg-[#C2A68C]/50 border border-[#C2A68C] text-[#2B2B28] text-xs font-semibold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors">
                <Upload className="w-3.5 h-3.5 text-[#5D866C]" />
                <span>Upload Photo File</span>
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
              </label>

              <input
                type="text"
                placeholder="Or paste image URL (Optional)..."
                value={customPhotoInput}
                onChange={(e) => setCustomPhotoInput(e.target.value)}
                className="flex-1 bg-[#F5F5F0] border border-[#C2A68C] rounded-xl px-3 py-2 text-xs text-[#2B2B28] focus:outline-none focus:ring-2 focus:ring-[#5D866C]"
              />
            </div>
          </div>

          {/* 2. Geolocation Section */}
          <div className="space-y-3 pt-2 border-t border-[#C2A68C]">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-[#2B2B28] uppercase tracking-wider">
                2. Geolocation Breadcrumbs
              </label>

              <button
                type="button"
                onClick={detectGeolocation}
                disabled={isDetectingLocation}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#5D866C] hover:bg-[#4A6E57] text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {isDetectingLocation ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <MapPin className="w-3.5 h-3.5" />
                )}
                <span>Auto-Detect GPS</span>
              </button>
            </div>

            {/* Desktop IP-geolocation accuracy notice */}
            <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              <AlertCircle className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
              <p className="text-[10px] text-amber-700 leading-relaxed">
                <span className="font-bold">Desktop browsers use IP-based location</span> (±10–20 km accuracy).
                For precise coordinates, open <span className="font-bold">Google Maps</span> on your phone → long-press your location → copy the coordinates below.
              </p>
            </div>

            {/* Manual Lat / Lng inputs */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#6B6B65] mb-1">
                  Latitude <span className="text-[#5D866C]">(e.g. 16.465849)</span>
                </label>
                <input
                  type="number"
                  step="any"
                  placeholder="e.g. 16.465849"
                  value={latitude ?? ''}
                  onChange={(e) => setLatitude(e.target.value === '' ? null : parseFloat(e.target.value))}
                  className="w-full bg-[#F5F5F0] border border-[#C2A68C] rounded-lg px-2.5 py-1.5 text-xs font-mono text-[#2B2B28] focus:outline-none focus:ring-2 focus:ring-[#5D866C]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#6B6B65] mb-1">
                  Longitude <span className="text-[#5D866C]">(e.g. 80.507097)</span>
                </label>
                <input
                  type="number"
                  step="any"
                  placeholder="e.g. 80.507097"
                  value={longitude ?? ''}
                  onChange={(e) => setLongitude(e.target.value === '' ? null : parseFloat(e.target.value))}
                  className="w-full bg-[#F5F5F0] border border-[#C2A68C] rounded-lg px-2.5 py-1.5 text-xs font-mono text-[#2B2B28] focus:outline-none focus:ring-2 focus:ring-[#5D866C]"
                />
              </div>
            </div>

            {locationStatus && (
              <p className="text-[11px] font-medium text-[#5D866C] italic">{locationStatus}</p>
            )}


            {/* Cascading Location Form Fields */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#E6D8C3]/50 p-4 rounded-2xl border border-[#C2A68C]">
              <div>
                <label className="block text-[11px] font-bold text-[#6B6B65] mb-1">Country</label>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full bg-[#F5F5F0] border border-[#C2A68C] rounded-lg px-2.5 py-1.5 text-xs text-[#2B2B28]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#6B6B65] mb-1">State</label>
                <input
                  type="text"
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full bg-[#F5F5F0] border border-[#C2A68C] rounded-lg px-2.5 py-1.5 text-xs text-[#2B2B28]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#6B6B65] mb-1">District</label>
                <input
                  type="text"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full bg-[#F5F5F0] border border-[#C2A68C] rounded-lg px-2.5 py-1.5 text-xs text-[#2B2B28]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#6B6B65] mb-1">City</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-[#F5F5F0] border border-[#C2A68C] rounded-lg px-2.5 py-1.5 text-xs text-[#2B2B28]"
                />
              </div>

              <div className="col-span-2 sm:col-span-2">
                <label className="block text-[11px] font-bold text-[#6B6B65] mb-1">Locality</label>
                <input
                  type="text"
                  required
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  className="w-full bg-[#F5F5F0] border border-[#C2A68C] rounded-lg px-2.5 py-1.5 text-xs text-[#2B2B28]"
                />
              </div>
            </div>
          </div>

          {/* 3. Description & Severity */}
          <div className="space-y-4 pt-2 border-t border-[#C2A68C]">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Severity Dropdown */}
              <div>
                <label className="block text-xs font-bold text-[#2B2B28] uppercase tracking-wider mb-1.5">
                  Severity Level
                </label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as SeverityType)}
                  className="w-full bg-[#F5F5F0] border border-[#C2A68C] rounded-xl px-3 py-2 text-xs font-semibold text-[#2B2B28] focus:ring-2 focus:ring-[#5D866C]"
                >
                  <option value="Low">Low Severity</option>
                  <option value="Medium">Medium Severity</option>
                  <option value="High">High Severity</option>
                </select>
              </div>

              {/* Description */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#2B2B28] uppercase tracking-wider mb-1.5">
                  Issue Details & Description
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe the civic hazard or maintenance issue..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#F5F5F0] border border-[#C2A68C] rounded-xl p-3 text-xs text-[#2B2B28] focus:outline-none focus:ring-2 focus:ring-[#5D866C]"
                ></textarea>
              </div>
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="pt-4 border-t border-[#C2A68C] flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-[#C2A68C] text-xs font-bold text-[#6B6B65] hover:bg-[#E6D8C3] transition-colors"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSubmitting || isPostQuotaExhausted}
              className="px-6 py-2.5 rounded-xl bg-[#5D866C] hover:bg-[#4A6E57] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Submit Issue Report</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
