'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  MdIconButton,
  MdFilledButton,
} from '@/components/md3';

export default function Sidebar() {
  const pathname = usePathname();
  const {
    authStatus,
    loadingAuth,
    t,
    signOut,
    setSelectedCourse,
  } = useApp();

  const isClassesActive = pathname === '/' || pathname.startsWith('/classes');
  const isTemplatesActive = pathname.startsWith('/template-classes');
  const isPlacementTestActive = pathname.startsWith('/placement-test');
  const isQuestionBankActive = pathname.startsWith('/question-bank');
  const isAdminActive = pathname.startsWith('/admin');
  const isProfileActive = pathname.startsWith('/profile');
  const isSettingsActive = pathname.startsWith('/settings');

  // Do not render sidebar when unauthenticated
  if (loadingAuth || !authStatus.authenticated) {
    return null;
  }

  return (
    <aside className="hidden md:flex flex-col md:w-20 lg:w-64 xl:w-72 bg-[var(--app-card-bg)] border-r border-[var(--app-border)] h-screen sticky top-0 shrink-0 z-30 transition-all duration-250">
      {/* Brand & Logo - Centered icon on iPad, full with text on Desktop */}
      <div className="p-4 lg:p-5 border-b border-[var(--app-border)] flex items-center md:justify-center lg:justify-start">
        <Link
          href="/classes"
          onClick={() => setSelectedCourse(null)}
          className="flex items-center md:space-x-0 lg:space-x-3 text-inherit no-underline hover:opacity-90 transition-opacity"
          title="Vietnamese with Ryan"
        >
          <div className="w-10 h-10 rounded-2xl bg-[var(--md-sys-color-primary)] flex items-center justify-center text-[var(--md-sys-color-on-primary)] shadow-sm font-black text-xl flex-shrink-0">
            R
          </div>
          <div className="min-w-0 hidden lg:block">
            <h1 className="font-extrabold text-base lg:text-lg tracking-tight leading-tight truncate">
              Vietnamese with Ryan
            </h1>
          </div>
        </Link>
      </div>

      {/* Main Navigation (MD3 Navigation Rail on iPad, Navigation Drawer on Desktop) */}
      <nav className="flex-1 py-4 px-2 lg:px-3 space-y-3 lg:space-y-2 overflow-y-auto">
        {/* Classes */}
        <Link
          href="/classes"
          onClick={() => setSelectedCourse(null)}
          title={t.menuClasses}
          className="flex flex-col md:items-center lg:flex-row lg:space-x-3 text-inherit no-underline select-none group"
        >
          <div
            className={`flex items-center justify-center transition-all ${
              isClassesActive
                ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] shadow-xs'
                : 'text-[var(--app-text-primary)] opacity-75 group-hover:opacity-100 group-hover:bg-[var(--md-sys-color-surface-container)]'
            } md:w-14 md:h-8 md:rounded-full lg:w-auto lg:h-auto lg:px-4 lg:py-3 lg:rounded-full lg:flex-1`}
          >
            <span
              className={`material-symbols-outlined text-2xl flex-shrink-0 ${
                isClassesActive ? 'text-[var(--app-primary)]' : ''
              }`}
            >
              school
            </span>
            <span className="hidden lg:inline truncate flex-1 ml-3 font-semibold text-sm">
              {t.menuClasses}
            </span>
          </div>
          <span
            className={`hidden md:block lg:hidden text-[10px] font-semibold mt-1 tracking-tight truncate max-w-[64px] text-center ${
              isClassesActive ? 'text-[var(--app-primary)] font-bold' : 'text-[var(--app-text-secondary)]'
            }`}
          >
            {t.menuClasses}
          </span>
        </Link>

        {/* Template Classes (Only for Teachers / Admins) */}
        {authStatus.user?.role !== 'student' && (
          <Link
            href="/template-classes"
            title={t.menuTemplates}
            className="flex flex-col md:items-center lg:flex-row lg:space-x-3 text-inherit no-underline select-none group"
          >
            <div
              className={`flex items-center justify-center transition-all ${
                isTemplatesActive
                  ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] shadow-xs'
                  : 'text-[var(--app-text-primary)] opacity-75 group-hover:opacity-100 group-hover:bg-[var(--md-sys-color-surface-container)]'
              } md:w-14 md:h-8 md:rounded-full lg:w-auto lg:h-auto lg:px-4 lg:py-3 lg:rounded-full lg:flex-1`}
            >
              <span
                className={`material-symbols-outlined text-2xl flex-shrink-0 ${
                  isTemplatesActive ? 'text-[var(--app-primary)]' : ''
                }`}
              >
                auto_stories
              </span>
              <span className="hidden lg:inline truncate flex-1 ml-3 font-semibold text-sm">
                {t.menuTemplates}
              </span>
            </div>
            <span
              className={`hidden md:block lg:hidden text-[10px] font-semibold mt-1 tracking-tight truncate max-w-[64px] text-center ${
                isTemplatesActive ? 'text-[var(--app-primary)] font-bold' : 'text-[var(--app-text-secondary)]'
              }`}
            >
              {t.menuTemplates}
            </span>
          </Link>
        )}

        {/* Placement Test (BKT trình độ) */}
        <Link
          href="/placement-test/attempts"
          title={t.menuPlacementTest}
          className="flex flex-col md:items-center lg:flex-row lg:space-x-3 text-inherit no-underline select-none group"
        >
          <div
            className={`flex items-center justify-center transition-all ${
              isPlacementTestActive
                ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] shadow-xs'
                : 'text-[var(--app-text-primary)] opacity-75 group-hover:opacity-100 group-hover:bg-[var(--md-sys-color-surface-container)]'
            } md:w-14 md:h-8 md:rounded-full lg:w-auto lg:h-auto lg:px-4 lg:py-3 lg:rounded-full lg:flex-1`}
          >
            <span
              className={`material-symbols-outlined text-2xl flex-shrink-0 ${
                isPlacementTestActive ? 'text-[var(--app-primary)]' : ''
              }`}
            >
              quiz
            </span>
            <span className="hidden lg:inline truncate flex-1 ml-3 font-semibold text-sm">
              {t.menuPlacementTest}
            </span>
          </div>
          <span
            className={`hidden md:block lg:hidden text-[10px] font-semibold mt-1 tracking-tight truncate max-w-[64px] text-center ${
              isPlacementTestActive ? 'text-[var(--app-primary)] font-bold' : 'text-[var(--app-text-secondary)]'
            }`}
          >
            {t.menuPlacementTest}
          </span>
        </Link>

        {/* Question Bank (Only for Teachers / Admins) */}
        {authStatus.user?.role !== 'student' && (
          <Link
            href="/question-bank"
            title={t.menuQuestionBank}
            className="flex flex-col md:items-center lg:flex-row lg:space-x-3 text-inherit no-underline select-none group"
          >
            <div
              className={`flex items-center justify-center transition-all ${
                isQuestionBankActive
                  ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] shadow-xs'
                  : 'text-[var(--app-text-primary)] opacity-75 group-hover:opacity-100 group-hover:bg-[var(--md-sys-color-surface-container)]'
              } md:w-14 md:h-8 md:rounded-full lg:w-auto lg:h-auto lg:px-4 lg:py-3 lg:rounded-full lg:flex-1`}
            >
              <span
                className={`material-symbols-outlined text-2xl flex-shrink-0 ${
                  isQuestionBankActive ? 'text-[var(--app-primary)]' : ''
                }`}
              >
                inventory_2
              </span>
              <span className="hidden lg:inline truncate flex-1 ml-3 font-semibold text-sm">
                {t.menuQuestionBank}
              </span>
            </div>
            <span
              className={`hidden md:block lg:hidden text-[10px] font-semibold mt-1 tracking-tight truncate max-w-[64px] text-center ${
                isQuestionBankActive ? 'text-[var(--app-primary)] font-bold' : 'text-[var(--app-text-secondary)]'
              }`}
            >
              {t.menuQuestionBank}
            </span>
          </Link>
        )}

        {/* Admin (Only for Teachers / Admins) */}
        {authStatus.user?.role !== 'student' && (
          <Link
            href="/admin"
            title={t.menuAdmin}
            className="flex flex-col md:items-center lg:flex-row lg:space-x-3 text-inherit no-underline select-none group"
          >
            <div
              className={`flex items-center justify-center transition-all ${
                isAdminActive
                  ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] shadow-xs'
                  : 'text-[var(--app-text-primary)] opacity-75 group-hover:opacity-100 group-hover:bg-[var(--md-sys-color-surface-container)]'
              } md:w-14 md:h-8 md:rounded-full lg:w-auto lg:h-auto lg:px-4 lg:py-3 lg:rounded-full lg:flex-1`}
            >
              <span
                className={`material-symbols-outlined text-2xl flex-shrink-0 ${
                  isAdminActive ? 'text-[var(--app-primary)]' : ''
                }`}
              >
                admin_panel_settings
              </span>
              <span className="hidden lg:inline truncate flex-1 ml-3 font-semibold text-sm">
                {t.menuAdmin}
              </span>
            </div>
            <span
              className={`hidden md:block lg:hidden text-[10px] font-semibold mt-1 tracking-tight truncate max-w-[64px] text-center ${
                isAdminActive ? 'text-[var(--app-primary)] font-bold' : 'text-[var(--app-text-secondary)]'
              }`}
            >
              {t.menuAdmin}
            </span>
          </Link>
        )}

        {/* Profile */}
        <Link
          href="/profile"
          title={t.menuProfile}
          className="flex flex-col md:items-center lg:flex-row lg:space-x-3 text-inherit no-underline select-none group"
        >
          <div
            className={`flex items-center justify-center transition-all ${
              isProfileActive
                ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] shadow-xs'
                : 'text-[var(--app-text-primary)] opacity-75 group-hover:opacity-100 group-hover:bg-[var(--md-sys-color-surface-container)]'
            } md:w-14 md:h-8 md:rounded-full lg:w-auto lg:h-auto lg:px-4 lg:py-3 lg:rounded-full lg:flex-1`}
          >
            <span
              className={`material-symbols-outlined text-2xl flex-shrink-0 ${
                isProfileActive ? 'text-[var(--app-primary)]' : ''
              }`}
            >
              account_circle
            </span>
            <span className="hidden lg:inline truncate flex-1 ml-3 font-semibold text-sm">
              {t.menuProfile}
            </span>
          </div>
          <span
            className={`hidden md:block lg:hidden text-[10px] font-semibold mt-1 tracking-tight truncate max-w-[64px] text-center ${
              isProfileActive ? 'text-[var(--app-primary)] font-bold' : 'text-[var(--app-text-secondary)]'
            }`}
          >
            {t.menuProfile}
          </span>
        </Link>

        {/* Settings */}
        <Link
          href="/settings"
          title={t.menuSettings}
          className="flex flex-col md:items-center lg:flex-row lg:space-x-3 text-inherit no-underline select-none group"
        >
          <div
            className={`flex items-center justify-center transition-all ${
              isSettingsActive
                ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] shadow-xs'
                : 'text-[var(--app-text-primary)] opacity-75 group-hover:opacity-100 group-hover:bg-[var(--md-sys-color-surface-container)]'
            } md:w-14 md:h-8 md:rounded-full lg:w-auto lg:h-auto lg:px-4 lg:py-3 lg:rounded-full lg:flex-1`}
          >
            <span
              className={`material-symbols-outlined text-2xl flex-shrink-0 ${
                isSettingsActive ? 'text-[var(--app-primary)]' : ''
              }`}
            >
              settings
            </span>
            <span className="hidden lg:inline truncate flex-1 ml-3 font-semibold text-sm">
              {t.menuSettings}
            </span>
          </div>
          <span
            className={`hidden md:block lg:hidden text-[10px] font-semibold mt-1 tracking-tight truncate max-w-[64px] text-center ${
              isSettingsActive ? 'text-[var(--app-primary)] font-bold' : 'text-[var(--app-text-secondary)]'
            }`}
          >
            {t.menuSettings}
          </span>
        </Link>
      </nav>

      {/* Sidebar Footer Controls: User Account */}
      <div className="p-2 lg:p-4 border-t border-[var(--app-border)] bg-[var(--app-card-bg)]">
        {/* Compact Mode for iPad */}
        <div className="flex md:flex-col lg:hidden items-center justify-center py-1">
          {/* User Avatar */}
          {!loadingAuth && authStatus.authenticated && authStatus.user && (
            <Link
              href="/profile"
              title={authStatus.user.name}
              className="w-9 h-9 rounded-full overflow-hidden shrink-0 aspect-square block no-underline ring-2 ring-[var(--app-primary)]/30"
            >
              {authStatus.user.picture ? (
                <img
                  src={authStatus.user.picture}
                  alt={authStatus.user.name}
                  className="w-full h-full object-cover aspect-square rounded-full shrink-0 block"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center font-bold text-xs shadow-xs">
                  {(authStatus.user?.name ? authStatus.user.name.charAt(0) : (authStatus.user?.email ? authStatus.user.email.charAt(0) : 'U')).toUpperCase()}
                </div>
              )}
            </Link>
          )}
        </div>

        {/* Full Expanded Mode for Desktop (Lg and above) */}
        <div className="hidden lg:block">
          {/* User Account / Profile Box */}
          {!loadingAuth && (
            <div>
              {authStatus.authenticated && authStatus.user ? (
                <div className="p-2.5 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] flex items-center justify-between gap-2">
                  <Link href="/profile" className="flex items-center space-x-2.5 min-w-0 flex-1 text-inherit no-underline">
                    {authStatus.user.picture ? (
                      <img
                        src={authStatus.user.picture}
                        alt={authStatus.user.name}
                        className="w-8 h-8 rounded-full object-cover aspect-square shrink-0 ring-1 ring-[var(--app-border)]"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center font-bold text-xs shrink-0 aspect-square">
                        {(authStatus.user?.name ? authStatus.user.name.charAt(0) : (authStatus.user?.email ? authStatus.user.email.charAt(0) : 'U')).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate text-[var(--app-text-primary)] leading-tight">
                        {authStatus.user.name}
                      </p>
                      <p className="text-[10px] text-[var(--app-text-secondary)] truncate">
                        {authStatus.user.email}
                      </p>
                    </div>
                  </Link>
                  <MdIconButton
                    onClick={signOut}
                    title={t.signOut}
                    style={{
                      backgroundColor: 'rgba(239, 68, 68, 0.14)',
                      borderColor: 'rgba(239, 68, 68, 0.4)',
                    } as React.CSSProperties}
                  >
                    <span className="material-symbols-outlined text-base" style={{ color: '#ef4444' }}>
                      logout
                    </span>
                  </MdIconButton>
                </div>
              ) : (
                <Link href="/api/auth/google" className="no-underline block">
                  <MdFilledButton style={{ width: '100%' }}>
                    <span className="material-symbols-outlined text-base" slot="icon">login</span>
                    <span>{t.signInWithGoogle}</span>
                  </MdFilledButton>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
