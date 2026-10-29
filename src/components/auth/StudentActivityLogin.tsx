'use client';

import React from 'react';
import { useApp } from '@/context/AppContext';
import { MdFilledButton } from '@/components/md3';
import GoogleClassroomIcon from '@/components/GoogleClassroomIcon';

interface StudentActivityLoginProps {
  activityTitle: string;
  activityType?: 'attendance' | 'flashcards' | 'quiz' | 'placement_test';
  classId?: string | null;
  returnTo: string;
}

export default function StudentActivityLogin({
  activityTitle,
  activityType = 'flashcards',
  classId,
  returnTo,
}: StudentActivityLoginProps) {
  const { lang, setLang, isDark, toggleTheme } = useApp();

  const googleAuthUrl = `/api/auth/google?role=student&returnTo=${encodeURIComponent(returnTo)}`;
  const classroomUrl = classId
    ? `https://classroom.google.com/c/${encodeURIComponent(classId)}`
    : 'https://classroom.google.com';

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
            <span className="material-symbols-outlined text-3xl">
              {activityType === 'attendance'
                ? 'fact_check'
                : activityType === 'quiz' || activityType === 'placement_test'
                ? 'quiz'
                : 'style'}
            </span>
          </div>
          <div>
            <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)] mb-2">
              Google Classroom Extension
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--app-title)]">
              {activityTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] mt-2 leading-relaxed max-w-xs mx-auto">
              {lang === 'vi'
                ? 'Vui lòng đăng nhập bằng tài khoản Google học viên để tiếp tục tham gia hoạt động này.'
                : 'Please sign in with your Google student account to access this learning activity.'}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-2 space-y-3">
          <a href={googleAuthUrl} className="block no-underline">
            <MdFilledButton style={{ width: '100%', height: '48px', fontSize: '15px' }}>
              <span className="material-symbols-outlined" slot="icon">login</span>
              <span>
                {lang === 'vi' ? 'Đăng nhập bằng Google' : 'Sign in with Google'}
              </span>
            </MdFilledButton>
          </a>

          <a
            href={classroomUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-11 rounded-full font-bold text-xs bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-title)] border border-[var(--app-border)] hover:bg-[var(--md-sys-color-surface-container-highest)] flex items-center justify-center space-x-2 transition-all no-underline shadow-2xs"
          >
            <GoogleClassroomIcon className="w-4 h-4 shrink-0" />
            <span>{lang === 'vi' ? 'Quay lại Google Classroom' : 'Back to Google Classroom'}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
