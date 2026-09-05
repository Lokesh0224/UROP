import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from '../components/Navbar';
import { LeftSidebar } from '../components/LeftSidebar';
import { RightSidebar } from '../components/RightSidebar';
import { IssueCard } from '../components/IssueCard';
import { AddIssueModal } from '../components/AddIssueModal';
import { Issue, LocationFilters, SeverityType } from '../types';
import { issueAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Loader2, RefreshCw, AlertCircle, MapPin, Sparkles, FilterX } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { updateUserQuota } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);

  // Filters and Sorting State
  const [filters, setFilters] = useState<LocationFilters>({
    country: '',
    state: '',
    district: '',
    city: '',
    locality: '',
  });

  const [sortBy, setSortBy] = useState<'upvotes' | 'newest'>('upvotes');

  // Location Tree State for Cascading Dropdowns
  const [locationTree, setLocationTree] = useState<
    Record<string, Record<string, Record<string, Record<string, string[]>>>>
  >({});

  const fetchLocationTree = async () => {
    try {
      const tree = await issueAPI.getLocationTree();
      setLocationTree(tree);
    } catch (err) {
      console.error('Failed to load location tree', err);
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
    description: string;
    severity: SeverityType;
    location: any;
  }) => {
    const res = await issueAPI.createIssue(newIssueData);
    if (res.userQuota) {
      updateUserQuota(res.userQuota);
    }
    // Refresh issues feed and location hierarchy tree
    await fetchIssues();
    await fetchLocationTree();
  };

  const handleUpvoteIssue = async (issueId: string) => {
    const res = await issueAPI.upvoteIssue(issueId);
    if (res.userQuota) {
      updateUserQuota(res.userQuota);
    }
    // Update local issue state with updated issue count and upvotedBy list
    setIssues((prevIssues) =>
      prevIssues.map((item) => (item._id === issueId ? res.issue : item))
    );
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[#F5F5F0] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 3-Column Grid Layout */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Column 1: Left Sidebar (Filters, Add Button, Sort) */}
          <LeftSidebar
            onOpenAddModal={() => setIsAddModalOpen(true)}
            filters={filters}
            onFilterChange={setFilters}
            sortBy={sortBy}
            onSortChange={setSortBy}
            locationTree={locationTree}
          />

          {/* Column 2: Center Feed (Civic Issue Cards) */}
          <section className="flex-1 w-full space-y-6">
            {/* Center Feed Header Bar */}
            <div className="bg-[#E6D8C3] p-4 rounded-2xl border border-[#C2A68C] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#2B2B28] flex items-center gap-2">
                  Civic Issues Feed
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#5D866C] text-white font-semibold">
                    {issues.length} {issues.length === 1 ? 'Report' : 'Reports'}
                  </span>
                </h2>
                <p className="text-xs text-[#6B6B65]">
                  Sorted by: <span className="font-semibold text-[#5D866C] capitalize">{sortBy}</span>
                  {activeFilterCount > 0 && ` • ${activeFilterCount} Active Location Filter(s)`}
                </p>
              </div>

              {/* Active Filter Tags Bar */}
              <div className="flex items-center gap-2 flex-wrap">
                {filters.country && (
                  <span className="text-xs px-2 py-1 rounded-md bg-[#F5F5F0] border border-[#C2A68C] text-[#2B2B28] font-medium flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#5D866C]" /> {filters.country}
                  </span>
                )}
                {filters.state && (
                  <span className="text-xs px-2 py-1 rounded-md bg-[#F5F5F0] border border-[#C2A68C] text-[#2B2B28] font-medium">
                    › {filters.state}
                  </span>
                )}
                {filters.locality && (
                  <span className="text-xs px-2 py-1 rounded-md bg-[#5D866C]/15 border border-[#5D866C]/30 text-[#5D866C] font-semibold">
                    › {filters.locality}
                  </span>
                )}
                <button
                  onClick={fetchIssues}
                  className="p-2 rounded-lg bg-[#F5F5F0] hover:bg-[#C2A68C]/30 border border-[#C2A68C] text-[#2B2B28] transition-colors"
                  title="Refresh Feed"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-[#5D866C]' : ''}`} />
                </button>
              </div>
            </div>

            {/* Error Banner */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Feed Loading Spinner */}
            {isLoading ? (
              <div className="py-20 flex flex-col items-center justify-center space-y-3 bg-[#E6D8C3]/40 rounded-2xl border border-[#C2A68C]">
                <Loader2 className="w-8 h-8 text-[#5D866C] animate-spin" />
                <p className="text-xs font-semibold text-[#6B6B65]">Fetching civic issue reports...</p>
              </div>
            ) : issues.length === 0 ? (
              /* Empty Feed Fallback */
              <div className="py-16 px-6 text-center bg-[#E6D8C3] rounded-2xl border border-[#C2A68C] space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-[#5D866C]/15 text-[#5D866C] flex items-center justify-center border border-[#5D866C]/30">
                  <FilterX className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#2B2B28]">No Issues Found</h3>
                  <p className="text-xs text-[#6B6B65] max-w-sm mx-auto mt-1">
                    No geotagged civic reports match your current location filters. Try clearing location filters or submit a new report.
                  </p>
                </div>
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-[#5D866C] hover:bg-[#4A6E57] text-white text-xs font-bold transition-all shadow-md"
                >
                  Report First Issue Here
                </button>
              </div>
            ) : (
              /* Issue Cards List */
              <div className="space-y-6">
                {issues.map((issue) => (
                  <IssueCard
                    key={issue._id}
                    issue={issue}
                    onUpvote={handleUpvoteIssue}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Column 3: Right Sidebar (User Profile Snippet & Live Quota Counter) */}
          <RightSidebar />
        </div>
      </main>

      {/* Add Issue Modal */}
      <AddIssueModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleCreateIssue}
      />
    </div>
  );
};
