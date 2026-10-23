'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { MdFilledButton, MdCircularProgress } from '@/components/md3';
import ClassesPage from './classes/page';

export default function HomePage() {
  const router = useRouter();
  const { authStatus, loadingAuth, t, lang, setLang, isDark, toggleTheme, errorMessage } = useApp();
  const [selectedRole, setSelectedRole] = useState<'student' | 'teacher'>('student');

  useEffect(() => {
    if (authStatus.authenticated) {
      router.replace('/classes');
    }
  }, [authStatus.authenticated, router]);

  // When authenticated, show a clean spinner while redirecting to /classes
  if (authStatus.authenticated) {
    return (
      <div className="flex-1 flex items-center justify-center py-20">
        <div className="w-8 h-8 rounded-full border-3 border-[var(--app-primary)] border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 my-auto min-h-[calc(100vh-140px)]">
      {/* Cửa sổ đăng nhập (Sign-In Window) */}
      <div className="w-full max-w-md bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl p-6 sm:p-8 shadow-xl transition-all duration-300 space-y-6 text-center">
        {/* Controls: Ngôn ngữ & Giao diện Sáng/Tối */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--app-border)]">
          {/* Ngôn ngữ VI / EN */}
          <div className="flex items-center space-x-1 px-1.5 py-0.5 rounded-full bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
            <button
              type="button"
              className={`text-xs font-bold px-2 py-0.5 rounded-full transition-colors ${
                lang === 'vi'
                  ? 'bg-[var(--app-primary)] text-white dark:text-black shadow-2xs'
                  : 'text-[var(--app-text-secondary)] hover:text-[var(--app-text)]'
              }`}
              onClick={() => setLang('vi')}
            >
              VI
            </button>
            <button
              type="button"
              className={`text-xs font-bold px-2 py-0.5 rounded-full transition-colors ${
                lang === 'en'
                  ? 'bg-[var(--app-primary)] text-white dark:text-black shadow-2xs'
                  : 'text-[var(--app-text-secondary)] hover:text-[var(--app-text)]'
              }`}
              onClick={() => setLang('en')}
            >
              EN
            </button>
          </div>

          {/* Theme Switch */}
          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center space-x-1.5 text-xs font-medium text-[var(--app-text-secondary)] hover:text-[var(--app-text)] transition-colors px-2.5 py-1 rounded-full border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)]"
            title={isDark ? (lang === 'vi' ? 'Chuyển sang chế độ Sáng' : 'Switch to Light Mode') : (lang === 'vi' ? 'Chuyển sang chế độ Tối' : 'Switch to Dark Mode')}
          >
            <span className="material-symbols-outlined text-base">
              {isDark ? 'dark_mode' : 'light_mode'}
            </span>
            <span>{isDark ? (lang === 'vi' ? 'Tối' : 'Dark') : (lang === 'vi' ? 'Sáng' : 'Light')}</span>
          </button>
        </div>

        {/* Brand Icon & Heading */}
        <div className="space-y-3 pt-1">
          <div className="w-16 h-16 rounded-2xl bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center font-black text-2xl shadow-md mx-auto">
            R
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {t.appTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] mt-1.5 leading-relaxed max-w-xs mx-auto">
              {lang === 'vi'
                ? 'Hệ thống quản lý & đồng bộ dữ liệu Google Classroom nội bộ'
                : 'Internal Google Classroom Management & Sync Portal'}
            </p>
          </div>
        </div>

        {/* Alert thông báo lỗi (nếu có) */}
        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs sm:text-sm flex items-start space-x-2.5 text-left shadow-xs">
            <span className="material-symbols-outlined text-lg shrink-0 mt-0.5">error</span>
            <span className="leading-snug">{errorMessage}</span>
          </div>
        )}

        {/* Tuỳ chọn vai trò: Học viên (Mặc định) / Giáo viên */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
            <button
              type="button"
              onClick={() => setSelectedRole('student')}
              className={`flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl transition-all duration-200 text-xs sm:text-sm font-semibold select-none ${
                selectedRole === 'student'
                  ? 'bg-[var(--app-card-bg)] text-[var(--app-title)] shadow-xs border border-[var(--app-border)]'
                  : 'text-[var(--app-text-secondary)] hover:text-[var(--app-text-primary)]'
              }`}
            >
              <span className="material-symbols-outlined text-base">school</span>
              <span>{t.studentRole}</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedRole('teacher')}
              className={`flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl transition-all duration-200 text-xs sm:text-sm font-semibold select-none ${
                selectedRole === 'teacher'
                  ? 'bg-[var(--app-card-bg)] text-[var(--app-title)] shadow-xs border border-[var(--app-border)]'
                  : 'text-[var(--app-text-secondary)] hover:text-[var(--app-text-primary)]'
              }`}
            >
              <span className="material-symbols-outlined text-base">cast_for_education</span>
              <span>{t.teacherRole}</span>
            </button>
          </div>

          <p className="text-[11px] text-[var(--app-text-secondary)] px-1">
            {selectedRole === 'student' ? t.studentRoleDesc : t.teacherRoleDesc}
          </p>
        </div>

        {/* Nút bấm Đăng nhập bằng Google */}
        <div className="pt-1">
          <Link href={`/api/auth/google?role=${selectedRole}`} className="block no-underline">
            <MdFilledButton style={{ width: '100%', height: '48px', fontSize: '15px' }}>
              <span className="material-symbols-outlined" slot="icon">login</span>
              <span>
                {selectedRole === 'student'
                  ? (lang === 'vi' ? 'Đăng nhập Học viên bằng Google' : 'Sign in as Student with Google')
                  : (lang === 'vi' ? 'Đăng nhập Giáo viên bằng Google' : 'Sign in as Teacher with Google')}
              </span>
            </MdFilledButton>
          </Link>
        </div>
      </div>
    </div>
  );
}
