'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';

export default function BottomNav() {
  const pathname = usePathname();
  const { t, setSelectedCourse, authStatus, loadingAuth } = useApp();

  const isClassesActive = pathname === '/' || pathname.startsWith('/classes');
  const isTemplatesActive = pathname.startsWith('/template-classes');
  const isProfileActive = pathname.startsWith('/profile');

  // Do not render bottom nav when unauthenticated
  if (loadingAuth || !authStatus.authenticated) {
    return null;
  }

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[var(--app-card-bg)]/95 backdrop-blur-md border-t border-[var(--app-border)] shadow-lg transition-colors pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center justify-around h-16 px-2">
        {/* Classes Item */}
        <Link
          href="/classes"
          onClick={() => setSelectedCourse(null)}
          className="flex flex-col items-center justify-center flex-1 py-1 text-inherit no-underline group select-none"
        >
          <div
            className={`px-4 py-1 rounded-full transition-all flex items-center justify-center ${
              isClassesActive
                ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)]'
                : 'text-[var(--app-text-secondary)] group-hover:text-[var(--app-text)]'
            }`}
          >
            <span className="material-symbols-outlined text-2xl leading-none">
              school
            </span>
          </div>
          <span
            className={`text-[11px] tracking-tight mt-0.5 leading-tight transition-colors ${
              isClassesActive
                ? 'font-bold text-[var(--app-primary)]'
                : 'font-medium text-[var(--app-text-secondary)] opacity-80'
            }`}
          >
            {t.menuClasses}
          </span>
        </Link>

        {/* Template Classes Item */}
        <Link
          href="/template-classes"
          className="flex flex-col items-center justify-center flex-1 py-1 text-inherit no-underline group select-none"
        >
          <div
            className={`px-4 py-1 rounded-full transition-all flex items-center justify-center ${
              isTemplatesActive
                ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)]'
                : 'text-[var(--app-text-secondary)] group-hover:text-[var(--app-text)]'
            }`}
          >
            <span className="material-symbols-outlined text-2xl leading-none">
              auto_stories
            </span>
          </div>
          <span
            className={`text-[11px] tracking-tight mt-0.5 leading-tight transition-colors ${
              isTemplatesActive
                ? 'font-bold text-[var(--app-primary)]'
                : 'font-medium text-[var(--app-text-secondary)] opacity-80'
            }`}
          >
            {t.menuTemplates}
          </span>
        </Link>

        {/* Profile Item */}
        <Link
          href="/profile"
          className="flex flex-col items-center justify-center flex-1 py-1 text-inherit no-underline group select-none"
        >
          <div
            className={`px-4 py-1 rounded-full transition-all flex items-center justify-center ${
              isProfileActive
                ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)]'
                : 'text-[var(--app-text-secondary)] group-hover:text-[var(--app-text)]'
            }`}
          >
            <span className="material-symbols-outlined text-2xl leading-none">
              account_circle
            </span>
          </div>
          <span
            className={`text-[11px] tracking-tight mt-0.5 leading-tight transition-colors ${
              isProfileActive
                ? 'font-bold text-[var(--app-primary)]'
                : 'font-medium text-[var(--app-text-secondary)] opacity-80'
            }`}
          >
            {t.menuProfile}
          </span>
        </Link>
      </div>
    </nav>
  );
}
