import React, { useState } from 'react';
import { ThumbsUp, MapPin, AlertTriangle, Clock, User, CheckCircle2, Navigation } from 'lucide-react';
import { Issue, SeverityType } from '../types';
import { useAuth } from '../context/AuthContext';

interface IssueCardProps {
  issue: Issue;
  onUpvote: (issueId: string) => Promise<void>;
}

export const IssueCard: React.FC<IssueCardProps> = ({ issue, onUpvote }) => {
  const { user } = useAuth();
  const [isUpvoting, setIsUpvoting] = useState(false);

  const hasUpvoted = user ? issue.upvotedBy.includes(user.id) : false;
  const isQuotaExhausted = user ? user.upvotesLeft <= 0 : false;

  const handleUpvote = async () => {
    if (hasUpvoted || isQuotaExhausted || isUpvoting || !user) return;
    try {
      setIsUpvoting(true);
      await onUpvote(issue._id);
    } finally {
      setIsUpvoting(false);
    }
  };

  const getSeverityBadgeClass = (severity: SeverityType) => {
    switch (severity) {
      case 'High':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'Medium':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'Low':
      default:
        return 'bg-[#5D866C]/15 text-[#5D866C] border-[#5D866C]/40';
    }
  };

  const formattedDate = new Date(issue.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const { country, state, district, city, locality, latitude, longitude } = issue.location;
  const locationBreadcrumb = [country, state, district, city, locality]
    .filter(Boolean)
    .join('  ›  ');

  return (
    <article className="bg-[#E6D8C3] rounded-2xl border border-[#C2A68C] overflow-hidden shadow-card hover:shadow-xl transition-all duration-300 flex flex-col">
      {/* Geotagged Photo Container or Header Bar */}
      {issue.photoUrl ? (
        <div className="relative h-64 sm:h-72 w-full overflow-hidden bg-black/5 group">
          <img
            src={issue.photoUrl}
            alt={issue.description}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />

          {/* Severity Badge */}
          <div className="absolute top-3 left-3 z-10">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border shadow-md ${getSeverityBadgeClass(
                issue.severity
              )}`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {issue.severity} Severity
            </span>
          </div>

          {/* Geotag Coordinates Badge Overlay */}
          <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between">
            <div className="bg-[#2B2B28]/80 backdrop-blur-md text-white px-3 py-1.5 rounded-lg text-xs font-mono flex items-center space-x-1.5 shadow-md border border-white/20 max-w-full truncate">
              <Navigation className="w-3.5 h-3.5 text-[#5D866C] shrink-0" />
              <span className="truncate">
                GPS: {latitude.toFixed(4)}°, {longitude.toFixed(4)}° ({locality}, {city})
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-[#D8C7B0] p-4 border-b border-[#C2A68C] flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border shadow-sm ${getSeverityBadgeClass(
              issue.severity
            )}`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            {issue.severity} Severity
          </span>

          <div className="bg-[#2B2B28] text-white px-3 py-1 rounded-lg text-xs font-mono flex items-center space-x-1.5 shadow-sm max-w-full truncate">
            <Navigation className="w-3.5 h-3.5 text-[#5D866C] shrink-0" />
            <span className="truncate">
              GPS: {latitude.toFixed(4)}°, {longitude.toFixed(4)}° ({locality})
            </span>
          </div>
        </div>
      )}

      {/* Card Content Body */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-3">
          {/* Location Breadcrumbs */}
          <div className="flex items-start gap-1.5 text-xs text-[#5D866C] font-semibold">
            <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-tight">{locationBreadcrumb}</span>
          </div>

          {/* Description */}
          <p className="text-[#2B2B28] text-base leading-relaxed font-normal">
            {issue.description}
          </p>
        </div>

        {/* Card Footer: Metadata & Upvote Action */}
        <div className="pt-4 border-t border-[#C2A68C] flex items-center justify-between gap-4 text-xs text-[#6B6B65]">
          {/* User & Timestamp */}
          <div className="flex items-center space-x-2">
            {issue.userId?.avatar ? (
              <img
                src={issue.userId.avatar}
                alt={issue.userId.name || 'Reporter'}
                className="w-6 h-6 rounded-full object-cover border border-[#5D866C]"
              />
            ) : (
              <div className="w-6 h-6 rounded-full bg-[#5D866C] text-white flex items-center justify-center font-bold text-[10px]">
                {(issue.userId?.name || 'C').charAt(0)}
              </div>
            )}
            <div className="flex flex-col">
              <span className="font-semibold text-[#2B2B28]">{issue.userId?.name || 'Anonymous Citizen'}</span>
              <span className="flex items-center gap-1 text-[11px]">
                <Clock className="w-3 h-3 text-[#6B6B65]" />
                {formattedDate}
              </span>
            </div>
          </div>

          {/* Upvote Button */}
          <button
            onClick={handleUpvote}
            disabled={hasUpvoted || isQuotaExhausted || isUpvoting}
            title={
              hasUpvoted
                ? 'You have already upvoted this issue'
                : isQuotaExhausted
                ? 'Upvote quota limit reached for this year (10/10)'
                : 'Click to upvote'
            }
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 border ${
              hasUpvoted
                ? 'bg-[#5D866C]/20 text-[#5D866C] border-[#5D866C]/40 cursor-default'
                : isQuotaExhausted
                ? 'bg-gray-200 text-gray-400 border-gray-300 cursor-not-allowed'
                : 'bg-[#5D866C] hover:bg-[#4A6E57] text-white border-[#4A6E57] shadow-sm hover:shadow-md active:scale-95'
            }`}
          >
            {hasUpvoted ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#5D866C]" />
                <span>Upvoted</span>
              </>
            ) : (
              <>
                <ThumbsUp className={`w-4 h-4 ${isUpvoting ? 'animate-bounce' : ''}`} />
                <span>Upvote</span>
              </>
            )}
            <span
              className={`px-1.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                hasUpvoted
                  ? 'bg-[#5D866C] text-white'
                  : 'bg-white/20 text-white'
              }`}
            >
              {issue.upvotes}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
};
