import React from 'react';
import { Bell, Search, Menu } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface TopNavbarProps {
  onMenuClick: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({ onMenuClick }) => {
  const { user } = useAuth();

  return (
    <div className="h-14 bg-white border-b border-[#E6D8C3] flex items-center px-4 fixed top-0 left-0 right-0 z-50">
      {/* Mobile Menu Button */}
      <button
        onClick={onMenuClick}
        className="lg:hidden mr-3 p-2 hover:bg-[#F5F5F0] rounded-lg transition-colors"
        aria-label="Toggle menu"
      >
        <Menu className="w-5 h-5 text-[#6B6B65]" />
      </button>

      {/* Logo */}
      <div className="flex items-center space-x-2">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#5D866C] to-[#7A9D84] flex items-center justify-center shadow-sm">
          <span className="text-white text-sm font-bold">CS</span>
        </div>
        <span className="hidden sm:block text-base font-bold text-[#2D2D2D]">Civic Sense</span>
      </div>

      {/* Search Bar (Desktop) */}
      <div className="hidden md:flex flex-1 max-w-md mx-6">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9B9B95]" />
          <input
            type="text"
            placeholder="Search issues..."
            className="w-full h-9 pl-10 pr-4 bg-[#F5F5F0] border border-transparent rounded-lg text-sm text-[#2D2D2D] placeholder-[#9B9B95] focus:outline-none focus:border-[#5D866C] focus:bg-white transition-colors"
          />
        </div>
      </div>

      {/* Right Section */}
      <div className="ml-auto flex items-center space-x-2">
        {/* Notifications */}
        <Link to="/updates" aria-label="Updates and service availability" className="p-2 hover:bg-[#F5F5F0] rounded-lg transition-colors relative">
          <Bell className="w-5 h-5 text-[#6B6B65]" />
        </Link>

        {/* User Avatar */}
        <div className="flex items-center space-x-2 ml-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#C2A68C] to-[#A88968] flex items-center justify-center text-white text-xs font-semibold shadow-sm">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <span className="hidden sm:block text-sm font-medium text-[#2D2D2D] max-w-[120px] truncate">
            {user?.name || 'User'}
          </span>
        </div>
      </div>
    </div>
  );
};
