'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { MdFilledButton, MdCircularProgress } from '@/components/md3';
import ClassesPage from './classes/page';

export default function HomePage() {
  const router = useRouter();
  const { authStatus, loadingAuth, t, errorMessage } = useApp();

  useEffect(() => {
    if (authStatus.authenticated) {
      router.replace('/classes');
    }
  }, [authStatus.authenticated, router]);

  if (loadingAuth) {
    return (
      <div className="flex-1 flex items-center justify-center py-20">
        <MdCircularProgress indeterminate />
      </div>
    );
  }

  if (authStatus.authenticated) {
    return <ClassesPage />;
  }

  return (
    <div className="flex-1 flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 text-center max-w-4xl mx-auto space-y-8">
      {/* Brand Icon */}
      <div className="w-24 h-24 rounded-3xl bg-[var(--md-sys-color-primary-container)] flex items-center justify-center text-[var(--app-primary)] shadow-md mx-auto">
        <span className="material-symbols-outlined text-5xl">school</span>
      </div>

      {/* Main Title & Subtitle */}
      <div className="space-y-3">
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[var(--app-text)]">
          {t.appTitle}
        </h1>
        <p className="text-base sm:text-lg text-[var(--app-text-secondary)] max-w-2xl mx-auto leading-relaxed">
          {t.signInDesc}
        </p>
      </div>

      {/* Error Alert if any */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-sm max-w-md mx-auto flex items-center space-x-2.5 text-left shadow-xs">
          <span className="material-symbols-outlined text-xl flex-shrink-0">error</span>
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Sign In CTA */}
      <div className="pt-2">
        <Link href="/api/auth/google" className="no-underline">
          <MdFilledButton style={{ height: '52px', fontSize: '16px', paddingInline: '32px' }}>
            <span className="material-symbols-outlined" slot="icon">login</span>
            <span>{t.continueWithGoogle}</span>
          </MdFilledButton>
        </Link>
      </div>

      {/* Features Showcase Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 text-left w-full">
        <div className="p-6 rounded-3xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">school</span>
          </div>
          <h3 className="font-bold text-base">{t.menuClasses}</h3>
          <p className="text-xs text-[var(--app-text-secondary)] leading-relaxed">
            Xem danh sách lớp học, đồng bộ bảng tin, quản lý chủ đề, bài tập và học sinh trong thời gian thực.
          </p>
        </div>

        <div className="p-6 rounded-3xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">auto_stories</span>
          </div>
          <h3 className="font-bold text-base">{t.menuTemplates}</h3>
          <p className="text-xs text-[var(--app-text-secondary)] leading-relaxed">
            Khoá học mẫu dựng sẵn nội dung giáo trình, chủ đề và thang điểm giúp triển khai lớp học chỉ với 1 cú nhấp.
          </p>
        </div>

        <div className="p-6 rounded-3xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">grade</span>
          </div>
          <h3 className="font-bold text-base">{t.tabGrades}</h3>
          <p className="text-xs text-[var(--app-text-secondary)] leading-relaxed">
            Đồng bộ điểm số trực tiếp hai chiều với Google Classroom, tự động tính điểm theo thang phân loại.
          </p>
        </div>
      </div>
    </div>
  );
}
