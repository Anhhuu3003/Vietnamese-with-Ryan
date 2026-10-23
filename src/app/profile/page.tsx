'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  MdOutlinedButton,
  MdFilledButton,
  MdDivider,
  MdCircularProgress,
} from '@/components/md3';

export default function ProfilePage() {
  const { authStatus, loadingAuth, signOut, lang, t } = useApp();

  if (loadingAuth) {
    return (
      <div className="flex-1 flex items-center justify-center py-20">
        <MdCircularProgress indeterminate />
      </div>
    );
  }

  if (!authStatus.authenticated || !authStatus.user) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-full bg-[var(--md-sys-color-primary-container)] flex items-center justify-center text-[var(--app-primary)] mb-4">
          <span className="material-symbols-outlined text-3xl">lock</span>
        </div>
        <h2 className="text-xl font-bold mb-2">{t.signInWithGoogle}</h2>
        <p className="text-sm text-[var(--app-text-secondary)] mb-6">
          {lang === 'vi'
            ? 'Vui lòng đăng nhập bằng tài khoản Google Giáo viên để xem thông tin hồ sơ.'
            : 'Please sign in with your Teacher Google Account to view your profile.'}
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
      {/* Unified Page Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--app-border)] mb-6 sm:mb-8">
        <div className="space-y-1">
          <div className="flex items-center space-x-2.5">
            <span className="material-symbols-outlined text-2xl sm:text-3xl text-[var(--app-primary)]">account_circle</span>
            <h1 className="md-typescale-headline-small sm:md-typescale-headline-medium font-bold text-[var(--app-title)]">
              {t.menuProfile}
            </h1>
          </div>
          <p className="md-typescale-body-small text-[var(--app-text-secondary)]">
            {lang === 'vi' ? 'Thông tin tài khoản giáo viên và quyền hạn truy cập' : 'Teacher account information and permissions'}
          </p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto w-full space-y-6">
        <div className="p-6 sm:p-8 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-sm space-y-6">
          {/* Header Profile Info */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-5 text-center sm:text-left">
            {user.picture ? (
              <img
                src={user.picture}
                alt={user.name}
                className="w-20 h-20 rounded-full object-cover ring-4 ring-[var(--app-primary)]/20 shadow-md"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] flex items-center justify-center font-bold text-2xl shadow-md">
                {user.name.charAt(0) || 'G'}
              </div>
            )}
            <div className="flex-1">
              <h2 className="text-2xl font-bold">{user.name}</h2>
              <p className="text-sm text-[var(--app-text-secondary)]">{user.email}</p>
              <div className="mt-3 flex flex-wrap gap-2 justify-center sm:justify-start">
                <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                  <span className="material-symbols-outlined text-sm">verified</span>
                  <span>{t.authorizedTeacher}</span>
                </span>
                <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/30">
                  <span className="material-symbols-outlined text-sm">badge</span>
                  <span>
                    {user.role === 'admin'
                      ? (lang === 'vi' ? 'Quản trị viên' : 'Administrator')
                      : user.role === 'teacher'
                      ? (lang === 'vi' ? 'Giáo viên' : 'Teacher')
                      : (lang === 'vi' ? 'Học viên' : 'Student')}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <MdDivider />

          {/* Account Details */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary)]">
              {t.teacherProfile}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)]">
                <span className="text-[var(--app-text-secondary)] block font-medium">{t.accountEmail}</span>
                <span className="font-semibold text-sm break-all">{user.email}</span>
              </div>
              <div className="p-3 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)]">
                <span className="text-[var(--app-text-secondary)] block font-medium">Google User ID</span>
                <span className="font-mono font-semibold text-sm break-all">{user.userId}</span>
              </div>
            </div>
          </div>

          <MdDivider />

          {/* Connected Google Classroom Permissions */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--app-text-secondary)]">
              {t.connectedScopes}
            </h4>
            <div className="space-y-2 text-xs">
              {(lang === 'vi'
                ? [
                    'classroom.courses - Xem & quản lý khóa học',
                    'classroom.coursework.students - Quản lý bài tập & đồng bộ điểm',
                    'classroom.topics - Quản lý chủ đề',
                    'classroom.materials - Quản lý tài liệu học tập',
                    'classroom.rosters - Danh sách giáo viên & học sinh',
                    'classroom.announcements - Bảng tin thông báo',
                    'drive.file - Quản lý và chia sẻ thư mục Google Drive',
                  ]
                : [
                    'classroom.courses - View & manage courses',
                    'classroom.coursework.students - Manage coursework & sync grades',
                    'classroom.topics - Manage topics',
                    'classroom.materials - Manage course materials',
                    'classroom.rosters - Teacher & student rosters',
                    'classroom.announcements - Stream announcements',
                    'drive.file - Google Drive folder integration',
                  ]
              ).map((scope, idx) => (
                <div key={idx} className="flex items-center space-x-2 text-[var(--app-text-primary)]">
                  <span className="material-symbols-outlined text-emerald-500 text-base">check_circle</span>
                  <span className="font-medium">{scope}</span>
                </div>
              ))}
            </div>
          </div>

          <MdDivider />

          {/* Logout Action */}
          <div className="flex justify-end pt-2">
            <MdOutlinedButton onClick={signOut}>
              <span className="material-symbols-outlined" slot="icon">logout</span>
              <span>{t.signOut}</span>
            </MdOutlinedButton>
          </div>
        </div>
      </div>
    </div>
  );
}
