import React, { useId, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const ActivitySummary: React.FC<{ label: string; used: number; remaining: number }> = ({ label, used, remaining }) => {
  const [showRemaining, setShowRemaining] = useState(false);
  const descriptionId = useId();

  return (
    <div className="relative" onMouseEnter={() => setShowRemaining(true)} onMouseLeave={() => setShowRemaining(false)}>
      <button
        type="button"
        aria-describedby={descriptionId}
        onFocus={() => setShowRemaining(true)}
        onBlur={() => setShowRemaining(false)}
        onClick={() => setShowRemaining(true)}
        onKeyDown={event => { if (event.key === 'Escape') setShowRemaining(false); }}
        className="w-full rounded-xl border border-[#E6D8C3] bg-white p-5 sm:p-6 text-left transition-colors hover:border-[#5D866C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D866C] focus-visible:ring-offset-2"
      >
        <span className="block text-sm font-medium text-[#6B6B65]">{label}</span>
        <span className="mt-3 block text-3xl font-semibold tracking-tight text-[#2D2D2D] tabular-nums">
          {used}<span className="text-xl font-normal text-[#6B6B65]"> / 10</span>
        </span>
        <span className="mt-1 block text-xs text-[#6B6B65]">this year</span>
      </button>
      <span
        id={descriptionId}
        role="tooltip"
        className={showRemaining
          ? 'absolute left-0 right-0 top-full z-10 mt-2 w-fit max-w-full rounded-lg bg-[#2D2D2D] px-3 py-2 text-xs text-white shadow-sm pointer-events-none'
          : 'sr-only'}
      >
        {remaining} remaining this year
      </span>
    </div>
  );
};

export const Profile: React.FC = () => {
  const { user } = useAuth();
  const [avatarFailed, setAvatarFailed] = useState(false);
  const postsUsed = user?.postsCountYear ?? 0;
  const upvotesUsed = user?.upvotesCountYear ?? 0;
  const joined = user?.createdAt ? new Date(user.createdAt) : null;
  const joinedLabel = joined && !Number.isNaN(joined.getTime())
    ? joined.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : null;
  const resetYear = new Date().getFullYear() + 1;

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-8">
      <h1 className="text-2xl font-bold text-[#2D2D2D]">Profile</h1>

      <section aria-label="Account" className="flex items-start gap-4 sm:gap-5">
        {user?.avatar && !avatarFailed ? (
          <img src={user.avatar} alt="" referrerPolicy="no-referrer" onError={() => setAvatarFailed(true)} className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-xl object-cover" />
        ) : (
          <div aria-hidden="true" className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-xl bg-[#E6D8C3] flex items-center justify-center text-2xl font-semibold text-[#3F654C]">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
        )}
        <div className="min-w-0 py-1">
          <h2 className="text-xl font-semibold text-[#2D2D2D] break-words">{user?.name || 'User'}</h2>
          {user?.email && <p className="mt-1 text-sm text-[#6B6B65] break-all">{user.email}</p>}
          {joinedLabel && <p className="mt-2 text-xs text-[#6B6B65]">Joined {joinedLabel}</p>}
        </div>
      </section>

      <section aria-label="Yearly activity" className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <ActivitySummary label="Issues reported" used={postsUsed} remaining={Math.max(0, user?.postsLeft ?? 10 - postsUsed)} />
          <ActivitySummary label="Upvotes given" used={upvotesUsed} remaining={Math.max(0, user?.upvotesLeft ?? 10 - upvotesUsed)} />
        </div>
        <p className="text-xs text-[#6B6B65]">Limits reset Jan 1, {resetYear}.</p>
      </section>
    </div>
  );
};
