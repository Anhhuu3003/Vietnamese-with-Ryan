'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  MdSwitch,
  MdIconButton,
  MdFilledButton,
} from '@/components/md3';

export default function MobileTopBar() {
  const {
    authStatus,
    loadingAuth,
    lang,
    setLang,
    t,
    isDark,
    toggleTheme,
    setSelectedCourse,
  } = useApp();

  // Do not render mobile top bar when unauthenticated
  if (loadingAuth || !authStatus.authenticated) {
    return null;
  }

  return (
    <header className="md:hidden sticky top-0 z-40 bg-[var(--app-card-bg)]/95 backdrop-blur-md border-b border-[var(--app-border)] px-4 py-2.5 flex items-center justify-between shadow-2xs transition-colors">
      {/* Brand */}
      <Link
        href="/classes"
        onClick={() => setSelectedCourse(null)}
        className="flex items-center space-x-2 text-inherit no-underline"
      >
        <div className="w-8 h-8 rounded-xl bg-[var(--md-sys-color-primary)] flex items-center justify-center text-[var(--md-sys-color-on-primary)] font-black text-base shadow-xs">
          R
        </div>
        <span className="font-extrabold text-base tracking-tight text-[var(--app-text)] truncate max-w-[150px] xs:max-w-[200px]">
          Vietnamese with Ryan
        </span>
      </Link>

      {/* Controls: Language, Theme, Avatar */}
      <div className="flex items-center space-x-1.5 sm:space-x-2">
        {/* Language Switch */}
        <div className="flex items-center space-x-1 px-1.5 py-0.5 rounded-full bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
          <span
            className={`text-[10px] font-bold cursor-pointer ${
              lang === 'vi' ? 'text-[var(--app-primary)]' : 'text-[var(--app-text-secondary)] opacity-60'
            }`}
            onClick={() => setLang('vi')}
          >
            VI
          </span>
          <MdSwitch
            selected={lang === 'en'}
            onChange={(e: any) => setLang(e.target.selected ? 'en' : 'vi')}
            style={{ transform: 'scale(0.7)' }}
          />
          <span
            className={`text-[10px] font-bold cursor-pointer ${
              lang === 'en' ? 'text-[var(--app-primary)]' : 'text-[var(--app-text-secondary)] opacity-60'
            }`}
            onClick={() => setLang('en')}
          >
            EN
          </span>
        </div>

        {/* Theme Toggle */}
        <MdIconButton
          onClick={toggleTheme}
          title={isDark ? t.lightMode : t.darkMode}
        >
          <span className="material-symbols-outlined text-lg">
            {isDark ? 'light_mode' : 'dark_mode'}
          </span>
        </MdIconButton>

        {/* Avatar / Sign In */}
        {!loadingAuth && (
          <div>
            {authStatus.authenticated && authStatus.user ? (
              <Link href="/profile" className="no-underline block">
                {authStatus.user.picture ? (
                  <img
                    src={authStatus.user.picture}
                    alt={authStatus.user.name}
                    className="w-8 h-8 rounded-full object-cover ring-2 ring-[var(--app-primary)]/20 shadow-xs"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center font-bold text-xs shadow-xs">
                    {authStatus.user.name.charAt(0)}
                  </div>
                )}
              </Link>
            ) : (
              <Link href="/api/auth/google" className="no-underline">
                <MdFilledButton style={{ padding: '0 10px', height: '32px' }}>
                  <span className="material-symbols-outlined text-sm" slot="icon">login</span>
                  <span className="text-xs">{t.signInWithGoogle}</span>
                </MdFilledButton>
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
