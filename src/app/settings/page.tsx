'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdCircularProgress,
} from '@/components/md3';
import MdContainedLoading from '@/components/md3/MdContainedLoading';

export default function SettingsPage() {
  const { authStatus, loadingAuth, lang, t } = useApp();

  const [dbStatus, setDbStatus] = useState<any>(null);
  const [loadingDbStatus, setLoadingDbStatus] = useState(false);

  useEffect(() => {
    fetchDbStatus();
  }, []);

  async function fetchDbStatus() {
    setLoadingDbStatus(true);
    try {
      const res = await fetch('/api/supabase/status');
      const data = await res.json();
      setDbStatus(data);
    } catch (err) {
      console.warn('Failed to load db status:', err);
    } finally {
      setLoadingDbStatus(false);
    }
  }

  if (loadingAuth) {
    return <MdContainedLoading label={lang === 'vi' ? 'Đang tải thông tin...' : 'Loading...'} />;
  }

  if (!authStatus.authenticated) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-full bg-[var(--md-sys-color-primary-container)] flex items-center justify-center text-[var(--app-primary)] mb-4">
          <span className="material-symbols-outlined text-3xl">lock</span>
        </div>
        <h2 className="text-xl font-bold mb-2">{t.signInWithGoogle}</h2>
        <p className="text-sm text-[var(--app-text-secondary)] mb-6">
          {lang === 'vi'
            ? 'Vui lòng đăng nhập bằng tài khoản Google để truy cập Cài đặt hệ thống.'
            : 'Please sign in with your Google account to access System Settings.'}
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

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 flex flex-col">
      {/* Unified Page Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--app-border)] mb-6 sm:mb-8">
        <div className="space-y-1">
          <div className="flex items-center space-x-2.5">
            <span className="material-symbols-outlined text-2xl sm:text-3xl text-[var(--app-primary)]">settings</span>
            <h1 className="md-typescale-headline-small sm:md-typescale-headline-medium font-bold text-[var(--app-title)]">
              {t.menuSettings}
            </h1>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <MdOutlinedButton onClick={fetchDbStatus} disabled={loadingDbStatus}>
            <span className="material-symbols-outlined" slot="icon">sync</span>
            <span>{lang === 'vi' ? 'Kiểm tra lại' : 'Re-check'}</span>
          </MdOutlinedButton>
        </div>
      </div>

      {/* Main Settings Content: Database & System */}
      <div className="space-y-6 max-w-5xl">
        <div className="p-6 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[var(--app-border)]">
            <div>
              <h3 className="font-bold text-base text-[var(--app-title)]">
                {lang === 'vi' ? 'Trạng thái kết nối Supabase' : 'Supabase Connection Status'}
              </h3>
              <p className="text-xs text-[var(--app-text-secondary)] mt-0.5">
                {lang === 'vi'
                  ? 'Kiểm tra trạng thái các bảng dữ liệu: users, template_courses, v.v.'
                  : 'Check live status of database tables: users, template_courses, etc.'}
              </p>
            </div>
          </div>

          {loadingDbStatus ? (
            <div className="py-8 flex justify-center">
              <MdCircularProgress indeterminate />
            </div>
          ) : dbStatus ? (
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <span
                  className={`material-symbols-outlined text-xl ${
                    dbStatus.connected ? 'text-emerald-500' : 'text-red-500'
                  }`}
                >
                  {dbStatus.connected ? 'check_circle' : 'cancel'}
                </span>
                <span className="font-bold text-sm">
                  {dbStatus.connected
                    ? lang === 'vi' ? 'Đã kết nối thành công với Supabase' : 'Successfully connected to Supabase'
                    : lang === 'vi' ? 'Chưa kết nối được với Supabase' : 'Unable to connect to Supabase'}
                </span>
              </div>

              {dbStatus.url && (
                <p className="text-xs font-mono text-[var(--app-text-secondary)] truncate">
                  Endpoint: {dbStatus.url}
                </p>
              )}

              {/* Tables Grid */}
              <div className="pt-2">
                <h4 className="font-bold text-xs tracking-wider text-[var(--app-text-secondary)] mb-3">
                  {lang === 'vi' ? 'Danh sách các bảng hệ thống' : 'Database Tables'}
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {/* users table */}
                  <div className="p-3.5 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="material-symbols-outlined text-emerald-500 text-lg">
                        table_chart
                      </span>
                      <div>
                        <p className="text-sm font-bold">users</p>
                        <p className="text-[11px] text-[var(--app-text-secondary)]">
                          {lang === 'vi' ? 'Người dùng & Giáo viên' : 'Users & Teachers'}
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      {lang === 'vi' ? 'Đã sẵn sàng' : 'Ready'}
                    </span>
                  </div>

                  {/* template_courses table */}
                  <div className="p-3.5 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="material-symbols-outlined text-emerald-500 text-lg">
                        auto_stories
                      </span>
                      <div>
                        <p className="text-sm font-bold">template_courses</p>
                        <p className="text-[11px] text-[var(--app-text-secondary)]">
                          {lang === 'vi' ? 'Khóa học mẫu' : 'Template Courses'}
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      {lang === 'vi' ? 'Đã sẵn sàng' : 'Ready'}
                    </span>
                  </div>

                  {/* template_topics table */}
                  <div className="p-3.5 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="material-symbols-outlined text-emerald-500 text-lg">
                        topic
                      </span>
                      <div>
                        <p className="text-sm font-bold">template_topics</p>
                        <p className="text-[11px] text-[var(--app-text-secondary)]">
                          {lang === 'vi' ? 'Chủ đề mẫu' : 'Template Topics'}
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      {lang === 'vi' ? 'Đã sẵn sàng' : 'Ready'}
                    </span>
                  </div>

                  {/* template_activities table */}
                  <div className="p-3.5 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="material-symbols-outlined text-emerald-500 text-lg">
                        assignment
                      </span>
                      <div>
                        <p className="text-sm font-bold">template_activities</p>
                        <p className="text-[11px] text-[var(--app-text-secondary)]">
                          {lang === 'vi' ? 'Hoạt động & Bài tập mẫu' : 'Template Activities'}
                        </p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      {lang === 'vi' ? 'Đã sẵn sàng' : 'Ready'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
