'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import FullPageLoader from '@/components/FullPageLoader';
import StudentActivityLogin from '@/components/auth/StudentActivityLogin';
import GoogleClassroomIcon from '@/components/GoogleClassroomIcon';
import { MdFilledButton, MdOutlinedButton } from '@/components/md3';

function AttendanceContent() {
  const searchParams = useSearchParams();
  const { authStatus, loadingAuth, lang, setLang, isDark, toggleTheme } = useApp();

  const classId = searchParams.get('classId') || searchParams.get('courseId');
  const activityId = searchParams.get('activityId') || searchParams.get('activity');

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const returnTo = `/attendance?classId=${encodeURIComponent(classId || '')}${
    activityId ? `&activityId=${encodeURIComponent(activityId)}` : ''
  }`;

  useEffect(() => {
    if (!authStatus.authenticated || !classId) {
      setLoading(false);
      return;
    }

    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/classroom/courses/${encodeURIComponent(classId!)}/attendance/student-view`);
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Không thể tải dữ liệu điểm danh');
        }
        setData(json);
      } catch (err: any) {
        console.error('Error fetching student attendance:', err);
        setError(err.message || 'Lỗi tải dữ liệu');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [authStatus.authenticated, classId]);

  if (loadingAuth || (authStatus.authenticated && loading)) {
    return <FullPageLoader label={lang === 'vi' ? 'Đang tải dữ liệu điểm danh...' : 'Loading attendance...'} />;
  }

  // If not logged in, show the student activity sign-in screen
  if (!authStatus.authenticated) {
    return (
      <StudentActivityLogin
        activityTitle={lang === 'vi' ? 'Điểm danh & Chuyên cần' : 'Attendance & Participation'}
        activityType="attendance"
        classId={classId}
        returnTo={returnTo}
      />
    );
  }

  if (!classId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <span className="material-symbols-outlined text-4xl text-[var(--app-title)] mb-3">error</span>
        <h2 className="text-lg font-bold text-[var(--app-title)]">
          {lang === 'vi' ? 'Thiếu thông tin lớp học' : 'Missing Course ID'}
        </h2>
        <p className="text-xs text-[var(--app-text-secondary)] mt-1 mb-4">
          {lang === 'vi'
            ? 'Vui lòng truy cập lại liên kết điểm danh từ Google Classroom.'
            : 'Please open this attendance link directly from Google Classroom.'}
        </p>
        <a
          href="https://classroom.google.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-full font-bold text-xs bg-[var(--app-primary)] text-white dark:text-black shadow-md no-underline"
        >
          <GoogleClassroomIcon className="w-4 h-4 shrink-0" />
          <span>{lang === 'vi' ? 'Mở Google Classroom' : 'Open Google Classroom'}</span>
        </a>
      </div>
    );
  }

  const classroomUrl = `https://classroom.google.com/c/${encodeURIComponent(classId)}`;
  const stats = data?.stats || {
    totalSessions: 0,
    completedSessions: 0,
    presentCount: 0,
    absentCount: 0,
    lateCount: 0,
    excusedCount: 0,
    attendanceRate: 100,
  };
  const tuition = data?.tuition || {
    hasTuition: false,
    isFree: false,
    tuitionPerSession: 0,
    currency: 'VND',
    chargedSessions: 0,
    totalAccrued: 0,
  };
  const sessions: any[] = data?.sessions || [];

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex-1 flex flex-col space-y-6">
      {/* 1. Header Bar with Back to Classroom */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--app-border)]">
        <div className="flex items-center space-x-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)] flex items-center justify-center shrink-0 shadow-xs">
            <span className="material-symbols-outlined text-2xl">fact_check</span>
          </div>
          <div className="min-w-0">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[var(--app-text-secondary)]">
              {data?.course?.name || (lang === 'vi' ? 'Lớp học' : 'Class')}
              {data?.course?.section ? ` • ${data.course.section}` : ''}
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--app-title)] truncate">
              {lang === 'vi' ? 'Điểm danh & Chuyên cần' : 'Attendance & Participation'}
            </h1>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2 shrink-0">
          {/* Back to Google Classroom Button */}
          <a
            href={classroomUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-full font-bold text-xs bg-[var(--app-primary)] text-white dark:text-black shadow-xs hover:opacity-95 transition-all no-underline"
            title="Quay lại Google Classroom"
          >
            <GoogleClassroomIcon className="w-4 h-4 shrink-0" />
            <span>{lang === 'vi' ? 'Quay lại Google Classroom' : 'Back to Google Classroom'}</span>
          </a>

          {/* Theme Switch */}
          <button
            type="button"
            onClick={toggleTheme}
            className="w-9 h-9 rounded-full flex items-center justify-center border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] hover:border-[var(--app-title)] transition-colors shrink-0"
            title={isDark ? 'Light mode' : 'Dark mode'}
          >
            <span className="material-symbols-outlined text-base">
              {isDark ? 'dark_mode' : 'light_mode'}
            </span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs sm:text-sm flex items-center space-x-2">
          <span className="material-symbols-outlined text-lg">error</span>
          <span>{error}</span>
        </div>
      ) : (
        <>
          {/* 2. Top Metric Cards (Attendance & Accrued Tuition) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Card 1: Attendance Rate */}
            <div className="p-5 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--app-text-secondary)] uppercase tracking-wider">
                  {lang === 'vi' ? 'Tỷ lệ chuyên cần' : 'Attendance Rate'}
                </span>
                <span className="w-8 h-8 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)] flex items-center justify-center">
                  <span className="material-symbols-outlined text-base">percent</span>
                </span>
              </div>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl sm:text-4xl font-extrabold text-[var(--app-title)]">
                  {stats.attendanceRate}%
                </span>
                <span className="text-xs font-semibold text-[var(--app-text-secondary)]">
                  ({stats.completedSessions} {lang === 'vi' ? 'buổi đã học' : 'sessions held'})
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[var(--md-sys-color-surface-container-highest)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--app-primary)] transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, stats.attendanceRate))}%` }}
                />
              </div>
            </div>

            {/* Card 2: Status Breakdown */}
            <div className="p-5 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--app-text-secondary)] uppercase tracking-wider">
                  {lang === 'vi' ? 'Phân loại buổi học' : 'Session Breakdown'}
                </span>
                <span className="w-8 h-8 rounded-full bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-primary)] flex items-center justify-center">
                  <span className="material-symbols-outlined text-base">pie_chart</span>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold flex items-center justify-between">
                  <span>{lang === 'vi' ? 'Có mặt' : 'Present'}</span>
                  <span className="text-sm font-black">{stats.presentCount}</span>
                </div>
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold flex items-center justify-between">
                  <span>{lang === 'vi' ? 'Đi trễ' : 'Late'}</span>
                  <span className="text-sm font-black">{stats.lateCount}</span>
                </div>
                <div className="p-2 rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-300 font-bold flex items-center justify-between">
                  <span>{lang === 'vi' ? 'Vắng mặt' : 'Absent'}</span>
                  <span className="text-sm font-black">{stats.absentCount}</span>
                </div>
                <div className="p-2 rounded-xl bg-blue-500/10 text-blue-700 dark:text-blue-300 font-bold flex items-center justify-between">
                  <span>{lang === 'vi' ? 'Có phép' : 'Excused'}</span>
                  <span className="text-sm font-black">{stats.excusedCount}</span>
                </div>
              </div>
            </div>

            {/* Card 3: Accrued Tuition (Học phí tích luỹ) */}
            <div className="p-5 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--app-text-secondary)] uppercase tracking-wider">
                  {lang === 'vi' ? 'Học phí tích luỹ' : 'Accrued Tuition'}
                </span>
                <span className="w-8 h-8 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)] flex items-center justify-center">
                  <span className="material-symbols-outlined text-base">payments</span>
                </span>
              </div>

              {tuition.hasTuition ? (
                tuition.isFree ? (
                  <div>
                    <span className="inline-block px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                      {lang === 'vi' ? 'Miễn phí học phí' : 'Tuition-Free'}
                    </span>
                    <p className="text-xs text-[var(--app-text-secondary)] mt-2">
                      {lang === 'vi'
                        ? 'Học sinh được áp dụng chính sách miễn học phí cho lớp học này.'
                        : 'Tuition-free policy is applied for this course.'}
                    </p>
                  </div>
                ) : (
                  <div>
                    <div className="text-2xl sm:text-3xl font-extrabold text-[var(--app-title)]">
                      {tuition.totalAccrued.toLocaleString()} {tuition.currency}
                    </div>
                    <div className="text-xs font-medium text-[var(--app-text-secondary)] mt-1">
                      {lang === 'vi'
                        ? `${tuition.chargedSessions} buổi tính phí × ${tuition.tuitionPerSession.toLocaleString()} ${tuition.currency}`
                        : `${tuition.chargedSessions} charged sessions × ${tuition.tuitionPerSession.toLocaleString()} ${tuition.currency}`}
                    </div>
                  </div>
                )
              ) : (
                <div>
                  <div className="text-sm font-bold text-[var(--app-text-primary)]">
                    {lang === 'vi' ? 'Không áp dụng học phí' : 'No Tuition Configured'}
                  </div>
                  <p className="text-xs text-[var(--app-text-secondary)] mt-1">
                    {lang === 'vi'
                      ? 'Lớp học hiện chưa thiết lập đơn giá học phí tích luỹ.'
                      : 'No per-session tuition has been set for this course.'}
                  </p>
                </div>
              )}

              <div className="text-[11px] font-semibold text-[var(--app-text-secondary)]">
                {lang === 'vi' ? 'Tổng số buổi học: ' : 'Total sessions: '}
                <span className="text-[var(--app-title)] font-bold">{stats.totalSessions}</span>
              </div>
            </div>
          </div>

          {/* 3. Detailed Session Attendance History */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-[var(--app-title)]">
                {lang === 'vi' ? 'Lịch sử các buổi học' : 'Session Attendance History'}
              </h2>
              <span className="text-xs font-bold text-[var(--app-text-secondary)]">
                {sessions.length} {lang === 'vi' ? 'buổi' : 'sessions'}
              </span>
            </div>

            {sessions.length === 0 ? (
              <div className="p-8 text-center text-xs font-bold text-[var(--app-text-primary)] border border-dashed border-[var(--app-border)] rounded-3xl">
                {lang === 'vi'
                  ? 'Chưa có buổi học nào được ghi nhận trong lớp này.'
                  : 'No attendance sessions recorded yet in this class.'}
              </div>
            ) : (
              <div className="space-y-2.5">
                {sessions.map((sess) => {
                  let statusBadge = {
                    bg: 'bg-zinc-500/10',
                    text: 'text-zinc-600 dark:text-zinc-400',
                    label: lang === 'vi' ? 'Chưa diễn ra' : 'Scheduled',
                    icon: 'schedule',
                  };

                  if (sess.studentStatus === 'PRESENT') {
                    statusBadge = {
                      bg: 'bg-emerald-500/15',
                      text: 'text-emerald-700 dark:text-emerald-300',
                      label: lang === 'vi' ? 'Có mặt' : 'Present',
                      icon: 'check_circle',
                    };
                  } else if (sess.studentStatus === 'LATE') {
                    statusBadge = {
                      bg: 'bg-amber-500/15',
                      text: 'text-amber-700 dark:text-amber-300',
                      label: lang === 'vi' ? 'Đi trễ' : 'Late',
                      icon: 'alarm',
                    };
                  } else if (sess.studentStatus === 'ABSENT') {
                    statusBadge = {
                      bg: 'bg-rose-500/15',
                      text: 'text-rose-700 dark:text-rose-300',
                      label: lang === 'vi' ? 'Vắng mặt' : 'Absent',
                      icon: 'cancel',
                    };
                  } else if (sess.studentStatus === 'EXCUSED') {
                    statusBadge = {
                      bg: 'bg-blue-500/15',
                      text: 'text-blue-700 dark:text-blue-300',
                      label: lang === 'vi' ? 'Có phép' : 'Excused',
                      icon: 'event_available',
                    };
                  }

                  return (
                    <div
                      key={sess.id}
                      className="p-4 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs hover:border-[var(--app-title)]/40 transition-colors"
                    >
                      <div className="flex items-start space-x-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[var(--md-sys-color-surface-container)] text-[var(--app-title)] flex items-center justify-center font-bold text-sm shrink-0">
                          #{sess.sessionNumber || '•'}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-sm text-[var(--app-text-primary)] truncate">
                            {sess.title || (lang === 'vi' ? `Buổi học #${sess.sessionNumber}` : `Session #${sess.sessionNumber}`)}
                          </h3>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--app-text-secondary)] mt-0.5 font-medium">
                            <span className="flex items-center space-x-1">
                              <span className="material-symbols-outlined text-xs">calendar_today</span>
                              <span>{sess.sessionDate}</span>
                            </span>
                            {sess.startTime && sess.endTime && (
                              <span className="flex items-center space-x-1">
                                <span className="material-symbols-outlined text-xs">schedule</span>
                                <span>{sess.startTime} - {sess.endTime}</span>
                              </span>
                            )}
                          </div>
                          {sess.notes && (
                            <p className="text-xs text-[var(--app-text-secondary)] mt-1 italic">
                              &ldquo;{sess.notes}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Right Status Pill & Tuition Tag */}
                      <div className="flex items-center space-x-2 self-start sm:self-auto shrink-0">
                        {tuition.hasTuition && !tuition.isFree && sess.charged && sess.status === 'COMPLETED' && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-primary)] border border-[var(--app-border)]">
                            +{tuition.tuitionPerSession.toLocaleString()} {tuition.currency}
                          </span>
                        )}

                        <span
                          className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-bold ${statusBadge.bg} ${statusBadge.text}`}
                        >
                          <span className="material-symbols-outlined text-sm">{statusBadge.icon}</span>
                          <span>{statusBadge.label}</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function AttendancePage() {
  return (
    <Suspense fallback={<FullPageLoader label="Đang tải dữ liệu điểm danh..." />}>
      <AttendanceContent />
    </Suspense>
  );
}
