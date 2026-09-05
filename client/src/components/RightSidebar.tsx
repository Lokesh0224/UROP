import React from 'react';
import { User as UserIcon, Award, ThumbsUp, FileText, Calendar, Info, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const RightSidebar: React.FC = () => {
  const { user } = useAuth();

  if (!user) return null;

  const currentYear = new Date().getFullYear();
  const postsLeft = Math.max(0, 10 - (user.postsCountYear || 0));
  const upvotesLeft = Math.max(0, 10 - (user.upvotesCountYear || 0));

  const postPercentage = ((user.postsCountYear || 0) / 10) * 100;
  const upvotePercentage = ((user.upvotesCountYear || 0) / 10) * 100;

  return (
    <aside className="w-full lg:w-80 space-y-6">
      {/* 1. User Profile Snippet */}
      <div className="bg-[#E6D8C3] p-5 rounded-2xl border border-[#C2A68C] shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-24 h-24 bg-[#5D866C]/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="flex items-center space-x-3.5 pb-4 border-b border-[#C2A68C]">
          {user.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              className="w-12 h-12 rounded-full object-cover border-2 border-[#5D866C] shadow-sm"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-[#5D866C] text-white flex items-center justify-center font-bold text-lg border-2 border-[#5D866C]">
              {user.name.charAt(0)}
            </div>
          )}

          <div className="overflow-hidden">
            <h3 className="font-bold text-[#2B2B28] text-base truncate">{user.name}</h3>
            <p className="text-xs text-[#6B6B65] truncate">{user.email}</p>
            <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-semibold text-[#5D866C] bg-[#F5F5F0] px-2 py-0.5 rounded-full border border-[#C2A68C]">
              <ShieldCheck className="w-3 h-3" /> Active Citizen
            </span>
          </div>
        </div>

        {/* Annual Quota Tracking Section */}
        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#2B2B28] uppercase tracking-wider">
              {currentYear} Quotas
            </span>
            <span className="text-[11px] font-medium text-[#6B6B65] flex items-center gap-1">
              <Calendar className="w-3 h-3 text-[#5D866C]" /> Resets Jan 1
            </span>
          </div>

          {/* Posts Counter */}
          <div className="bg-[#F5F5F0] p-3.5 rounded-xl border border-[#C2A68C] space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-[#2B2B28]">
                <FileText className="w-4 h-4 text-[#5D866C]" />
                Posts Left
              </span>
              <span className="font-bold text-[#5D866C] text-sm">
                {postsLeft} <span className="text-xs text-[#6B6B65] font-normal">/ 10</span>
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2 bg-[#E6D8C3] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  postsLeft === 0 ? 'bg-red-500' : postsLeft <= 2 ? 'bg-amber-500' : 'bg-[#5D866C]'
                }`}
                style={{ width: `${Math.min(100, postPercentage)}%` }}
              ></div>
            </div>
            <p className="text-[11px] text-[#6B6B65]">
              {postsLeft === 0
                ? 'Annual post limit reached'
                : `${user.postsCountYear || 0} used of 10 posts`}
            </p>
          </div>

          {/* Upvotes Counter */}
          <div className="bg-[#F5F5F0] p-3.5 rounded-xl border border-[#C2A68C] space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-[#2B2B28]">
                <ThumbsUp className="w-4 h-4 text-[#5D866C]" />
                Upvotes Left
              </span>
              <span className="font-bold text-[#5D866C] text-sm">
                {upvotesLeft} <span className="text-xs text-[#6B6B65] font-normal">/ 10</span>
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-2 bg-[#E6D8C3] rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  upvotesLeft === 0 ? 'bg-red-500' : upvotesLeft <= 2 ? 'bg-amber-500' : 'bg-[#5D866C]'
                }`}
                style={{ width: `${Math.min(100, upvotePercentage)}%` }}
              ></div>
            </div>
            <p className="text-[11px] text-[#6B6B65]">
              {upvotesLeft === 0
                ? 'Annual upvote limit reached'
                : `${user.upvotesCountYear || 0} used of 10 upvotes`}
            </p>
          </div>
        </div>
      </div>

      {/* Info Card */}
      <div className="bg-[#5D866C]/10 p-4 rounded-2xl border border-[#5D866C]/30 text-xs text-[#2B2B28] space-y-2">
        <div className="flex items-center space-x-1.5 font-bold text-[#5D866C]">
          <Info className="w-4 h-4" />
          <span>Why Quotas Matter</span>
        </div>
        <p className="text-[#6B6B65] leading-relaxed">
          Quotas encourage thoughtful civic contributions, preventing spam while ensuring high-quality issue reporting and honest upvotes across your community.
        </p>
      </div>
    </aside>
  );
};
