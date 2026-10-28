'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { MdFilledButton, MdOutlinedButton } from '@/components/md3';
import FullPageLoader from '@/components/FullPageLoader';
import GoogleClassroomIcon from '@/components/GoogleClassroomIcon';

export default function HomePage() {
  const router = useRouter();
  const { authStatus, loadingAuth, t, lang, setLang, isDark, toggleTheme, errorMessage, signOut } = useApp();

  const isTeacher = authStatus.authenticated && (authStatus.user?.role === 'teacher' || authStatus.user?.role === 'admin');
  const isStudent = authStatus.authenticated && authStatus.user?.role === 'student';

  useEffect(() => {
    if (isTeacher) {
      router.replace('/classes');
    }
  }, [isTeacher, router]);

  // When teacher is authenticated, show the book loader while redirecting to /classes
  if (isTeacher) {
    return (
      <FullPageLoader label={lang === 'vi' ? 'Đang chuyển đến Lớp học...' : 'Redirecting to Classes...'} />
    );
  }

  // When student is authenticated, show the companion extension screen (prevent LMS access)
  if (isStudent) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 my-auto min-h-[calc(100vh-140px)]">
        <div className="w-full max-w-md bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl p-6 sm:p-8 shadow-xl transition-all duration-300 space-y-6 text-center">
          {/* Controls: Ngôn ngữ & Giao diện Sáng/Tối */}
          <div className="flex items-center justify-between pb-3 border-b border-[var(--app-border)]">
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

            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center space-x-1.5 text-xs font-medium text-[var(--app-text-secondary)] hover:text-[var(--app-text)] transition-colors px-2.5 py-1 rounded-full border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)]"
            >
              <span className="material-symbols-outlined text-base">
                {isDark ? 'dark_mode' : 'light_mode'}
              </span>
              <span>{isDark ? (lang === 'vi' ? 'Tối' : 'Dark') : (lang === 'vi' ? 'Sáng' : 'Light')}</span>
            </button>
          </div>

          {/* Student Profile Info */}
          <div className="space-y-3 pt-1">
            {authStatus.user?.picture ? (
              <img
                src={authStatus.user.picture}
                alt={authStatus.user.name}
                className="w-16 h-16 rounded-full mx-auto ring-4 ring-[var(--app-border)] shadow-md object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center font-black text-2xl shadow-md mx-auto">
                {authStatus.user?.name ? authStatus.user.name.charAt(0).toUpperCase() : 'S'}
              </div>
            )}
            <div>
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)] mb-2">
                {lang === 'vi' ? 'Cổng tiện ích học tập' : 'Student Companion'}
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--app-text-primary)]">
                {lang === 'vi' ? `Chào bạn, ${authStatus.user?.name || 'Học viên'}!` : `Welcome, ${authStatus.user?.name || 'Student'}!`}
              </h1>
              <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] mt-2 leading-relaxed max-w-xs mx-auto">
                {lang === 'vi'
                  ? 'Trang web đóng vai trò là một phần mở rộng cho Google Classroom. Vui lòng mở các hoạt động (Điểm danh, Sổ từ vựng Flashcards) trực tiếp từ lớp học của bạn.'
                  : 'This portal serves as an extension for Google Classroom. Please access activities (Attendance, Flashcards) directly from your Google Classroom.'}
              </p>
            </div>
          </div>

          {/* Action: Open Google Classroom */}
          <div className="space-y-3 pt-2">
            <a
              href="https://classroom.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-12 rounded-full font-bold text-sm bg-[var(--app-primary)] text-white dark:text-black flex items-center justify-center space-x-2 shadow-md hover:opacity-95 transition-all no-underline"
            >
              <GoogleClassroomIcon className="w-5 h-5 shrink-0" />
              <span>{lang === 'vi' ? 'Quay lại Google Classroom' : 'Back to Google Classroom'}</span>
            </a>

            <MdOutlinedButton onClick={signOut} style={{ width: '100%', height: '42px' }}>
              <span className="material-symbols-outlined text-base" slot="icon">logout</span>
              <span>{lang === 'vi' ? 'Đăng xuất' : 'Sign out'}</span>
            </MdOutlinedButton>
          </div>
        </div>
      </div>
    );
  }

  // Teacher Login Screen (Default, no role switcher)
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 my-auto min-h-[calc(100vh-140px)]">
      <div className="w-full max-w-md bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl p-6 sm:p-8 shadow-xl transition-all duration-300 space-y-6 text-center">
        {/* Controls: Ngôn ngữ & Giao diện Sáng/Tối */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--app-border)]">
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

          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center space-x-1.5 text-xs font-medium text-[var(--app-text-secondary)] hover:text-[var(--app-text)] transition-colors px-2.5 py-1 rounded-full border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)]"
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

        {/* Nút bấm Đăng nhập Giáo viên bằng Google - Luôn là Giáo viên */}
        <div className="pt-2 space-y-3">
          <Link href="/api/auth/google?role=teacher" className="block no-underline">
            <MdFilledButton style={{ width: '100%', height: '48px', fontSize: '15px' }}>
              <span className="material-symbols-outlined" slot="icon">login</span>
              <span>
                {lang === 'vi' ? 'Đăng nhập bằng Google' : 'Sign in with Google'}
              </span>
            </MdFilledButton>
          </Link>

          <p className="text-[11px] text-[var(--app-text-secondary)] px-2">
            {lang === 'vi'
              ? 'Dành cho Giáo viên quản lý lớp học, điểm danh và học liệu.'
              : 'For Teachers to manage courses, attendance, and curriculum.'}
          </p>
        </div>
      </div>
    </div>
  );
}
