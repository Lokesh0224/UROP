import { ReportSearch } from '../components/ReportSearch';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Issue, LocationFilters, SeverityType } from '../types';
import { supportIssue } from '../services/citizenSupport';
import { issueAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Loader2,
  AlertCircle,
  FilterX,
  Plus,
  Filter,
  ChevronDown,
  X,
} from 'lucide-react';
import { IssueSkeleton } from '../components/IssueSkeleton';
import { IssueCard } from '../components/IssueCard';
import { ReportIssueModal } from '../components/ReportIssueModal';

export const Dashboard: React.FC = () => {
  const { updateUserQuota } = useAuth();
  const [params, setParams] = useSearchParams();
  const searchQuery = (params.get('q') || '').slice(0, 100);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const requestVersion = useRef(0);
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
    const version = ++requestVersion.current;
    try {
      setIsLoading(true);
      setError('');
      const data = await issueAPI.getIssues(filters, sortBy, searchQuery);
      if (version === requestVersion.current) setIssues(data);
    } catch (err: any) {
      if (version === requestVersion.current) setError(err.response?.data?.message || 'Failed to fetch civic issues');
    } finally {
      if (version === requestVersion.current) setIsLoading(false);
    }
  }, [filters, sortBy, searchQuery]);

  useEffect(() => {
    fetchIssues();
    fetchLocationTree();
    return () => { requestVersion.current++; };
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
    return res.issue;
  };

  const handleUpvoteIssue = (issueId: string) => supportIssue(issueId, {
    onQuota: updateUserQuota,
    onIssue: updated => setIssues(previous => previous.map(item => item._id === issueId ? updated : item)
      .sort((a, b) => sortBy === 'upvotes' ? b.upvotes - a.upvotes : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())),
  });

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[#2D2D2D]">{searchQuery ? 'Search results' : 'Reports'}</h1>
        <button
          type="button"
          onClick={() => setIsReportModalOpen(true)}
          className="min-h-11 shrink-0 px-4 py-2.5 bg-[#5D866C] hover:bg-[#4E725B] text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D866C] focus-visible:ring-offset-2"
        >
          <Plus aria-hidden="true" className="w-4 h-4" />
          Report an issue
        </button>
      </div>

      {/* Filters & Sort Toolbar */}
      <div className="space-y-3">
        <ReportSearch />
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              aria-expanded={showFilters}
              aria-controls="report-filters"
              onClick={() => setShowFilters(!showFilters)}
              className={`min-h-11 px-4 py-2.5 border rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D866C] focus-visible:ring-offset-2 bg-white border-[#C2A68C] text-[#2D2D2D] hover:bg-[#F5F5F0]`}
            >
              <Filter aria-hidden="true" className="w-4 h-4" />
              <span>Filters</span>
              <ChevronDown aria-hidden="true" className={`w-4 h-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.5 bg-[#F5F5F0] rounded text-xs font-bold">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'upvotes' | 'newest')}
              aria-label="Sort reports"
              className="min-h-11 px-3 py-2.5 bg-white border border-[#C2A68C] rounded-lg text-sm font-medium text-[#2D2D2D] focus:outline-none focus:border-[#5D866C]"
            >
              <option value="upvotes">Most Supported</option>
              <option value="newest">Newest First</option>
            </select>
          </div>

          <div className="text-sm text-[#6B6B65]">
            {isLoading ? 'Loading…' : <><span className="font-semibold">{issues.length}</span> {issues.length === 1 ? 'report' : 'reports'}</>}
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
          <div id="report-filters" className="motion-state pt-3 border-t border-[#E6D8C3] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
        <IssueSkeleton />
      ) : issues.length === 0 ? (
        /* Empty State */
        <div className="motion-state py-16 px-6 text-center bg-white rounded-2xl border border-[#E6D8C3] space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#5D866C]/10 text-[#5D866C] flex items-center justify-center">
            <FilterX className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#2D2D2D]">No Issues Found</h3>
            <p className="text-sm text-[#6B6B65] max-w-sm mx-auto mt-1">
              {searchQuery ? 'Try different words or clear search.' : activeFilterCount > 0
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
