'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  MdTextButton,
  MdFilledButton,
  MdIconButton,
  MdSwitch,
} from '@/components/md3';

export default function Header() {
  const pathname = usePathname();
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

  const isClassesActive = pathname === '/' || pathname.startsWith('/classes');
  const isTemplatesActive = pathname.startsWith('/template-classes');
  const isProfileActive = pathname.startsWith('/profile');

  return (
    <header className="sticky top-0 z-40 bg-[var(--app-card-bg)] border-b border-[var(--app-border)] shadow-xs transition-colors">
      <div className="w-full px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
        {/* Brand & Left Navigation */}
        <div className="flex items-center space-x-2 sm:space-x-6">
          <Link
            href="/classes"
            onClick={() => setSelectedCourse(null)}
            className="flex items-center space-x-2.5 text-inherit no-underline hover:opacity-90 transition-opacity"
          >
            <div className="w-10 h-10 rounded-2xl bg-[var(--md-sys-color-primary)] flex items-center justify-center text-[var(--md-sys-color-on-primary)] shadow-sm font-black text-xl">
              R
            </div>
            <span className="font-bold text-lg sm:text-xl tracking-tight text-[var(--app-text)] hidden xs:inline">
              Vietnamese with Ryan
            </span>
          </Link>

          {/* Navigation Items (when authenticated) */}
          {authStatus.authenticated && (
            <nav className="flex items-center space-x-1 sm:space-x-2">
              <Link href="/classes" className="no-underline">
                <MdTextButton
                  className={isClassesActive ? 'font-bold' : 'opacity-80'}
                  style={isClassesActive ? { '--md-text-button-label-text-color': 'var(--app-primary)' } as any : undefined}
                >
                  <span className="material-symbols-outlined mr-1" slot="icon">school</span>
                  {t.menuClasses}
                </MdTextButton>
              </Link>

              <Link href="/template-classes" className="no-underline">
                <MdTextButton
                  className={isTemplatesActive ? 'font-bold' : 'opacity-80'}
                  style={isTemplatesActive ? { '--md-text-button-label-text-color': 'var(--app-primary)' } as any : undefined}
                >
                  <span className="material-symbols-outlined mr-1" slot="icon">auto_stories</span>
                  {t.menuTemplates}
                </MdTextButton>
              </Link>

              <Link href="/profile" className="no-underline">
                <MdTextButton
                  className={isProfileActive ? 'font-bold' : 'opacity-80'}
                  style={isProfileActive ? { '--md-text-button-label-text-color': 'var(--app-primary)' } as any : undefined}
                >
                  <span className="material-symbols-outlined mr-1" slot="icon">account_circle</span>
                  {t.menuProfile}
                </MdTextButton>
              </Link>
            </nav>
          )}
        </div>

        {/* Right Controls: Language Switch, Theme, Account */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          {/* Language Toggle MD3 Switch */}
          <div className="flex items-center space-x-1.5 px-2 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
            <span
              className={`text-xs font-bold cursor-pointer transition-colors ${
                lang === 'vi' ? 'text-[var(--app-primary)]' : 'text-[var(--app-text-secondary)] opacity-60'
              }`}
              onClick={() => setLang('vi')}
            >
              VI
            </span>
            <MdSwitch
              selected={lang === 'en'}
              onChange={(e: any) => setLang(e.target.selected ? 'en' : 'vi')}
              title={lang === 'vi' ? 'Chuyển sang Tiếng Anh' : 'Switch to Vietnamese'}
              style={{ transform: 'scale(0.85)' }}
            />
            <span
              className={`text-xs font-bold cursor-pointer transition-colors ${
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
            <span className="material-symbols-outlined">
              {isDark ? 'light_mode' : 'dark_mode'}
            </span>
          </MdIconButton>

          {/* User Profile / Login */}
          {!loadingAuth && (
            <div>
              {authStatus.authenticated && authStatus.user ? (
                <Link href="/profile" className="no-underline">
                  <div className="flex items-center space-x-2 p-1 pl-1.5 pr-2 rounded-full border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] hover:bg-[var(--app-border)] transition-colors cursor-pointer">
                    {authStatus.user.picture ? (
                      <img
                        src={authStatus.user.picture}
                        alt={authStatus.user.name}
                        className="w-7 h-7 rounded-full object-cover ring-1 ring-[var(--app-border)]"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center font-bold text-xs">
                        {authStatus.user.name.charAt(0)}
                      </div>
                    )}
                    <span className="text-xs font-semibold max-w-[120px] truncate hidden md:inline">
                      {authStatus.user.name}
                    </span>
                  </div>
                </Link>
              ) : (
                <Link href="/api/auth/google" className="no-underline">
                  <MdFilledButton>
                    <span className="material-symbols-outlined" slot="icon">login</span>
                    <span>{t.signInWithGoogle}</span>
                  </MdFilledButton>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
