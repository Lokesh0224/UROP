import React, { useState } from 'react';
import { ThumbsUp, MapPin, AlertTriangle, Clock, User, CheckCircle2, Navigation, Building, ExternalLink } from 'lucide-react';
import { Issue, SeverityType } from '../types';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { getResponsibleAuthority } from '../utils/authority';
import { resolveImageUrl } from '../utils/image';

interface IssueCardProps {
  issue: Issue;
  onUpvote: (issueId: string) => Promise<void>;
}

export const IssueCard: React.FC<IssueCardProps> = ({ issue, onUpvote }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isUpvoting, setIsUpvoting] = useState(false);

  const hasUpvoted = user ? issue.upvotedBy.some((id) => (typeof id === 'string' ? id === user.id || id === (user as any)._id : (id as any)._id === user.id || (id as any)._id === (user as any)._id)) : false;
  const isQuotaExhausted = user ? user.upvotesLeft <= 0 : false;

  const handleUpvote = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (issue.isSample || hasUpvoted || isQuotaExhausted || isUpvoting || !user) return;
    try {
      setIsUpvoting(true);
      await onUpvote(issue._id);
    } finally {
      setIsUpvoting(false);
    }
  };

  const getSeverityBadgeClass = (severity: SeverityType) => {
    switch (severity) {
      case 'Critical':
        return 'bg-red-500 text-white border-red-600';
      case 'High':
        return 'bg-orange-500 text-white border-orange-600';
      case 'Medium':
        return 'bg-yellow-500 text-white border-yellow-600';
      case 'Low':
      default:
        return 'bg-[#5D866C] text-white border-[#4E725B]';
    }
  };

  const formattedDate = new Date(issue.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const { country, state, district, city, locality, latitude, longitude } = issue.location;
  const locationBreadcrumb = [locality, city, district, state]
    .filter(Boolean)
    .join(', ');

  const authority = getResponsibleAuthority(issue.description, issue.location);

  return (
    <article
      onClick={() => navigate(`/issue/${issue._id}`)}
      className="bg-white rounded-2xl border border-[#E6D8C3] overflow-hidden shadow-sm hover:shadow-md hover:border-[#C2A68C] transition-all duration-300 flex flex-col cursor-pointer group"
    >
      {issue.isSample && <p className="px-5 py-3 bg-amber-50 text-amber-900 text-sm font-semibold">Sample report · Not a resident complaint. Counts are illustrative.</p>}
      {/* Geotagged Photo Container or Header Bar */}
      {issue.photoUrl ? (
        <div className="relative h-56 sm:h-64 w-full overflow-hidden bg-black/5">
          <img
            src={resolveImageUrl(issue.photoUrl)}
            alt={issue.description}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />

          {/* Severity & Category Badges */}
          <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border shadow-md ${getSeverityBadgeClass(
                issue.severity
              )}`}
            >
              <AlertTriangle className="w-3 h-3" />
              {issue.severity}
            </span>

            {issue.category && (
              <span className="bg-white/90 backdrop-blur-md text-[#2D2D2D] px-2.5 py-1 rounded-full text-xs font-semibold shadow-md border border-white/40 max-w-[160px] truncate">
                {issue.category}
              </span>
            )}

            {issue.label && (
              <span className="bg-[#5D866C]/80 backdrop-blur-md text-white px-2.5 py-1 rounded-full text-xs font-medium shadow-md border border-white/20 max-w-[180px] truncate">
                {issue.label}
              </span>
            )}
          </div>

          {/* Coordinates Bar */}
          <div className="absolute bottom-3 left-3 right-3 z-10">
            <div className="bg-[#2D2D2D]/80 backdrop-blur-md text-white px-3 py-1.5 rounded-lg text-xs font-mono flex items-center space-x-1.5 shadow-md border border-white/20 max-w-full truncate">
              <Navigation className="w-3.5 h-3.5 text-[#5D866C] shrink-0" />
              <span className="truncate">
                {latitude.toFixed(4)}°, {longitude.toFixed(4)}° • {locality || city}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-[#F5F5F0] p-4 border-b border-[#E6D8C3] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border shadow-sm ${getSeverityBadgeClass(
                issue.severity
              )}`}
            >
              <AlertTriangle className="w-3 h-3" />
              {issue.severity}
            </span>

            {issue.category && (
              <span className="text-xs font-semibold px-2 py-0.5 bg-white rounded-md border border-[#E6D8C3] text-[#6B6B65] max-w-[140px] truncate">
                {issue.category}
              </span>
            )}

            {issue.label && (
              <span className="text-xs font-semibold px-2 py-0.5 bg-[#5D866C]/10 rounded-md border border-[#5D866C]/20 text-[#5D866C] max-w-[160px] truncate">
                {issue.label}
              </span>
            )}
          </div>

          <div className="text-xs font-mono text-[#6B6B65] flex items-center space-x-1">
            <Navigation className="w-3 h-3 text-[#5D866C]" />
            <span>{latitude.toFixed(4)}°, {longitude.toFixed(4)}°</span>
          </div>
        </div>
      )}

      {/* Card Content Body */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2.5">
          {/* Location Breadcrumbs */}
          <div className="flex items-start gap-1.5 text-xs text-[#5D866C] font-semibold">
            <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span className="line-clamp-1">{locationBreadcrumb}</span>
          </div>

          {/* Description */}
          <h3 className="text-[#2D2D2D] text-sm sm:text-base leading-relaxed line-clamp-3">
            <Link to={`/issue/${issue._id}`} onClick={(event) => event.stopPropagation()} className="hover:underline">{issue.description}</Link>
          </h3>

          {/* Assigned Municipal Authority Snippet */}
          <div className="flex items-center space-x-1.5 text-xs text-[#6B6B65] bg-[#F5F5F0] px-2.5 py-1.5 rounded-lg border border-[#E6D8C3]/50">
            <Building className="w-3.5 h-3.5 text-[#5D866C] shrink-0" />
            <span className="font-medium truncate">Suggested: {authority.organization} (not assigned)</span>
          </div>
        </div>

        {/* Card Footer: Metadata & Upvote Action */}
        <div className="pt-3 border-t border-[#E6D8C3] flex items-center justify-between gap-3 text-xs text-[#6B6B65]">
          {/* User & Timestamp */}
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#5D866C] to-[#7A9D84] text-white flex items-center justify-center font-bold text-[10px]">
              {(issue.userId?.name || 'C').charAt(0).toUpperCase()}
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-[#2D2D2D] max-w-[110px] sm:max-w-[150px] truncate">
                {issue.userId?.name || 'Citizen'}
              </span>
              <span className="text-[10px] text-[#9B9B95]">{formattedDate}</span>
            </div>
          </div>

          {/* Action button */}
          <div className="flex items-center space-x-2">
            <button
              onClick={handleUpvote}
              disabled={issue.isSample || hasUpvoted || isQuotaExhausted || isUpvoting}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 border ${
                hasUpvoted
                  ? 'bg-[#5D866C]/15 text-[#5D866C] border-[#5D866C]/30 cursor-default'
                  : isQuotaExhausted
                  ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                  : 'bg-[#5D866C] hover:bg-[#4E725B] text-white border-[#4E725B] shadow-sm active:scale-95'
              }`}
            >
              {issue.isSample ? <span>Sample · read only</span> : hasUpvoted ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#5D866C]" />
                  <span>Upvoted</span>
                </>
              ) : (
                <>
                  <ThumbsUp className={`w-3.5 h-3.5 ${isUpvoting ? 'animate-spin' : ''}`} />
                  <span>Upvote</span>
                </>
              )}
              <span
                className={`px-1.5 py-0.2 rounded-md text-[10px] font-extrabold ${
                  hasUpvoted ? 'bg-[#5D866C] text-white' : 'bg-white/25 text-white'
                }`}
              >
                {issue.upvotes}
              </span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
