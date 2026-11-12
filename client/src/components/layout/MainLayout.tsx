import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { TopNavbar } from './TopNavbar';
import { LeftSidebar } from './LeftSidebar';
import { MobileBottomNav } from './MobileBottomNav';

interface MainLayoutProps {
  children: React.ReactNode;
}

export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F5F5F0]">
      <TopNavbar onMenuClick={() => setSidebarOpen(true)} />
      <LeftSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="lg:ml-64 pt-14 pb-16 lg:pb-0">
        <div key={pathname} className="motion-route">{children}</div>
      </main>

      <MobileBottomNav />
    </div>
  );
};
