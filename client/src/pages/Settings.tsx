import React from 'react';
import { Settings as SettingsIcon, Bell, Lock, Palette, Globe, LogOut } from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export const Settings: React.FC = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };
  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#2D2D2D] flex items-center space-x-2">
          <SettingsIcon className="w-6 h-6 text-[#5D866C]" />
          <span>Settings</span>
        </h1>
        <p className="text-sm text-[#6B6B65] mt-1">
          Manage your account preferences and notification settings
        </p>
      </div>

      {/* Notifications */}
      <div className="bg-white rounded-xl border border-[#E6D8C3] p-6 space-y-4">
        <div className="flex items-center space-x-3">
          <Bell className="w-5 h-5 text-[#5D866C]" />
          <h3 className="text-base font-bold text-[#2D2D2D]">Notifications</h3>
        </div>

        <div className="space-y-3">
          <label className="flex items-center justify-between p-3 bg-[#F5F5F0] rounded-lg cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-[#2D2D2D]">Issue Updates</p>
              <p className="text-xs text-[#6B6B65]">
                Get notified when your reported issues receive updates
              </p>
            </div>
            <input type="checkbox" defaultChecked className="w-5 h-5 text-[#5D866C]" />
          </label>

          <label className="flex items-center justify-between p-3 bg-[#F5F5F0] rounded-lg cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-[#2D2D2D]">Upvote Alerts</p>
              <p className="text-xs text-[#6B6B65]">
                Notify when your issues get upvoted by the community
              </p>
            </div>
            <input type="checkbox" defaultChecked className="w-5 h-5 text-[#5D866C]" />
          </label>

          <label className="flex items-center justify-between p-3 bg-[#F5F5F0] rounded-lg cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-[#2D2D2D]">Nearby Issues</p>
              <p className="text-xs text-[#6B6B65]">
                Get alerts for new issues reported in your area
              </p>
            </div>
            <input type="checkbox" className="w-5 h-5 text-[#5D866C]" />
          </label>
        </div>
      </div>

      {/* Privacy & Security */}
      <div className="bg-white rounded-xl border border-[#E6D8C3] p-6 space-y-4">
        <div className="flex items-center space-x-3">
          <Lock className="w-5 h-5 text-[#5D866C]" />
          <h3 className="text-base font-bold text-[#2D2D2D]">Privacy & Security</h3>
        </div>

        <div className="space-y-3">
          <label className="flex items-center justify-between p-3 bg-[#F5F5F0] rounded-lg cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-[#2D2D2D]">Profile Visibility</p>
              <p className="text-xs text-[#6B6B65]">
                Allow others to view your profile and reported issues
              </p>
            </div>
            <input type="checkbox" defaultChecked className="w-5 h-5 text-[#5D866C]" />
          </label>

          <button className="w-full p-3 bg-[#F5F5F0] rounded-lg text-left hover:bg-[#E6D8C3] transition-colors">
            <p className="text-sm font-semibold text-[#2D2D2D]">Change Password</p>
            <p className="text-xs text-[#6B6B65]">Update your account password</p>
          </button>
        </div>
      </div>

      {/* Appearance */}
      <div className="bg-white rounded-xl border border-[#E6D8C3] p-6 space-y-4">
        <div className="flex items-center space-x-3">
          <Palette className="w-5 h-5 text-[#5D866C]" />
          <h3 className="text-base font-bold text-[#2D2D2D]">Appearance</h3>
        </div>

        <div className="space-y-3">
          <div className="p-3 bg-[#F5F5F0] rounded-lg">
            <p className="text-sm font-semibold text-[#2D2D2D] mb-2">Theme</p>
            <div className="flex space-x-2">
              <button className="px-4 py-2 bg-[#5D866C] text-white rounded-lg text-xs font-semibold">
                Light
              </button>
              <button className="px-4 py-2 bg-white border border-[#E6D8C3] text-[#6B6B65] rounded-lg text-xs font-semibold hover:bg-[#F5F5F0]">
                Dark
              </button>
              <button className="px-4 py-2 bg-white border border-[#E6D8C3] text-[#6B6B65] rounded-lg text-xs font-semibold hover:bg-[#F5F5F0]">
                Auto
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Language & Region */}
      <div className="bg-white rounded-xl border border-[#E6D8C3] p-6 space-y-4">
        <div className="flex items-center space-x-3">
          <Globe className="w-5 h-5 text-[#5D866C]" />
          <h3 className="text-base font-bold text-[#2D2D2D]">Language & Region</h3>
        </div>

        <div className="space-y-3">
          <div className="p-3 bg-[#F5F5F0] rounded-lg">
            <p className="text-sm font-semibold text-[#2D2D2D] mb-2">Language</p>
            <select className="w-full h-10 px-3 bg-white border border-[#E6D8C3] rounded-lg text-sm font-medium text-[#2D2D2D] focus:outline-none focus:border-[#5D866C]">
              <option>English</option>
              <option>தமிழ் (Tamil)</option>
              <option>हिन्दी (Hindi)</option>
            </select>
          </div>

          <div className="p-3 bg-[#F5F5F0] rounded-lg">
            <p className="text-sm font-semibold text-[#2D2D2D] mb-2">Default Location</p>
            <select className="w-full h-10 px-3 bg-white border border-[#E6D8C3] rounded-lg text-sm font-medium text-[#2D2D2D] focus:outline-none focus:border-[#5D866C]">
              <option>Chennai, Tamil Nadu</option>
              <option>Mumbai, Maharashtra</option>
              <option>Delhi</option>
              <option>Bangalore, Karnataka</option>
            </select>
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-white rounded-xl border border-red-200 p-6 space-y-4">
        <h3 className="text-base font-bold text-red-600">Danger Zone</h3>

        <button type="button" onClick={handleLogout} className="w-full flex items-center gap-3 p-3 bg-[#F5F5F0] border border-[#E6D8C3] rounded-lg text-left hover:bg-[#E6D8C3] transition-colors">
          <LogOut className="w-5 h-5 text-[#6B6B65] shrink-0" />
          <span>
            <span className="block text-sm font-semibold text-[#2D2D2D]">Logout</span>
            <span className="block text-xs text-[#6B6B65]">Sign out of Civic Sense on this device</span>
          </span>
        </button>

        <button className="w-full p-3 bg-red-50 border border-red-200 rounded-lg text-left hover:bg-red-100 transition-colors">
          <p className="text-sm font-semibold text-red-600">Delete Account</p>
          <p className="text-xs text-red-500">
            Permanently delete your account and all associated data
          </p>
        </button>
      </div>
    </div>
  );
};
