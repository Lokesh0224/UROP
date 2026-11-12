import React from 'react';
import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Updates: React.FC = () => (
  <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
    <h1 className="text-2xl font-bold text-[#2D2D2D] flex items-center gap-2"><Bell className="w-6 h-6 text-[#5D866C]" />Updates & Notifications</h1>
    <div className="p-6 rounded-xl border border-[#E6D8C3] bg-white space-y-3">
      <h2 className="text-lg font-semibold text-[#2D2D2D]">Notifications are not connected yet</h2>
      <p className="text-[#4B4B45]">This version does not receive municipal acknowledgements, repair updates or resolution notices. Your submitted reports remain available in My Issues.</p>
      <Link to="/my-issues" className="inline-flex items-center min-h-11 text-[#3F654C] font-semibold underline">View my reports</Link>
    </div>
  </div>
);
