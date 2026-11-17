import React, { useEffect, useRef, useState } from 'react';
import { Bell, Search, Menu, LogOut, User, Settings, ChevronDown } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

interface TopNavbarProps {
  onMenuClick: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => { setAccountOpen(false); }, [pathname]);
  useEffect(() => {
    if (!accountOpen) return;
    const outside = (event: PointerEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAccountOpen(false);
        accountButtonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [accountOpen]);

  const handleLogout = () => {
    setAccountOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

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
        <img src="/app-logo.png" alt="Civic Sense logo" width={32} height={32} className="w-8 h-8 shrink-0 object-contain" />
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

        {/* Account details appear on demand, on desktop and mobile. */}
        <div ref={accountRef} className="relative ml-2" onBlur={event => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) setAccountOpen(false);
        }}>
          <button
            ref={accountButtonRef}
            type="button"
            aria-label="Account options"
            aria-expanded={accountOpen}
            aria-controls="account-options"
            onClick={() => setAccountOpen(open => !open)}
            className="flex min-h-11 items-center gap-2 rounded-lg px-2 hover:bg-[#F5F5F0] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D866C]"
          >
            {user?.avatar ? (
              <img src={user.avatar} alt="" referrerPolicy="no-referrer" className="w-8 h-8 rounded-lg object-cover" />
            ) : (
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#C2A68C] to-[#A88968] flex items-center justify-center text-white text-xs font-semibold shadow-sm">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </span>
            )}
            <span className="hidden sm:block text-sm font-medium text-[#2D2D2D] max-w-[120px] truncate">{user?.name || 'User'}</span>
            <ChevronDown aria-hidden="true" className={`w-4 h-4 text-[#6B6B65] transition-transform ${accountOpen ? 'rotate-180' : ''}`} />
          </button>
          {accountOpen && (
            <div id="account-options" aria-label="Account options" className="absolute right-0 top-full mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-[#E6D8C3] bg-white p-2 shadow-lg">
              <div className="px-3 py-3 border-b border-[#E6D8C3] mb-1">
                <p className="text-xs text-[#6B6B65] mb-1">Signed in as</p>
                <p className="text-sm font-semibold text-[#2D2D2D] truncate">{user?.name}</p>
                <p className="text-xs text-[#6B6B65] break-all">{user?.email}</p>
              </div>
              <Link to="/profile" onClick={() => setAccountOpen(false)} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-[#2D2D2D] hover:bg-[#F5F5F0]"><User className="w-4 h-4" />Profile</Link>
              <Link to="/settings" onClick={() => setAccountOpen(false)} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-[#2D2D2D] hover:bg-[#F5F5F0]"><Settings className="w-4 h-4" />Settings</Link>
              <button type="button" onClick={handleLogout} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-red-600 hover:bg-red-50"><LogOut className="w-4 h-4" />Logout</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
