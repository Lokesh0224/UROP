import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Issue, LocationFilters, SeverityType } from '../types';
import { issueAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Loader2,
  AlertCircle,
  FilterX,
  Plus,
  Filter,
  X,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { IssueCard } from '../components/IssueCard';
import { ReportIssueModal } from '../components/ReportIssueModal';

export const Dashboard: React.FC = () => {
  const { user, updateUserQuota } = useAuth();
  const [params, setParams] = useSearchParams();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);

  useEffect(() => {
    if (params.get('action') === 'report') setIsReportModalOpen(true);
  }, [params]);

  const closeReport = () => {
    setIsReportModalOpen(false);
    setParams((current) => { current.delete('action'); return current; }, { replace: true });
  };

  // Filters and Sorting State
  const [filters, setFilters] = useState<LocationFilters>({
    country: '',
    state: '',
    district: '',
    city: '',
    locality: '',
  });
  const [sortBy, setSortBy] = useState<'upvotes' | 'newest'>('upvotes');
  const [showFilters, setShowFilters] = useState(false);

  // Location Tree State for Cascading Dropdowns
  const [locationTree, setLocationTree] = useState<
    Record<string, Record<string, Record<string, Record<string, string[]>>>>
  >({});

  const fetchLocationTree = async () => {
    try {
      const tree = await issueAPI.getLocationTree();
      setLocationTree(tree);
    } catch {
      console.error('Failed to load location tree');
    }
  };

  const fetchIssues = useCallback(async () => {
    try {
      setIsLoading(true);
      setError('');
      const data = await issueAPI.getIssues(filters, sortBy);
      setIssues(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch civic issues');
    } finally {
      setIsLoading(false);
    }
  }, [filters, sortBy]);

  useEffect(() => {
    fetchIssues();
    fetchLocationTree();
  }, [fetchIssues]);

  const handleCreateIssue = async (newIssueData: {
    photoUrl?: string;
    category: string;
    label: string;
    description: string;
    severity: SeverityType;
    location: any;
  }) => {
    const res = await issueAPI.createIssue(newIssueData);
    if (res.userQuota) {
      updateUserQuota(res.userQuota);
    }
    await fetchIssues();
    await fetchLocationTree();
  };

  const handleUpvoteIssue = async (issueId: string) => {
    const res = await issueAPI.upvoteIssue(issueId);
    if (res.userQuota) {
      updateUserQuota(res.userQuota);
    }
    setIssues((prevIssues) =>
      prevIssues.map((item) => (item._id === issueId ? res.issue : item))
    );
    await fetchIssues();
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const clearFilters = () => {
    setFilters({
      country: '',
      state: '',
      district: '',
      city: '',
      locality: '',
    });
    setShowFilters(false);
  };

  const removeFilter = (key: keyof LocationFilters) => {
    setFilters((prev) => ({ ...prev, [key]: '' }));
  };

  // Get cascading location options
  const countries = Object.keys(locationTree || {});
  const states =
    filters.country && locationTree[filters.country]
      ? Object.keys(locationTree[filters.country])
      : [];
  const districts =
    filters.country &&
    filters.state &&
    locationTree[filters.country]?.[filters.state]
      ? Object.keys(locationTree[filters.country][filters.state])
      : [];
  const cities =
    filters.country &&
    filters.state &&
    filters.district &&
    locationTree[filters.country]?.[filters.state]?.[filters.district]
      ? Object.keys(locationTree[filters.country][filters.state][filters.district])
      : [];
  const localities =
    filters.country &&
    filters.state &&
    filters.district &&
    filters.city &&
    locationTree[filters.country]?.[filters.state]?.[filters.district]?.[filters.city]
      ? locationTree[filters.country][filters.state][filters.district][filters.city]
      : [];

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  // Get user's location from most recent issue or default
  const userLocation = issues.find((issue) => !issue.isSample && (issue.userId?._id === user?.id || issue.userId?._id === user?._id))?.location.city;

  // Calculate stats from real data
  const reportedCount = user
    ? issues.filter((i) => {
        const userId = typeof i.userId === 'string' ? i.userId : i.userId?._id;
        return userId === user._id || userId === user.id;
      }).length
    : 0;

  const supportedCount = user?.upvotesCountYear || 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Greeting Header */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-[#2D2D2D]">
          {getGreeting()}, {user?.name || 'Citizen'} 👋
        </h1>
        {userLocation && (
          <div className="flex items-center space-x-1.5 text-sm text-[#6B6B65]">
            <MapPin className="w-4 h-4 text-[#5D866C]" />
            <span>{userLocation}, India</span>
          </div>
        )}
      </div>

      {/* Stats Row */}
      {user && (
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-[#E6D8C3] p-4 text-center">
            <p className="text-2xl font-bold text-[#5D866C]">{reportedCount}</p>
            <p className="text-xs text-[#6B6B65] font-medium">Reported</p>
          </div>
          <div className="bg-white rounded-xl border border-[#E6D8C3] p-4 text-center">
            <p className="text-2xl font-bold text-[#5D866C]">{supportedCount}</p>
            <p className="text-xs text-[#6B6B65] font-medium">Supported</p>
          </div>
          <div className="bg-white rounded-xl border border-[#E6D8C3] p-4 text-center">
            <p className="text-2xl font-bold text-[#9B9B95]">—</p>
            <p className="text-xs text-[#6B6B65] font-medium">Resolved</p>
          </div>
        </div>
      )}

      {/* Report Button */}
      <button
        onClick={() => setIsReportModalOpen(true)}
        className="w-full sm:w-auto px-6 py-3 bg-[#5D866C] hover:bg-[#4E725B] text-white rounded-xl font-semibold flex items-center justify-center space-x-2 shadow-sm transition-all active:scale-95"
      >
        <Plus className="w-5 h-5" />
        <span>Report an Issue</span>
      </button>

      {/* Section Header */}
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-[#2D2D2D]">What's happening around you?</h2>
        <p className="text-sm text-[#6B6B65]">
          See civic problems reported by people in your community.
        </p>
      </div>

      {/* Filters & Sort Toolbar */}
      <div className="bg-white rounded-xl border border-[#E6D8C3] p-3 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center space-x-1.5 ${
                activeFilterCount > 0
                  ? 'bg-[#5D866C] text-white'
                  : 'bg-[#F5F5F0] text-[#6B6B65] hover:bg-[#E6D8C3]'
              }`}
            >
              <Filter className="w-4 h-4" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.5 bg-white/20 rounded text-xs font-bold">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'upvotes' | 'newest')}
              className="px-3 py-1.5 bg-[#F5F5F0] border border-[#E6D8C3] rounded-lg text-sm font-medium text-[#2D2D2D] focus:outline-none focus:border-[#5D866C]"
            >
              <option value="upvotes">Most Supported</option>
              <option value="newest">Newest First</option>
            </select>
          </div>

          <div className="text-sm text-[#6B6B65]">
            <span className="font-semibold">{issues.length}</span> issues found
          </div>
        </div>

        {/* Active Filters Chips */}
        {activeFilterCount > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            {filters.country && (
              <button
                onClick={() => removeFilter('country')}
                className="px-2 py-1 bg-[#5D866C]/10 text-[#5D866C] rounded-md text-xs font-medium flex items-center space-x-1 hover:bg-[#5D866C]/20"
              >
                <span>{filters.country}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {filters.state && (
              <button
                onClick={() => removeFilter('state')}
                className="px-2 py-1 bg-[#5D866C]/10 text-[#5D866C] rounded-md text-xs font-medium flex items-center space-x-1 hover:bg-[#5D866C]/20"
              >
                <span>{filters.state}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {filters.city && (
              <button
                onClick={() => removeFilter('city')}
                className="px-2 py-1 bg-[#5D866C]/10 text-[#5D866C] rounded-md text-xs font-medium flex items-center space-x-1 hover:bg-[#5D866C]/20"
              >
                <span>{filters.city}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            {filters.locality && (
              <button
                onClick={() => removeFilter('locality')}
                className="px-2 py-1 bg-[#5D866C]/10 text-[#5D866C] rounded-md text-xs font-medium flex items-center space-x-1 hover:bg-[#5D866C]/20"
              >
                <span>{filters.locality}</span>
                <X className="w-3 h-3" />
              </button>
            )}
            <button
              onClick={clearFilters}
              className="text-xs text-[#9B9B95] hover:text-[#6B6B65] font-medium"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Filter Panel (Collapsible) */}
        {showFilters && (
          <div className="pt-3 border-t border-[#E6D8C3] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#2D2D2D] mb-1">
                Country
              </label>
              <select
                value={filters.country}
                onChange={(e) =>
                  setFilters({
                    country: e.target.value,
                    state: '',
                    district: '',
                    city: '',
                    locality: '',
                  })
                }
                className="w-full h-9 px-3 bg-[#F5F5F0] border border-[#E6D8C3] rounded-lg text-sm focus:outline-none focus:border-[#5D866C]"
              >
                <option value="">All Countries</option>
                {countries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2D2D2D] mb-1">State</label>
              <select
                value={filters.state}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    state: e.target.value,
                    district: '',
                    city: '',
                    locality: '',
                  }))
                }
                disabled={!filters.country}
                className="w-full h-9 px-3 bg-[#F5F5F0] border border-[#E6D8C3] rounded-lg text-sm focus:outline-none focus:border-[#5D866C] disabled:opacity-50"
              >
                <option value="">All States</option>
                {states.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2D2D2D] mb-1">
                District
              </label>
              <select
                value={filters.district}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    district: e.target.value,
                    city: '',
                    locality: '',
                  }))
                }
                disabled={!filters.state}
                className="w-full h-9 px-3 bg-[#F5F5F0] border border-[#E6D8C3] rounded-lg text-sm focus:outline-none focus:border-[#5D866C] disabled:opacity-50"
              >
                <option value="">All Districts</option>
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2D2D2D] mb-1">City</label>
              <select
                value={filters.city}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, city: e.target.value, locality: '' }))
                }
                disabled={!filters.district}
                className="w-full h-9 px-3 bg-[#F5F5F0] border border-[#E6D8C3] rounded-lg text-sm focus:outline-none focus:border-[#5D866C] disabled:opacity-50"
              >
                <option value="">All Cities</option>
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2D2D2D] mb-1">
                Locality
              </label>
              <select
                value={filters.locality}
                onChange={(e) => setFilters((prev) => ({ ...prev, locality: e.target.value }))}
                disabled={!filters.city}
                className="w-full h-9 px-3 bg-[#F5F5F0] border border-[#E6D8C3] rounded-lg text-sm focus:outline-none focus:border-[#5D866C] disabled:opacity-50"
              >
                <option value="">All Localities</option>
                {localities.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Feed Loading */}
      {isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3 bg-white rounded-2xl border border-[#E6D8C3]">
          <Loader2 className="w-8 h-8 text-[#5D866C] animate-spin" />
          <p className="text-sm font-semibold text-[#6B6B65]">Loading civic issues...</p>
        </div>
      ) : issues.length === 0 ? (
        /* Empty State */
        <div className="py-16 px-6 text-center bg-white rounded-2xl border border-[#E6D8C3] space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#5D866C]/10 text-[#5D866C] flex items-center justify-center">
            <FilterX className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#2D2D2D]">No Issues Found</h3>
            <p className="text-sm text-[#6B6B65] max-w-sm mx-auto mt-1">
              {activeFilterCount > 0
                ? 'No issues match your filters. Try adjusting or clearing filters.'
                : 'No civic issues reported yet. Be the first to report one!'}
            </p>
          </div>
          {activeFilterCount > 0 && (
            <button
              onClick={clearFilters}
              className="px-4 py-2 bg-[#F5F5F0] text-[#2D2D2D] rounded-lg text-sm font-medium hover:bg-[#E6D8C3]"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        /* Issue Cards */
        <div className="space-y-4">
          {issues.map((issue) => (
            <IssueCard key={issue._id} issue={issue} onUpvote={handleUpvoteIssue} />
          ))}
        </div>
      )}

      {/* Report Issue Modal */}
      <ReportIssueModal
        isOpen={isReportModalOpen}
        onClose={closeReport}
        onSubmit={handleCreateIssue}
        onUpvote={handleUpvoteIssue}
      />
    </div>
  );
};
