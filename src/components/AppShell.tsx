'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import Sidebar from '@/components/Sidebar';
import MobileTopBar from '@/components/MobileTopBar';
import BottomNav from '@/components/BottomNav';
import Footer from '@/components/Footer';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { authStatus } = useApp();

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Desktop Left Sidebar (hidden on mobile, only visible when authenticated) */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Bar (only visible on mobile screens < md when authenticated) */}
        <MobileTopBar />

        {/* Page Body: pb-20 on mobile when authenticated to avoid BottomNav overlap */}
        <main className={`flex-1 flex flex-col ${authStatus.authenticated ? 'pb-20 md:pb-6' : ''}`}>
          {children}
        </main>

        {/* Footer (only visible when not authenticated) */}
        <Footer />
      </div>

      {/* Mobile Bottom Navigation Bar (only visible on mobile screens < md when authenticated) */}
      <BottomNav />
    </div>
  );
}
