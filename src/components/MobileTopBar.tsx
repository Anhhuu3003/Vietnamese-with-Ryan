'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { MdFilledButton } from '@/components/md3';

export default function MobileTopBar() {
  const {
    authStatus,
    loadingAuth,
    t,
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
        <div className="w-8 h-8 rounded-xl bg-[var(--md-sys-color-primary)] flex items-center justify-center text-[var(--md-sys-color-on-primary)] font-black text-base shadow-xs shrink-0 aspect-square">
          R
        </div>
        <span className="font-extrabold text-base tracking-tight text-[var(--app-text)] truncate max-w-[180px] xs:max-w-[220px]">
          Vietnamese with Ryan
        </span>
      </Link>

      {/* Avatar / Sign In */}
      <div className="shrink-0 flex items-center">
        {!loadingAuth && authStatus.authenticated && authStatus.user ? (
          <Link
            href="/profile"
            className="w-9 h-9 rounded-full overflow-hidden shrink-0 aspect-square block ring-2 ring-[var(--app-primary)]/20 shadow-xs focus:outline-none focus:ring-2 focus:ring-[var(--app-primary)] transition-transform active:scale-95"
            title={authStatus.user.name}
          >
            {authStatus.user.picture ? (
              <img
                src={authStatus.user.picture}
                alt={authStatus.user.name}
                className="w-full h-full object-cover aspect-square rounded-full shrink-0 block"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                  const fallback = (e.target as HTMLElement).nextElementSibling;
                  if (fallback) fallback.classList.remove('hidden');
                }}
              />
            ) : null}
            <div
              className={`w-full h-full rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center font-bold text-xs shrink-0 ${
                authStatus.user.picture ? 'hidden' : ''
              }`}
            >
              {(authStatus.user?.name ? authStatus.user.name.charAt(0) : (authStatus.user?.email ? authStatus.user.email.charAt(0) : 'U')).toUpperCase()}
            </div>
          </Link>
        ) : !loadingAuth && !authStatus.authenticated ? (
          <Link href="/api/auth/google" className="no-underline">
            <MdFilledButton style={{ padding: '0 10px', height: '32px' }}>
              <span className="material-symbols-outlined text-sm" slot="icon">login</span>
              <span className="text-xs">{t.signInWithGoogle}</span>
            </MdFilledButton>
          </Link>
        ) : null}
      </div>
    </header>
  );
}
