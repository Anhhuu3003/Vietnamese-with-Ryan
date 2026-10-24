'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  MdCircularProgress,
  MdOutlinedButton,
} from '@/components/md3';
import FullPageLoader from '@/components/FullPageLoader';
import UserProfileView, { ProfileUserData, ProfileCourseData } from '@/components/UserProfileView';

export default function PublicProfilePage() {
  const params = useParams();
  const id = params?.id as string;
  const { lang, authStatus } = useApp();

  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState<{
    user: ProfileUserData;
    courses: ProfileCourseData[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    let isMounted = true;
    setLoading(true);
    setError(null);

    fetch(`/api/profile/${encodeURIComponent(id)}`)
      .then(async (res) => {
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || 'Failed to load profile');
        }
        return res.json();
      })
      .then((data) => {
        if (isMounted) {
          setProfileData(data);
        }
      })
      .catch((err: any) => {
        if (isMounted) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (loading) {
    return <FullPageLoader label={lang === 'vi' ? 'Đang tải hồ sơ...' : 'Loading profile...'} />;
  }

  if (error || !profileData) {
    return (
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex-1 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mb-4">
          <span className="material-symbols-outlined text-3xl">person_off</span>
        </div>
        <h2 className="text-xl font-bold mb-2 text-[var(--app-title)]">
          {lang === 'vi' ? 'Không tìm thấy hồ sơ người dùng' : 'Profile Not Found'}
        </h2>
        <p className="text-sm text-[var(--app-text-secondary)] mb-6 max-w-md">
          {lang === 'vi'
            ? 'Người dùng hoặc giáo viên này không tồn tại trong hệ thống Vietnamese with Ryan.'
            : 'This user or teacher profile was not found in Vietnamese with Ryan.'}
        </p>
        <Link href="/classes" className="no-underline">
          <MdOutlinedButton>
            <span className="material-symbols-outlined" slot="icon">arrow_back</span>
            <span>{lang === 'vi' ? 'Quay lại' : 'Go Back'}</span>
          </MdOutlinedButton>
        </Link>
      </div>
    );
  }

  const isOwner = Boolean(
    authStatus.authenticated &&
    authStatus.user &&
    (authStatus.user.userId === profileData.user.google_id || authStatus.user.email === profileData.user.email)
  );

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 flex flex-col">
      <UserProfileView
        user={profileData.user}
        courses={profileData.courses}
        isOwner={isOwner}
      />
    </div>
  );
}
