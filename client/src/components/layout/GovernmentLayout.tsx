import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const GovernmentLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth(); const navigate = useNavigate();
  return <div className="min-h-screen bg-[#F5F5F0] text-[#2D2D2D] selection:bg-[#D9E6DB] [&_button]:focus-visible:outline [&_button]:focus-visible:outline-2 [&_button]:focus-visible:outline-offset-2 [&_button]:focus-visible:outline-[#3F654C]">
    <a href="#government-main" className="sr-only focus:not-sr-only focus:block p-3 text-[#3F654C] underline">Skip to content</a>
    <header className="border-b border-[#E6D8C3] bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <Link to="/government/dashboard" className="flex items-center gap-3 text-[#3F654C] font-semibold text-lg"><img src="/government-logo.png" alt="Andhra Pradesh government emblem" width={44} height={50} className="h-12 w-11 shrink-0 object-contain" />AP-Needs <span className="font-normal text-[#6B6B65] text-sm border-l border-[#E6D8C3] pl-3">Government portal</span></Link>
        <div className="flex items-center gap-4 text-sm"><span className="max-w-52 truncate">{user?.name}</span><button onClick={() => { logout(); navigate('/government/login', { replace: true }); }} className="min-h-11 inline-flex items-center gap-2 px-3 rounded-lg border border-[#E6D8C3] hover:bg-[#F5F5F0]"><LogOut aria-hidden="true" className="w-4 h-4" />Log out</button></div>
      </div>
    </header>
    <main id="government-main" className="max-w-7xl mx-auto p-4 sm:p-6 lg:py-8">{children}</main>
  </div>;
};
