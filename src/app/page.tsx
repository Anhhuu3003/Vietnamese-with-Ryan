'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { MdFilledButton, MdCircularProgress } from '@/components/md3';
import ClassesPage from './classes/page';

export default function HomePage() {
  const router = useRouter();
  const { authStatus, loadingAuth, t, lang, setLang, isDark, toggleTheme, errorMessage } = useApp();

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

        {/* Alert thông báo lỗi (nếu có, ví dụ tài khoản chưa có trong Whitelist) */}
        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs sm:text-sm flex items-start space-x-2.5 text-left shadow-xs">
            <span className="material-symbols-outlined text-lg shrink-0 mt-0.5">error</span>
            <span className="leading-snug">{errorMessage}</span>
          </div>
        )}

        {/* Nút bấm Đăng nhập bằng Google */}
        <div className="pt-2">
          <Link href="/api/auth/google" className="block no-underline">
            <MdFilledButton style={{ width: '100%', height: '48px', fontSize: '15px' }}>
              <span className="material-symbols-outlined" slot="icon">login</span>
              <span>{t.continueWithGoogle}</span>
            </MdFilledButton>
          </Link>
          <p className="text-[11px] text-[var(--app-text-secondary)] mt-3">
            {lang === 'vi'
              ? 'Hệ thống chỉ dành cho giáo viên được cấp quyền nội bộ.'
              : 'Restricted to authorized internal teachers.'}
          </p>
        </div>
      </div>
    </div>
  );
}
