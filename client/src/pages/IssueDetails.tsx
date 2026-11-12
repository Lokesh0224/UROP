import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  TrendingUp,
  Clock,
  Building,
  User,
  AlertTriangle,
  Loader2,
  Share2,
} from 'lucide-react';
import { Issue } from '../types';
import { issueAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getResponsibleAuthority } from '../utils/authority';
import { CivicMap } from '../components/map/CivicMap';
import { resolveImageUrl } from '../utils/image';

export const IssueDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const supportRef = useRef<HTMLButtonElement>(null);
  const { user, updateUserQuota } = useAuth();

  const [issue, setIssue] = useState<Issue | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpvoting, setIsUpvoting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchIssue = async () => {
      if (!id) return;
      try {
        setIsLoading(true);
        const data = await issueAPI.getIssueById(id);
        setIssue(data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to load issue details');
      } finally {
        setIsLoading(false);
      }
    };

    fetchIssue();
  }, [id]);

  useEffect(() => {
    if (issue && params.get('action') === 'support') supportRef.current?.focus();
  }, [issue, params]);

  const handleUpvote = async () => {
    if (!issue || issue.isSample || isUpvoting) return;

    if (user && user.upvotesCountYear >= 10) {
      alert('Quota Exceeded: You have reached your maximum limit of 10 upvotes for this year.');
      return;
    }

    try {
      setIsUpvoting(true);
      const res = await issueAPI.upvoteIssue(issue._id);
      setIssue(res.issue);
      if (res.userQuota) {
        updateUserQuota(res.userQuota);
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to upvote');
    } finally {
      setIsUpvoting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-[#5D866C] animate-spin" />
      </div>
    );
  }

  if (error || !issue) {
    return (
      <div className="max-w-3xl mx-auto p-6 text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-xl font-bold text-[#2D2D2D]">Issue Not Found</h2>
        <p className="text-sm text-[#6B6B65]">{error || 'This issue may have been removed or does not exist.'}</p>
        <button
          onClick={() => navigate('/dashboard')}
          className="px-4 py-2 bg-[#5D866C] text-white rounded-lg text-sm font-semibold hover:bg-[#4E725B]"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  const authority = getResponsibleAuthority(issue.description, issue.location);
  const isUpvotedByMe = user && issue.upvotedBy.some((id) => id === user._id || id === user.id);

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Back Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center space-x-2 text-[#6B6B65] hover:text-[#2D2D2D] font-medium text-sm transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <button
          onClick={() => {
            navigator.clipboard.writeText(window.location.href);
            alert('Issue link copied to clipboard!');
          }}
          className="p-2 hover:bg-white rounded-lg border border-[#E6D8C3] text-[#6B6B65] transition-colors"
          title="Share Issue"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-[#E6D8C3] overflow-hidden shadow-sm">
        {issue.isSample && <p className="p-4 bg-amber-50 text-amber-900 font-semibold">Sample report · Not a resident complaint. Counts are illustrative.</p>}
        {/* Photo header if available */}
        {issue.photoUrl && (
          <div className="w-full h-72 sm:h-96 bg-black relative">
            <img
              src={resolveImageUrl(issue.photoUrl)}
              alt="Issue evidence"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="p-6 sm:p-8 space-y-6">
          {/* Badges & Meta */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E6D8C3]">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold text-white ${
                  issue.severity === 'Critical'
                    ? 'bg-red-500'
                    : issue.severity === 'High'
                    ? 'bg-orange-500'
                    : issue.severity === 'Medium'
                    ? 'bg-yellow-500'
                    : 'bg-blue-500'
                }`}
              >
                {issue.severity} Priority
              </span>

              {issue.category && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#F5F5F0] text-[#6B6B65] border border-[#E6D8C3]">
                  {issue.category}
                </span>
              )}

              {issue.label && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#5D866C]/10 text-[#5D866C] border border-[#5D866C]/20">
                  {issue.label}
                </span>
              )}
            </div>

            <div className="flex items-center space-x-4 text-xs text-[#6B6B65]">
              <div className="flex items-center space-x-1">
                <Clock className="w-4 h-4" />
                <span>
                  {new Date(issue.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>

              <div className="flex items-center space-x-1">
                <User className="w-4 h-4" />
                <span>{issue.userId?.name || 'Citizen'}</span>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[#6B6B65] uppercase tracking-wider">
              Issue Report
            </h3>
            <p className="text-base sm:text-lg text-[#2D2D2D] leading-relaxed">
              {issue.description}
            </p>
          </div>

          {/* Upvote Call-to-action */}
          <div className="flex items-center justify-between p-4 bg-[#F5F5F0] rounded-xl border border-[#E6D8C3]">
            <div>
              <p className="text-sm font-bold text-[#2D2D2D]">Support this report</p>
              <p className="text-xs text-[#6B6B65]">
                Your support records that this problem also matters to you. It does not guarantee a response.
              </p>
            </div>

            <button
              ref={supportRef}
              onClick={handleUpvote}
              disabled={issue.isSample || isUpvoting || !!isUpvotedByMe}
              className={`px-5 py-2.5 rounded-xl font-bold text-sm flex items-center space-x-2 transition-all ${
                isUpvotedByMe
                  ? 'bg-[#5D866C]/20 text-[#5D866C] border border-[#5D866C]/40 cursor-default'
                  : 'bg-[#5D866C] text-white hover:bg-[#4E725B] shadow-sm'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>{issue.isSample ? 'Sample · read only' : isUpvotedByMe ? 'Upvoted' : 'Upvote'}</span>
              <span className="bg-white/20 px-1.5 py-0.5 rounded text-xs">
                {issue.upvotes}
              </span>
            </button>
          </div>

          {/* Location & Authority Breakdown Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {/* Responsible Authority */}
            <div className="p-4 bg-white rounded-xl border border-[#E6D8C3] space-y-2">
              <div className="flex items-center space-x-2 text-[#5D866C]">
                <Building className="w-5 h-5" />
                <h4 className="text-sm font-bold">Suggested department</h4>
              </div>
              <p className="text-sm font-semibold text-[#2D2D2D]">{authority.organization}</p>
              <p className="text-xs text-[#6B6B65]">{authority.department}</p>
              <div className="pt-2 border-t border-[#F5F5F0] flex justify-between text-xs">
                <span className="text-[#6B6B65]">Guidance only; no dispatch or response time is confirmed.</span>
              </div>
            </div>

            {/* Location Details */}
            <div className="p-4 bg-white rounded-xl border border-[#E6D8C3] space-y-2">
              <div className="flex items-center space-x-2 text-[#5D866C]">
                <MapPin className="w-5 h-5" />
                <h4 className="text-sm font-bold">Location Hierarchy</h4>
              </div>
              <p className="text-xs text-[#2D2D2D] font-medium">
                {[
                  issue.location.locality,
                  issue.location.city,
                  issue.location.district,
                  issue.location.state,
                ]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              <p className="text-[11px] text-[#9B9B95]">
                Coordinates: {issue.location.latitude.toFixed(6)},{' '}
                {issue.location.longitude.toFixed(6)}
              </p>
            </div>
          </div>

          {/* Interactive Map */}
          {issue.location?.latitude && issue.location?.longitude && (
            <div className="space-y-2 pt-2">
              <h4 className="text-sm font-bold text-[#6B6B65] uppercase tracking-wider">
                Map Location
              </h4>
              <CivicMap
                issues={[issue]}
                center={[issue.location.latitude, issue.location.longitude]}
                zoom={15}
                height="320px"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
