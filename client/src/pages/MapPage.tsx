import React, { useState, useEffect } from 'react';
import { LocationSearch } from '../components/map/LocationSearch';
import { Place } from '../services/geocoding';
import { CivicMap } from '../components/map/CivicMap';
import { Issue, LocationFilters } from '../types';
import { issueAPI } from '../services/api';
import {
  MapPin,
  TrendingUp,
  Loader2,
  Filter,
  Layers,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getResponsibleAuthority } from '../utils/authority';

export const MapPage: React.FC = () => {
  const navigate = useNavigate();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [searchedPlace, setSearchedPlace] = useState<Place | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([13.0827, 80.2707]);

  useEffect(() => {
    const fetchIssues = async () => {
      try {
        setIsLoading(true);
        const data = await issueAPI.getIssues();
        setIssues(data);
        if (data.length > 0 && data[0].location?.latitude) {
          setMapCenter([data[0].location.latitude, data[0].location.longitude]);
          setSelectedIssueId(data[0]._id);
        }
      } catch (err) {
        console.error('Failed to load map issues:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchIssues();
  }, []);

  const filteredIssues = issues.filter((issue) => {
    if (selectedSeverity === 'all') return true;
    return issue.severity === selectedSeverity;
  });

  const selectedIssue = filteredIssues.find((issue) => issue._id === selectedIssueId) ?? filteredIssues[0] ?? null;

  const handleIssueSelect = (issue: Issue) => {
    setSearchedPlace(null);
    setSelectedIssueId(issue._id);
    if (issue.location?.latitude && issue.location?.longitude) {
      setMapCenter([issue.location.latitude, issue.location.longitude]);
    }
  };

  return (
    <div className="h-[calc(100dvh-7.5rem)] lg:h-[calc(100dvh-3.5rem)] flex flex-col md:flex-row overflow-hidden">
      {/* Left Sidebar List */}
      <div className="w-full md:w-96 bg-white border-r border-[#E6D8C3] flex flex-col h-1/2 md:h-full z-10 shadow-lg">
        {/* Filters Header */}
        <div className="p-4 border-b border-[#E6D8C3] space-y-3 bg-[#F5F5F0]">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#2D2D2D] flex items-center space-x-2">
              <Layers className="w-4 h-4 text-[#5D866C]" />
              <span>Civic Map View</span>
            </h2>
            <span className="text-xs font-semibold px-2 py-0.5 bg-[#5D866C] text-white rounded-full">
              {filteredIssues.length} issues
            </span>
          </div>

          <LocationSearch selectedAddress={searchedPlace?.address} onSelect={setSearchedPlace} onClear={() => setSearchedPlace(null)} />

          {/* Severity Filter Pills */}
          <div className="flex space-x-1.5 overflow-x-auto pb-1">
            {['all', 'Critical', 'High', 'Medium', 'Low'].map((sev) => (
              <button
                key={sev}
                aria-pressed={selectedSeverity === sev}
                onClick={() => { setSearchedPlace(null); setSelectedSeverity(sev); }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  selectedSeverity === sev
                    ? 'bg-[#5D866C] text-white'
                    : 'bg-white text-[#6B6B65] border border-[#E6D8C3] hover:bg-gray-50'
                }`}
              >
                {sev === 'all' ? 'All Severities' : sev}
              </button>
            ))}
          </div>
        </div>

        {/* Issue Cards Scrollable List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {isLoading ? (
            <div className="flex justify-center items-center h-48">
              <Loader2 className="w-6 h-6 text-[#5D866C] animate-spin" />
            </div>
          ) : filteredIssues.length === 0 ? (
            <div className="text-center py-12 text-sm text-[#9B9B95]">
              No civic issues match your filter.
            </div>
          ) : (
            filteredIssues.map((issue) => {
              const authority = getResponsibleAuthority(issue.description, issue.location);
              const isSelected = selectedIssue?._id === issue._id;

              return (
                <button
                  type="button"
                  key={issue._id}
                  aria-pressed={isSelected}
                  aria-label={`${issue.isSample ? 'Sample: ' : ''}${issue.description}`}
                  onClick={() => handleIssueSelect(issue)}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-[#5D866C]/5 border-[#5D866C] shadow-sm'
                      : 'bg-white border-[#E6D8C3] hover:border-[#C2A68C]'
                  }`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold text-white ${
                        issue.severity === 'Critical'
                          ? 'bg-red-500'
                          : issue.severity === 'High'
                          ? 'bg-orange-500'
                          : issue.severity === 'Medium'
                          ? 'bg-yellow-500'
                          : 'bg-blue-500'
                      }`}
                    >
                      {issue.severity}
                    </span>

                    <span className="text-[10px] text-[#9B9B95] font-medium">
                      {authority.category}
                    </span>
                  </div>

                  {issue.isSample && <p className="text-sm font-semibold text-amber-900 mb-2">Sample · Counts are illustrative</p>}
                  <p className="text-xs font-semibold text-[#2D2D2D] line-clamp-2 mb-2">
                    {issue.description}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-[#6B6B65]">
                    <div className="flex items-center space-x-1 truncate max-w-[180px]">
                      <MapPin className="w-3 h-3 text-[#5D866C] flex-shrink-0" />
                      <span className="truncate">{issue.location?.locality || issue.location?.city}</span>
                    </div>

                    <div className="flex items-center space-x-1 text-[#5D866C] font-semibold">
                      <TrendingUp className="w-3 h-3" />
                      <span>{issue.upvotes}</span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Selected Issue Quick View Footer */}
        {selectedIssue && (
          <div key={selectedIssue._id} className="motion-state p-3 bg-[#F5F5F0] border-t border-[#E6D8C3] flex items-center justify-between">
            <div className="truncate mr-2">
              <p className="text-xs font-bold text-[#2D2D2D] truncate">
                {selectedIssue.description}
              </p>
              <p className="text-[10px] text-[#6B6B65] truncate">
                {selectedIssue.location.locality}, {selectedIssue.location.city}
              </p>
            </div>
            <button
              onClick={() => navigate(`/issue/${selectedIssue._id}`)}
              className="min-h-11 px-3 py-2 bg-[#5D866C] text-white rounded-lg text-xs font-semibold hover:bg-[#4E725B] flex items-center space-x-1 flex-shrink-0"
            >
              <span>View</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Main Map View */}
      <div className="flex-1 min-h-0 md:h-full relative z-0">
        <CivicMap
          searchedPlace={searchedPlace}
          issues={filteredIssues}
          selectedIssueId={selectedIssue?._id}
          center={selectedIssue ? [selectedIssue.location.latitude, selectedIssue.location.longitude] : mapCenter}
          zoom={13}
          onMarkerClick={handleIssueSelect}
          height="100%"
        />
      </div>
    </div>
  );
};
