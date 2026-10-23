'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdTextButton,
  MdIconButton,
  MdDivider,
} from '@/components/md3';
import GoogleClassroomIcon from '@/components/GoogleClassroomIcon';

export interface ProfileUserData {
  id?: string;
  google_id?: string;
  name?: string;
  email?: string;
  avatar_url?: string;
  role?: string;
  is_active?: boolean;
  created_at?: string;
}

export interface ProfileCourseData {
  id: string;
  name: string;
  section?: string | null;
  descriptionHeading?: string | null;
  alternateLink?: string | null;
}

interface UserProfileViewProps {
  user: ProfileUserData;
  courses?: ProfileCourseData[];
  isOwner?: boolean;
}

export default function UserProfileView({ user, courses = [], isOwner = false }: UserProfileViewProps) {
  const { lang, isDark, showSnackbar } = useApp();
  const [activeTab, setActiveTab] = useState<'courses' | 'about'>('courses');
  const [copiedLink, setCopiedLink] = useState(false);

  const isTeacher = user.role === 'teacher' || user.role === 'admin' || !user.role;
  const roleLabel = user.role === 'admin'
    ? (lang === 'vi' ? 'Quản trị viên' : 'Administrator')
    : isTeacher
    ? (lang === 'vi' ? 'Giáo viên' : 'Teacher')
    : (lang === 'vi' ? 'Học viên' : 'Student');

  const joinedYear = user.created_at
    ? new Date(user.created_at).toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
        month: 'long',
        year: 'numeric',
      })
    : (lang === 'vi' ? 'Năm 2026' : 'Year 2026');

  function handleShareProfile() {
    const shareUrl = `${window.location.origin}/profile/${user.google_id || user.id || ''}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      showSnackbar(
        lang === 'vi' ? 'Đã sao chép liên kết hồ sơ vào khay nhớ tạm' : 'Profile link copied to clipboard',
        'success'
      );
      setTimeout(() => setCopiedLink(false), 2500);
    }
  }

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      {/* SOCIAL MEDIA COVER & PROFILE CARD */}
      <div className="rounded-3xl overflow-hidden border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-md md-elevation-1">
        {/* Cover Image Banner */}
        <div className="h-44 sm:h-56 relative bg-gradient-to-r from-[#ab2124] via-[#85181b] to-[#111827] flex items-end justify-between p-4 sm:p-6 overflow-hidden">
          {/* Subtle Decorative Pattern */}
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]" />
          
          <div className="relative z-10 flex items-center space-x-2 text-white/80 text-xs font-semibold tracking-wider uppercase">
            <span className="material-symbols-outlined text-base text-[#ffc000]">verified</span>
            <span>Vietnamese with Ryan • Profile</span>
          </div>

          <div className="relative z-10">
            <button
              type="button"
              onClick={handleShareProfile}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/20 hover:bg-white/30 text-white backdrop-blur-sm transition-all flex items-center space-x-1.5 shadow-sm cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">{copiedLink ? 'check' : 'share'}</span>
              <span>{copiedLink ? (lang === 'vi' ? 'Đã chép link' : 'Copied') : (lang === 'vi' ? 'Chia sẻ' : 'Share')}</span>
            </button>
          </div>
        </div>

        {/* Profile Info Header Bar (Overlapping Avatar) */}
        <div className="px-6 pb-6 pt-0 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-16 sm:-mt-20 mb-4">
            {/* Overlapping Big Avatar */}
            <div className="relative inline-block self-center sm:self-auto">
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.name || 'User'}
                  className="w-28 h-28 sm:w-36 sm:h-36 rounded-full object-cover ring-4 ring-[var(--app-card-bg)] shadow-xl bg-[var(--app-card-bg)]"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-[var(--app-primary)] text-white flex items-center justify-center font-bold text-4xl ring-4 ring-[var(--app-card-bg)] shadow-xl">
                  {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
              )}
              {/* Online / Active Indicator Dot */}
              <span
                className="absolute bottom-2 right-2 w-5 h-5 rounded-full bg-emerald-500 ring-3 ring-[var(--app-card-bg)]"
                title={lang === 'vi' ? 'Đang hoạt động' : 'Active'}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-center sm:justify-end space-x-2 flex-wrap gap-y-2">
              {user.email && (
                <MdOutlinedButton href={`mailto:${user.email}`}>
                  <span className="material-symbols-outlined text-base" slot="icon">mail</span>
                  <span>{lang === 'vi' ? 'Gửi email' : 'Send Email'}</span>
                </MdOutlinedButton>
              )}
              <Link href="/classes" className="no-underline">
                <MdFilledButton>
                  <span className="material-symbols-outlined text-base" slot="icon">school</span>
                  <span>{lang === 'vi' ? 'Xem lớp học' : 'View Classes'}</span>
                </MdFilledButton>
              </Link>
            </div>
          </div>

          {/* User Names & Bio */}
          <div className="space-y-2 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center space-y-1 sm:space-y-0 sm:space-x-3">
              <h1 className="md-typescale-headline-small sm:md-typescale-headline-medium font-bold text-[var(--app-title)]">
                {user.name || 'Người dùng'}
              </h1>
              <div className="flex items-center justify-center sm:justify-start space-x-2">
                <span className="inline-flex items-center space-x-1 px-3 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                  <span className="material-symbols-outlined text-sm">verified</span>
                  <span>{isTeacher ? (lang === 'vi' ? 'Giáo viên đã xác minh' : 'Verified Teacher') : (lang === 'vi' ? 'Học viên đã xác minh' : 'Verified Student')}</span>
                </span>
                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] border border-[var(--app-border)]">
                  <span>{roleLabel}</span>
                </span>
              </div>
            </div>

            {user.email && (
              <p className="text-sm text-[var(--app-text-secondary)] font-medium">
                {user.email}
              </p>
            )}

            <p className="text-sm text-[var(--app-text-primary)] max-w-2xl pt-1">
              {isTeacher
                ? (lang === 'vi'
                    ? 'Giáo viên Tiếng Việt tại Vietnamese with Ryan. Phụ trách các khoá học từ Tiền Bậc 1 đến Bậc 4 theo khung tham chiếu VSL.'
                    : 'Vietnamese Language Instructor at Vietnamese with Ryan. Handling courses from Pre-A1 to B2.')
                : (lang === 'vi'
                    ? 'Học viên đang theo học các khoá đào tạo Tiếng Việt tại Vietnamese with Ryan.'
                    : 'Student enrolled in Vietnamese language courses at Vietnamese with Ryan.')}
            </p>
          </div>

          {/* Social Stats Row */}
          <div className="mt-6 pt-5 border-t border-[var(--app-border)] grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div className="p-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
              <span className="text-xl sm:text-2xl font-bold text-[var(--app-title)] block">
                {courses.length}
              </span>
              <span className="text-xs text-[var(--app-text-secondary)] font-medium">
                {lang === 'vi' ? 'Khóa học' : 'Courses'}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
              <span className="text-xl sm:text-2xl font-bold text-[var(--app-title)] block">
                {roleLabel}
              </span>
              <span className="text-xs text-[var(--app-text-secondary)] font-medium">
                {lang === 'vi' ? 'Vai trò' : 'Role'}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
              <span className="text-xs sm:text-sm font-bold text-[var(--app-title)] block truncate mt-1">
                {joinedYear}
              </span>
              <span className="text-xs text-[var(--app-text-secondary)] font-medium">
                {lang === 'vi' ? 'Thành viên từ' : 'Member since'}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
              <span className="inline-flex items-center space-x-1.5 text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>{lang === 'vi' ? 'Hoạt động' : 'Active'}</span>
              </span>
              <span className="text-xs text-[var(--app-text-secondary)] font-medium block">
                {lang === 'vi' ? 'Trạng thái' : 'Status'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* TABS NAVIGATION */}
      <div className="flex items-center space-x-2 border-b border-[var(--app-border)] pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('courses')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
            activeTab === 'courses'
              ? 'bg-[var(--app-primary)] text-white shadow-xs'
              : 'text-[var(--app-text-primary)] hover:bg-[var(--md-sys-color-surface-container)]'
          }`}
        >
          <span className="material-symbols-outlined text-base">school</span>
          <span>{lang === 'vi' ? `Khóa học (${courses.length})` : `Courses (${courses.length})`}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('about')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
            activeTab === 'about'
              ? 'bg-[var(--app-primary)] text-white shadow-xs'
              : 'text-[var(--app-text-primary)] hover:bg-[var(--md-sys-color-surface-container)]'
          }`}
        >
          <span className="material-symbols-outlined text-base">info</span>
          <span>{lang === 'vi' ? 'Giới thiệu' : 'About'}</span>
        </button>
      </div>

      {/* TAB CONTENT: COURSES */}
      {activeTab === 'courses' && (
        <div className="space-y-4">
          {courses.length === 0 ? (
            <div className="py-14 px-6 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] text-center space-y-3">
              <span className="material-symbols-outlined text-5xl text-[var(--app-text-secondary)] opacity-40 block mx-auto">school</span>
              <h3 className="font-bold text-base text-[var(--app-title)]">
                {lang === 'vi' ? 'Chưa có khóa học nào được hiển thị' : 'No courses listed'}
              </h3>
              <p className="text-xs text-[var(--app-text-secondary)] max-w-sm mx-auto">
                {lang === 'vi'
                  ? 'Các khóa học do giáo viên phụ trách trên Google Classroom sẽ xuất hiện tại đây.'
                  : 'Courses managed by this teacher in Google Classroom will appear here.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {courses.map((course) => (
                <div
                  key={course.id}
                  className="rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  <div className="p-4 bg-gradient-to-r from-[#ab2124] to-[#85181b] text-white space-y-1 relative">
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-white/20 text-white inline-block">
                      {course.section || (lang === 'vi' ? 'Lớp học' : 'Class')}
                    </span>
                    <h3 className="font-bold text-base line-clamp-2">
                      {course.name}
                    </h3>
                    {course.descriptionHeading && (
                      <p className="text-xs text-white/80 line-clamp-1">{course.descriptionHeading}</p>
                    )}
                  </div>

                  <div className="p-4 flex items-center justify-between border-t border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)]">
                    <Link
                      href={`/classes?courseId=${course.id}`}
                      className="text-xs font-bold text-[var(--app-primary)] hover:underline flex items-center space-x-1"
                    >
                      <span>{lang === 'vi' ? 'Vào lớp' : 'Open Class'}</span>
                      <span className="material-symbols-outlined text-sm">arrow_forward</span>
                    </Link>

                    {course.alternateLink && (
                      <MdIconButton
                        href={course.alternateLink}
                        target="_blank"
                        title={lang === 'vi' ? 'Mở trong Google Classroom' : 'Open in Google Classroom'}
                      >
                        <GoogleClassroomIcon className="w-4 h-4" />
                      </MdIconButton>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: ABOUT */}
      {activeTab === 'about' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-6 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] space-y-4 shadow-xs">
            <h4 className="text-sm font-bold text-[var(--app-title)] flex items-center space-x-2">
              <span className="material-symbols-outlined text-base text-[var(--app-primary)]">badge</span>
              <span>{lang === 'vi' ? 'Thông tin tài khoản' : 'Account Details'}</span>
            </h4>
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
                <span className="text-[var(--app-text-secondary)] block font-medium">{lang === 'vi' ? 'Họ và tên' : 'Full Name'}</span>
                <span className="font-bold text-sm text-[var(--app-text-primary)]">{user.name || 'N/A'}</span>
              </div>
              <div className="p-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
                <span className="text-[var(--app-text-secondary)] block font-medium">{lang === 'vi' ? 'Địa chỉ Email' : 'Email Address'}</span>
                <span className="font-bold text-sm text-[var(--app-text-primary)] break-all">{user.email || 'N/A'}</span>
              </div>
              <div className="p-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
                <span className="text-[var(--app-text-secondary)] block font-medium">Google Account ID</span>
                <span className="font-mono font-semibold text-xs text-[var(--app-text-primary)] break-all">{user.google_id || 'N/A'}</span>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] space-y-4 shadow-xs">
            <h4 className="text-sm font-bold text-[var(--app-title)] flex items-center space-x-2">
              <span className="material-symbols-outlined text-base text-emerald-500">security</span>
              <span>{lang === 'vi' ? 'Xác thực & Bảo mật' : 'Verification & Security'}</span>
            </h4>
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] flex items-center space-x-3">
                <span className="material-symbols-outlined text-emerald-500 text-xl">check_circle</span>
                <div>
                  <div className="font-bold text-sm text-[var(--app-text-primary)]">
                    {lang === 'vi' ? 'Tài khoản Google đã liên kết' : 'Google Account Connected'}
                  </div>
                  <div className="text-[var(--app-text-secondary)]">
                    {lang === 'vi' ? 'Xác thực qua OAuth2 Google Workspace' : 'Authenticated via Google Workspace OAuth2'}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] flex items-center space-x-3">
                <span className="material-symbols-outlined text-blue-500 text-xl">database</span>
                <div>
                  <div className="font-bold text-sm text-[var(--app-text-primary)]">
                    {lang === 'vi' ? 'Hệ thống Quản lý Người dùng' : 'User Directory Record'}
                  </div>
                  <div className="text-[var(--app-text-secondary)]">
                    {lang === 'vi' ? 'Đã lưu trữ và đồng bộ trong bảng users' : 'Stored and synchronized in users table'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
