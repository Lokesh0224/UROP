import React from 'react';
import { ShieldAlert, LogOut, User as UserIcon, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, logout, isAuthenticated } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-[#E6D8C3] border-b border-[#C2A68C] shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo & Name */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-[#5D866C] flex items-center justify-center text-white shadow-md">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#2B2B28] tracking-tight flex items-center gap-2">
              Civic Sense
              <span className="text-xs px-2 py-0.5 rounded-full bg-[#5D866C]/15 text-[#5D866C] font-semibold border border-[#5D866C]/30">
                MVP
              </span>
            </h1>
            <p className="text-xs text-[#6B6B65]">Community-Driven Civic Action & Transparency</p>
          </div>
        </div>

        {/* User Info & Actions */}
        {isAuthenticated && user && (
          <div className="flex items-center space-x-4">
            <div className="hidden sm:flex items-center space-x-3 bg-[#F5F5F0] px-3 py-1.5 rounded-lg border border-[#C2A68C]">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-7 h-7 rounded-full object-cover border border-[#5D866C]"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-[#5D866C] text-white flex items-center justify-center text-xs font-bold">
                  {user.name.charAt(0)}
                </div>
              )}
              <span className="text-sm font-medium text-[#2B2B28]">{user.name}</span>
            </div>

            <button
              onClick={logout}
              className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg border border-red-200 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
