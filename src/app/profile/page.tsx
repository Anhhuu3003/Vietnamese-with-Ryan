'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  MdFilledButton,
  MdCircularProgress,
} from '@/components/md3';
import FullPageLoader from '@/components/FullPageLoader';
import UserProfileView from '@/components/UserProfileView';

export default function ProfilePage() {
  const { authStatus, loadingAuth, courses, lang, t } = useApp();

  if (loadingAuth) {
    return <FullPageLoader label={lang === 'vi' ? 'Đang tải thông tin...' : 'Loading...'} />;
  }

  if (!authStatus.authenticated || !authStatus.user) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-full bg-[var(--md-sys-color-primary-container)] flex items-center justify-center text-[var(--app-primary)] mb-4">
          <span className="material-symbols-outlined text-3xl">lock</span>
        </div>
        <h2 className="text-xl font-bold mb-2 text-[var(--app-title)]">{t.signInWithGoogle}</h2>
        <p className="text-sm text-[var(--app-text-secondary)] mb-6">
          {lang === 'vi'
            ? 'Vui lòng đăng nhập bằng tài khoản Google để xem hồ sơ.'
            : 'Please sign in with your Google account to view your profile.'}
        </p>
        <Link href="/api/auth/google" className="no-underline">
          <MdFilledButton>
            <span className="material-symbols-outlined" slot="icon">login</span>
            <span>{t.signInWithGoogle}</span>
          </MdFilledButton>
        </Link>
      </div>
    );
  }

  const user = authStatus.user;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 flex flex-col">
      <UserProfileView
        user={{
          id: user.userId,
          google_id: user.userId,
          name: user.name,
          email: user.email,
          avatar_url: user.picture,
          role: user.role,
          is_active: true,
        }}
        courses={courses.map((c) => ({
          id: c.id,
          name: c.name,
          section: c.section,
          descriptionHeading: c.descriptionHeading,
          alternateLink: c.alternateLink,
        }))}
        isOwner={true}
      />
    </div>
  );
}
