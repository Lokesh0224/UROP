import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  User,
  Mail,
  MapPin,
  Calendar,
  Award,
  TrendingUp,
  FileText,
  Edit,
} from 'lucide-react';

export const Profile: React.FC = () => {
  const { user } = useAuth();

  const postsLeft = Math.max(0, 10 - (user?.postsCountYear || 0));
  const upvotesLeft = Math.max(0, 10 - (user?.upvotesCountYear || 0));

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#2D2D2D] flex items-center space-x-2">
          <User className="w-6 h-6 text-[#5D866C]" />
          <span>My Profile</span>
        </h1>
        <p className="text-sm text-[#6B6B65] mt-1">
          Your civic engagement profile and activity summary
        </p>
      </div>

      {/* Profile Card */}
      <div className="bg-white rounded-2xl border border-[#E6D8C3] overflow-hidden shadow-sm">
        <div className="h-24 bg-gradient-to-r from-[#5D866C] to-[#7A9D84]"></div>

        <div className="px-6 pb-6 -mt-12">
          <div className="flex flex-col sm:flex-row sm:items-end sm:space-x-4">
            {/* Avatar */}
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-[#C2A68C] to-[#A88968] border-4 border-white shadow-lg flex items-center justify-center text-white text-3xl font-bold">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>

            {/* User Info */}
            <div className="mt-4 sm:mt-0 sm:mb-2 flex-1">
              <h2 className="text-xl font-bold text-[#2D2D2D]">{user?.name || 'User'}</h2>
              <p className="text-sm text-[#6B6B65]">{user?.email || 'user@example.com'}</p>
            </div>

            <button className="mt-4 sm:mt-0 sm:mb-2 px-4 py-2 bg-[#F5F5F0] border border-[#E6D8C3] rounded-lg text-sm font-semibold text-[#2D2D2D] hover:bg-white transition-colors flex items-center space-x-2">
              <Edit className="w-4 h-4" />
              <span>Edit Profile</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[#E6D8C3] text-center">
          <FileText className="w-6 h-6 text-[#5D866C] mx-auto mb-2" />
          <p className="text-2xl font-bold text-[#2D2D2D]">{user?.postsCountYear || 0}</p>
          <p className="text-xs font-semibold text-[#6B6B65]">Issues Reported</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E6D8C3] text-center">
          <TrendingUp className="w-6 h-6 text-[#5D866C] mx-auto mb-2" />
          <p className="text-2xl font-bold text-[#2D2D2D]">{user?.upvotesCountYear || 0}</p>
          <p className="text-xs font-semibold text-[#6B6B65]">Upvotes Given</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E6D8C3] text-center">
          <Award className="w-6 h-6 text-orange-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-[#2D2D2D]">{postsLeft}</p>
          <p className="text-xs font-semibold text-[#6B6B65]">Posts Remaining</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E6D8C3] text-center">
          <Award className="w-6 h-6 text-blue-500 mx-auto mb-2" />
          <p className="text-2xl font-bold text-[#2D2D2D]">{upvotesLeft}</p>
          <p className="text-xs font-semibold text-[#6B6B65]">Upvotes Remaining</p>
        </div>
      </div>

      {/* Annual Quota Details */}
      <div className="bg-white rounded-xl border border-[#E6D8C3] p-6 space-y-4">
        <h3 className="text-base font-bold text-[#2D2D2D]">Annual Civic Quota</h3>
        <p className="text-sm text-[#6B6B65]">
          Your engagement limits reset every calendar year to ensure balanced participation.
        </p>

        <div className="space-y-3">
          {/* Posts Progress */}
          <div>
            <div className="flex justify-between text-sm mb-1.5">
              <span className="font-semibold text-[#2D2D2D]">Issue Posts</span>
              <span className="text-[#6B6B65]">
                {user?.postsCountYear || 0} / 10 used
              </span>
            </div>
            <div className="h-2 bg-[#F5F5F0] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#5D866C] rounded-full transition-all"
                style={{ width: `${((user?.postsCountYear || 0) / 10) * 100}%` }}
              ></div>
            </div>
          </div>

          {/* Upvotes Progress */}
          <div>
            <div className="flex justify-between text-sm mb-1.5">
              <span className="font-semibold text-[#2D2D2D]">Upvotes</span>
              <span className="text-[#6B6B65]">
                {user?.upvotesCountYear || 0} / 10 used
              </span>
            </div>
            <div className="h-2 bg-[#F5F5F0] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#5D866C] rounded-full transition-all"
                style={{ width: `${((user?.upvotesCountYear || 0) / 10) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[#F5F5F0] flex items-start space-x-2 text-xs text-[#9B9B95]">
          <Calendar className="w-4 h-4 text-[#6B6B65] flex-shrink-0 mt-0.5" />
          <p>
            Your quota will reset on <span className="font-semibold text-[#6B6B65]">January 1, 2027</span>. Use your remaining quota to amplify important civic issues.
          </p>
        </div>
      </div>

      {/* Account Details */}
      <div className="bg-white rounded-xl border border-[#E6D8C3] p-6 space-y-4">
        <h3 className="text-base font-bold text-[#2D2D2D]">Account Information</h3>

        <div className="space-y-3 text-sm">
          <div className="flex items-center space-x-3 text-[#6B6B65]">
            <Mail className="w-4 h-4 text-[#5D866C]" />
            <span className="font-medium">Email:</span>
            <span className="flex-1 text-[#2D2D2D]">{user?.email || 'Not provided'}</span>
          </div>

          <div className="flex items-center space-x-3 text-[#6B6B65]">
            <User className="w-4 h-4 text-[#5D866C]" />
            <span className="font-medium">Name:</span>
            <span className="flex-1 text-[#2D2D2D]">{user?.name || 'Not provided'}</span>
          </div>

          <div className="flex items-center space-x-3 text-[#6B6B65]">
            <Calendar className="w-4 h-4 text-[#5D866C]" />
            <span className="font-medium">Member Since:</span>
            <span className="flex-1 text-[#2D2D2D]">
              {user?.createdAt
                ? new Date(user.createdAt).toLocaleDateString('en-US', {
                    month: 'long',
                    year: 'numeric',
                  })
                : '2026'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
