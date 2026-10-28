'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdCircularProgress,
  MdTabs,
  MdPrimaryTab,
} from '@/components/md3';
import FullPageLoader from '@/components/FullPageLoader';
import MdContainedLoading from '@/components/md3/MdContainedLoading';
import AdminFlashcardManager from '@/components/flashcards/AdminFlashcardManager';

function AdminPageContent() {
  const { authStatus, loadingAuth, lang, t } = useApp();
  const searchParams = useSearchParams();
  const router = useRouter();
  const activeTab = searchParams.get('tab') || 'flashcards';

  function handleTabChange(tab: string) {
    router.replace(`/admin?tab=${tab}`);
  }

  const [dbStatus, setDbStatus] = useState<any>(null);
  const [loadingDbStatus, setLoadingDbStatus] = useState(false);

  useEffect(() => {
    if (authStatus.authenticated && authStatus.user?.role !== 'student') {
      fetchDbStatus();
    }
  }, [authStatus.authenticated, authStatus.user?.role]);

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
    return <MdContainedLoading label={lang === 'vi' ? 'Đang tải thông tin...' : 'Loading...'} fullPage />;
  }

  // Not authenticated
  if (!authStatus.authenticated) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-full bg-[var(--md-sys-color-primary-container)] flex items-center justify-center text-[var(--app-primary)] mb-4">
          <span className="material-symbols-outlined text-3xl">lock</span>
        </div>
        <h2 className="text-xl font-bold mb-2 text-[var(--app-title)]">{t.signInWithGoogle}</h2>
        <p className="text-sm text-[var(--app-text-secondary)] mb-6">
          {lang === 'vi'
            ? 'Vui lòng đăng nhập bằng tài khoản Google để truy cập Quản trị hệ thống.'
            : 'Please sign in with your Google account to access System Administration.'}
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

  // Authenticated but is a student (access denied)
  if (authStatus.user?.role === 'student') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-full bg-[var(--md-sys-color-primary-container)] flex items-center justify-center text-[var(--app-primary)] mb-4">
          <span className="material-symbols-outlined text-3xl">admin_panel_settings</span>
        </div>
        <h2 className="text-xl font-bold mb-2 text-[var(--app-title)]">{t.unauthorizedAdminTitle}</h2>
        <p className="text-sm text-[var(--app-text-secondary)] mb-6">
          {t.unauthorizedAdminDesc}
        </p>
        <a
          href="https://classroom.google.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center space-x-2 px-6 py-3 rounded-full font-bold text-sm bg-[var(--app-primary)] text-white dark:text-black shadow-md hover:opacity-95 transition-all no-underline"
        >
          <span className="material-symbols-outlined text-base">school</span>
          <span>{lang === 'vi' ? 'Quay lại Google Classroom' : 'Back to Google Classroom'}</span>
        </a>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 flex flex-col">
      {/* Unified Page Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--app-border)] mb-6 sm:mb-8">
        <div className="flex items-center space-x-2.5">
          <span className="material-symbols-outlined text-2xl sm:text-3xl text-[var(--app-primary)]">
            admin_panel_settings
          </span>
          <h1 className="md-typescale-headline-small sm:md-typescale-headline-medium font-bold text-[var(--app-title)]">
            {t.menuAdmin}
          </h1>
        </div>
        <div className="flex items-center space-x-3">
          {activeTab === 'system' && (
            <MdOutlinedButton onClick={fetchDbStatus} disabled={loadingDbStatus}>
              <span className="material-symbols-outlined" slot="icon">sync</span>
              <span>{lang === 'vi' ? 'Kiểm tra lại' : 'Re-check'}</span>
            </MdOutlinedButton>
          )}
        </div>
      </div>

      {/* Admin Tabs (MD3 Specification) */}
      <div className="w-full sm:w-auto mb-6">
        <MdTabs
          activeTabIndex={activeTab === 'flashcards' ? 0 : 1}
          onChange={(e: any) => {
            if (e.target.activeTabIndex === 0) handleTabChange('flashcards');
            else if (e.target.activeTabIndex === 1) handleTabChange('system');
          }}
        >
          <MdPrimaryTab onClick={() => handleTabChange('flashcards')}>
            <span className="material-symbols-outlined" slot="icon">
              style
            </span>
            {lang === 'vi' ? 'Quản lý Flashcards' : 'Flashcards Manager'}
          </MdPrimaryTab>

          <MdPrimaryTab onClick={() => handleTabChange('system')}>
            <span className="material-symbols-outlined" slot="icon">
              database
            </span>
            {lang === 'vi' ? 'Hệ thống & Cơ sở dữ liệu' : 'System & Database'}
          </MdPrimaryTab>
        </MdTabs>
      </div>

      {activeTab === 'flashcards' ? (
        <AdminFlashcardManager />
      ) : (
        /* Main Admin Content: Supabase & System Status */
        <div className="space-y-6 max-w-5xl">
        <div className="p-6 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-[var(--app-border)]">
            <h3 className="font-bold text-base text-[var(--app-title)]">
              {lang === 'vi' ? 'Trạng thái kết nối Supabase' : 'Supabase Connection Status'}
            </h3>
          </div>

          {loadingDbStatus ? (
            <FullPageLoader label={lang === 'vi' ? 'Đang kiểm tra kết nối Supabase...' : 'Checking database connection...'} />
          ) : dbStatus ? (
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <span
                  className={`material-symbols-outlined text-xl ${
                    dbStatus.connected ? 'text-[var(--app-primary)]' : 'text-red-500'
                  }`}
                >
                  {dbStatus.connected ? 'check_circle' : 'cancel'}
                </span>
                <span className="font-bold text-sm text-[var(--app-text-primary)]">
                  {dbStatus.connected
                    ? lang === 'vi'
                      ? 'Đã kết nối thành công với Supabase'
                      : 'Successfully connected to Supabase'
                    : lang === 'vi'
                    ? 'Chưa kết nối được với Supabase'
                    : 'Unable to connect to Supabase'}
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
                      <span className="material-symbols-outlined text-[var(--app-primary)] text-lg">
                        table_chart
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[var(--app-text-primary)]">users</p>
                        <p className="text-[11px] text-[var(--app-text-secondary)]">
                          {lang === 'vi' ? 'Người dùng & Giáo viên' : 'Users & Teachers'}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[var(--md-sys-color-surface-container-high)] border border-[var(--app-border)] text-[var(--app-text-primary)]">
                      {lang === 'vi' ? 'Đã sẵn sàng' : 'Ready'}
                    </span>
                  </div>

                  {/* template_classes table */}
                  <div className="p-3.5 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="material-symbols-outlined text-[var(--app-primary)] text-lg">
                        auto_stories
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[var(--app-text-primary)]">template_classes</p>
                        <p className="text-[11px] text-[var(--app-text-secondary)]">
                          {lang === 'vi' ? 'Lớp học mẫu' : 'Template Classes'}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[var(--md-sys-color-surface-container-high)] border border-[var(--app-border)] text-[var(--app-text-primary)]">
                      {lang === 'vi' ? 'Đã sẵn sàng' : 'Ready'}
                    </span>
                  </div>

                  {/* template_topics table */}
                  <div className="p-3.5 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="material-symbols-outlined text-[var(--app-primary)] text-lg">
                        topic
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[var(--app-text-primary)]">template_topics</p>
                        <p className="text-[11px] text-[var(--app-text-secondary)]">
                          {lang === 'vi' ? 'Chủ đề mẫu' : 'Template Topics'}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[var(--md-sys-color-surface-container-high)] border border-[var(--app-border)] text-[var(--app-text-primary)]">
                      {lang === 'vi' ? 'Đã sẵn sàng' : 'Ready'}
                    </span>
                  </div>

                  {/* template_activities table */}
                  <div className="p-3.5 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <span className="material-symbols-outlined text-[var(--app-primary)] text-lg">
                        assignment
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[var(--app-text-primary)]">template_activities</p>
                        <p className="text-[11px] text-[var(--app-text-secondary)]">
                          {lang === 'vi' ? 'Hoạt động & Bài tập mẫu' : 'Template Activities'}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[var(--md-sys-color-surface-container-high)] border border-[var(--app-border)] text-[var(--app-text-primary)]">
                      {lang === 'vi' ? 'Đã sẵn sàng' : 'Ready'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<FullPageLoader label="Đang tải trang quản trị..." />}>
      <AdminPageContent />
    </Suspense>
  );
}
