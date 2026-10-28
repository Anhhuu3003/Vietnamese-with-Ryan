'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import Sidebar from '@/components/Sidebar';
import MobileTopBar from '@/components/MobileTopBar';
import BottomNav from '@/components/BottomNav';
import Footer from '@/components/Footer';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { authStatus } = useApp();
  const pathname = usePathname();

  const isStudent = authStatus.authenticated && authStatus.user?.role === 'student';
  const isPlacementTaker = pathname === '/placement-test';
  const isExtensionRoute =
    pathname.startsWith('/attendance') ||
    pathname.startsWith('/flashcards') ||
    pathname.startsWith('/quiz') ||
    isPlacementTaker;
  const hideLmsChrome = isStudent || isExtensionRoute;

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Desktop Left Sidebar (only visible for teachers in LMS routes) */}
      {!hideLmsChrome && <Sidebar />}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        {!hideLmsChrome && <MobileTopBar />}

        {/* Page Body */}
        <main
          className={`flex-1 flex flex-col ${
            authStatus.authenticated && !hideLmsChrome ? 'pb-24 md:pb-0' : ''
          }`}
        >
          {children}
        </main>

        {/* Footer (only visible when unauthenticated and not on extension/placement routes) */}
        {!authStatus.authenticated && !hideLmsChrome && <Footer />}
      </div>

      {/* Mobile Bottom Navigation Bar */}
      {!hideLmsChrome && <BottomNav />}
    </div>
  );
}
