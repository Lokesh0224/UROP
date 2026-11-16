import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { IssueTab, matchesIssueTab } from '../utils/citizenUpdates';
import { Issue } from '../types';
import { issueAPI } from '../services/api';
import {
  Loader2,
  FileText,
  TrendingUp,
  MapPin,
  Filter,
  Calendar,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { resolveImageUrl } from '../utils/image';
import { getResponsibleAuthority } from '../utils/authority';

export const MyIssues: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [allIssues, setAllIssues] = useState<Issue[]>([]);
  const [myIssues, setMyIssues] = useState<Issue[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [tab, setTab] = useState<IssueTab>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'upvotes'>('newest');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const data = await issueAPI.getIssues();
        setAllIssues(data);

        // Filter issues by current user
        const userIssues = data.filter(
          (issue) => {
            const issueUserId = typeof issue.userId === 'string' ? issue.userId : issue.userId?._id;
            return issueUserId === user?._id || issueUserId === user?.id;
          }
        );
        setMyIssues(userIssues);
      } catch (err) {
        console.error('Failed to fetch issues:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const sortedIssues = myIssues.filter(issue => matchesIssueTab(issue, tab)).sort((a, b) => {
    if (sortBy === 'upvotes') {
      return b.upvotes - a.upvotes;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#2D2D2D] flex items-center space-x-2">
            <FileText className="w-6 h-6 text-[#5D866C]" />
            <span>My Issues</span>
          </h1>
          <p className="text-sm text-[#6B6B65] mt-1">
            Track all civic issues you've reported
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-[#9B9B95]" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'upvotes')}
            className="h-9 px-3 pr-8 bg-white border border-[#E6D8C3] rounded-lg text-sm font-medium text-[#2D2D2D] focus:outline-none focus:border-[#5D866C]"
          >
            <option value="newest">Newest First</option>
            <option value="upvotes">Most Upvoted</option>
          </select>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-[#E6D8C3]">
          <p className="text-xs font-semibold text-[#6B6B65] mb-1">Total Reported</p>
          <p className="text-2xl font-bold text-[#2D2D2D]">{myIssues.length}</p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#E6D8C3]">
          <p className="text-xs font-semibold text-[#6B6B65] mb-1">Total Upvotes</p>
          <p className="text-2xl font-bold text-[#5D866C]">
            {myIssues.reduce((sum, issue) => sum + issue.upvotes, 0)}
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#E6D8C3]">
          <p className="text-xs font-semibold text-[#6B6B65] mb-1">Critical Issues</p>
          <p className="text-2xl font-bold text-red-500">
            {myIssues.filter((i) => i.severity === 'Critical').length}
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#E6D8C3]">
          <p className="text-xs font-semibold text-[#6B6B65] mb-1">Remaining Posts</p>
          <p className="text-2xl font-bold text-[#2D2D2D]">
            {Math.max(0, 10 - (user?.postsCountYear || 0))}
          </p>
        </div>
      </div>

      <div role="group" aria-label="Filter my reports" className="flex flex-wrap gap-2">{([['all', 'All'], ['open', 'Open'], ['terminal', 'Resolved/Closed']] as const).map(([value, label]) => <button key={value} aria-pressed={tab === value} onClick={() => setTab(value)} className={`min-h-11 px-4 py-2 rounded-lg text-sm font-semibold border ${tab === value ? 'bg-[#3F654C] text-white border-[#3F654C]' : 'bg-white text-[#3F654C] border-[#E6D8C3]'}`}>{label} ({myIssues.filter(issue => matchesIssueTab(issue, value)).length})</button>)}</div>
      {!isLoading && myIssues.length > 0 && sortedIssues.length === 0 && <p role="status" className="p-6 bg-white rounded-xl border border-[#E6D8C3] text-sm text-[#6B6B65]">No reports in this group. Choose another tab to see your other reports.</p>}
      {/* Issues List */}
      {isLoading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="w-8 h-8 text-[#5D866C] animate-spin" />
        </div>
      ) : myIssues.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E6D8C3] p-12 text-center">
          <FileText className="w-16 h-16 text-[#E6D8C3] mx-auto mb-4" />
          <h3 className="text-lg font-bold text-[#2D2D2D] mb-2">
            No Issues Reported Yet
          </h3>
          <p className="text-sm text-[#6B6B65] mb-6">
            Start making a difference by reporting civic issues in your area.
          </p>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-6 py-2.5 bg-[#5D866C] text-white rounded-lg font-semibold hover:bg-[#4E725B] transition-colors"
          >
            Go to Dashboard
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedIssues.map((issue) => {
            const authority = getResponsibleAuthority(issue.description, issue.location);

            return (
              <div
                key={issue._id}
                onClick={() => navigate(`/issue/${issue._id}`)}
                className="bg-white rounded-xl border border-[#E6D8C3] p-4 hover:shadow-md hover:border-[#C2A68C] transition-all cursor-pointer"
              >
                <div className="flex flex-col sm:flex-row sm:items-start space-y-3 sm:space-y-0 sm:space-x-4">
                  {/* Photo Thumbnail */}
                  {issue.photoUrl ? (
                    <div className="w-full sm:w-32 h-24 rounded-lg overflow-hidden border border-[#E6D8C3] flex-shrink-0">
                      <img
                        src={resolveImageUrl(issue.photoUrl)}
                        alt="Issue"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="hidden sm:flex w-32 h-24 rounded-lg border-2 border-dashed border-[#E6D8C3] items-center justify-center bg-[#F5F5F0] flex-shrink-0">
                      <FileText className="w-8 h-8 text-[#E6D8C3]" />
                    </div>
                  )}

                  {/* Content */}
                  <div className="flex-1 space-y-2">
                    <StatusBadge status={issue.status} />
                    <div className="flex items-center justify-between">
                      <span
                        className={`px-2.5 py-1 rounded-md text-xs font-bold text-white ${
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

                      <span className="text-xs px-2 py-1 bg-[#F5F5F0] text-[#6B6B65] font-semibold rounded border border-[#E6D8C3]">
                        {authority.category}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-[#2D2D2D] line-clamp-2">
                      {issue.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B6B65]">
                      <div className="flex items-center space-x-1">
                        <MapPin className="w-3.5 h-3.5 text-[#5D866C]" />
                        <span className="line-clamp-1">
                          {issue.location.locality}, {issue.location.city}
                        </span>
                      </div>

                      <div className="flex items-center space-x-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>
                          {new Date(issue.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      </div>

                      <div className="flex items-center space-x-1 text-[#5D866C] font-semibold">
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>{issue.upvotes} upvotes</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#F5F5F0] text-xs text-[#9B9B95]">
                      <span className="font-semibold text-[#6B6B65]">Authority:</span>{' '}
                      {authority.organization}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
