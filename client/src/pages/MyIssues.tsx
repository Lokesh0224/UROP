import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { IssueTab, matchesIssueTab } from '../utils/citizenUpdates';
import { Issue } from '../types';
import { issueAPI } from '../services/api';
import { resolveImageUrl } from '../utils/image';

const tabs = [
  { value: 'all', label: 'All', description: 'All reports' },
  { value: 'open', label: 'Open', description: 'Open reports' },
  { value: 'terminal', label: 'Done', description: 'Resolved or closed reports' },
] as const;

export const MyIssues: React.FC = () => {
  const { user } = useAuth();
  const userId = user?.id ?? user?._id;
  const [myIssues, setMyIssues] = useState<Issue[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [tab, setTab] = useState<IssueTab>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'upvotes'>('newest');

  useEffect(() => {
    let current = true;
    setIsLoading(true); setError(false);
    issueAPI.getIssues().then(issues => {
      if (!current) return;
      setMyIssues(issues.filter(issue => {
        const reporterId = typeof issue.userId === 'string' ? issue.userId : issue.userId?._id;
        return Boolean(userId) && reporterId === userId;
      }));
    }).catch(() => { if (current) setError(true); })
      .finally(() => { if (current) setIsLoading(false); });
    return () => { current = false; };
  }, [userId, retry]);

  const sortedIssues = myIssues.filter(issue => matchesIssueTab(issue, tab)).sort((a, b) =>
    sortBy === 'upvotes' ? b.upvotes - a.upvotes : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-[#2D2D2D]">My Issues</h1>
        <select aria-label="Sort my reports" value={sortBy} onChange={event => setSortBy(event.target.value as 'newest' | 'upvotes')} className="min-h-11 px-3 bg-white border border-[#C2A68C] rounded-lg text-sm text-[#2D2D2D]">
          <option value="newest">Newest</option>
          <option value="upvotes">Most upvoted</option>
        </select>
      </div>

      <div role="group" aria-label="Filter my reports" className="flex flex-wrap gap-2">
        {tabs.map(({ value, label, description }) => (
          <button key={value} type="button" title={description} aria-label={description} aria-pressed={tab === value} onClick={() => setTab(value)} className={`min-h-11 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${tab === value ? 'bg-[#5D866C] text-white border-[#5D866C]' : 'bg-white text-[#2D2D2D] border-[#C2A68C] hover:bg-[#F5F5F0]'}`}>
            {label}{!isLoading && !error && <span className="ml-2 tabular-nums">{myIssues.filter(issue => matchesIssueTab(issue, value)).length}</span>}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div role="status" className="flex justify-center py-12"><Loader2 aria-hidden="true" className="w-6 h-6 text-[#5D866C] animate-spin" /><span className="sr-only">Loading reports</span></div>
      ) : error ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-white p-5 text-sm text-red-700">Couldn’t load reports. <button type="button" onClick={() => setRetry(value => value + 1)} className="min-h-11 px-2 underline">Retry</button></div>
      ) : myIssues.length === 0 ? (
        <div className="py-12 space-y-4 text-center">
          <p className="text-sm text-[#6B6B65]">No reports yet.</p>
          <Link to="/dashboard?action=report" className="inline-flex min-h-11 items-center px-4 rounded-lg bg-[#5D866C] text-white text-sm font-medium hover:bg-[#4E725B]">Report an issue</Link>
        </div>
      ) : sortedIssues.length === 0 ? (
        <p role="status" className="py-8 text-sm text-[#6B6B65]">No {tab === 'open' ? 'open' : 'completed'} reports.</p>
      ) : (
        <ul className="rounded-xl border border-[#E6D8C3] bg-white divide-y divide-[#E6D8C3] overflow-hidden">
          {sortedIssues.map(issue => (
            <li key={issue._id}>
              <Link to={`/issue/${encodeURIComponent(issue._id)}`} className="flex items-start gap-3 sm:gap-4 p-4 sm:p-5 hover:bg-[#F5F5F0] transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#5D866C]">
                {issue.photoUrl && <img src={resolveImageUrl(issue.photoUrl)} alt="" loading="lazy" className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-lg object-cover" />}
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="min-w-0 flex-1 text-sm sm:text-base font-semibold text-[#2D2D2D] line-clamp-2">{issue.description}</h2>
                    <StatusBadge status={issue.status} />
                  </div>
                  <p className="text-sm text-[#6B6B65] truncate">{issue.location.locality || issue.location.city}</p>
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B6B65]">
                    <time dateTime={issue.createdAt}>{new Date(issue.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</time>
                    <span>{issue.upvotes} {issue.upvotes === 1 ? 'upvote' : 'upvotes'}</span>
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
