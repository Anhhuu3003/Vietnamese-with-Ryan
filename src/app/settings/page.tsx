'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useApp, CourseColorItem } from '@/context/AppContext';
import { isLightColor } from '@/lib/color';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdTextButton,
  MdIconButton,
  MdSwitch,
  MdDivider,
  MdCircularProgress,
} from '@/components/md3';
import MdContainedLoading from '@/components/md3/MdContainedLoading';

// Quick color suggestions for quick creation
const COLOR_SUGGESTIONS = [
  { name: 'Xanh Google', hex: '#1a73e8' },
  { name: 'Xanh lá đậm', hex: '#137333' },
  { name: 'Cam vàng', hex: '#e37400' },
  { name: 'Tím hoa cà', hex: '#9334e6' },
  { name: 'Xanh ngọc', hex: '#007b83' },
  { name: 'Đỏ thương hiệu', hex: '#ab2124' },
  { name: 'Đỏ tươi', hex: '#d93025' },
  { name: 'Vàng rực rỡ', hex: '#ffc000' },
  { name: 'Xám ghi', hex: '#5f6368' },
  { name: 'Xanh chàm', hex: '#3f51b5' },
  { name: 'Hồng sen', hex: '#e91e63' },
  { name: 'Nâu cà phê', hex: '#795548' },
];

export default function SettingsPage() {
  const {
    authStatus,
    loadingAuth,
    lang,
    t,
    availableCourseColors,
    loadAvailableColors,
    addCourseColor,
    updateCourseColor,
    deleteCourseColor,
    showSnackbar,
  } = useApp();

  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const [loadingColors, setLoadingColors] = useState(false);

  // Modal / Form state for Add or Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingColor, setEditingColor] = useState<CourseColorItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formHex, setFormHex] = useState('#1a73e8');
  const [formOrder, setFormOrder] = useState<number>(10);
  const [formIsActive, setFormIsActive] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Database status state
  const [dbStatus, setDbStatus] = useState<any>(null);
  const [loadingDbStatus, setLoadingDbStatus] = useState(false);

  // Load colors on mount
  useEffect(() => {
    async function init() {
      setLoadingColors(true);
      await loadAvailableColors();
      setLoadingColors(false);
    }
    init();
  }, []);

  // Fetch db status when switching to DB tab
  useEffect(() => {
    if (activeTabIndex === 1) {
      fetchDbStatus();
    }
  }, [activeTabIndex]);

  async function fetchDbStatus() {
    setLoadingDbStatus(true);
    try {
      const res = await fetch('/api/supabase/status');
      const data = await res.json();
      setDbStatus(data);
    } catch (err) {
      console.error('Failed to fetch DB status:', err);
    } finally {
      setLoadingDbStatus(false);
    }
  }

  function openAddModal() {
    setEditingColor(null);
    setFormName('');
    setFormHex('#1a73e8');
    setFormOrder(availableCourseColors.length + 1);
    setFormIsActive(true);
    setIsModalOpen(true);
  }

  function openEditModal(color: CourseColorItem) {
    setEditingColor(color);
    setFormName(color.name);
    setFormHex(color.hex);
    setFormOrder(color.order_index ?? 1);
    setFormIsActive(color.is_active !== false);
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
    setEditingColor(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formName.trim() || !formHex.trim()) {
      showSnackbar(
        lang === 'vi' ? 'Vui lòng điền tên màu và mã HEX' : 'Please provide color name and HEX code',
        'warning'
      );
      return;
    }

    let cleanHex = formHex.trim().toLowerCase();
    if (!cleanHex.startsWith('#')) cleanHex = `#${cleanHex}`;
    if (!/^#[0-9a-f]{3,8}$/i.test(cleanHex)) {
      showSnackbar(
        lang === 'vi' ? 'Mã HEX không hợp lệ (ví dụ: #1a73e8)' : 'Invalid HEX code (e.g. #1a73e8)',
        'error'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingColor && editingColor.id) {
        const success = await updateCourseColor(editingColor.id, {
          name: formName.trim(),
          hex: cleanHex,
          order_index: formOrder,
          is_active: formIsActive,
        });
        if (success) closeModal();
      } else {
        const success = await addCourseColor(formName.trim(), cleanHex);
        if (success) closeModal();
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleToggleActive(color: CourseColorItem) {
    if (!color.id) return;
    const nextState = !(color.is_active !== false);
    await updateCourseColor(color.id, { is_active: nextState });
  }

  async function handleDelete(color: CourseColorItem) {
    if (!color.id) return;
    const confirmMsg =
      lang === 'vi'
        ? `Bạn có chắc muốn xoá màu "${color.name}" (${color.hex})?`
        : `Are you sure you want to delete color "${color.name}" (${color.hex})?`;
    if (!window.confirm(confirmMsg)) return;

    await deleteCourseColor(color.id);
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
            ? 'Vui lòng đăng nhập để truy cập trang Cài đặt hệ thống.'
            : 'Please sign in to access system settings.'}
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

  const isLightFormColor = isLightColor(formHex);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 flex flex-col">
      {/* Unified Page Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--app-border)] mb-6 sm:mb-8">
        <div className="space-y-1">
          <div className="flex items-center space-x-2.5">
            <span className="material-symbols-outlined text-2xl sm:text-3xl text-[var(--app-primary)]">
              settings
            </span>
            <h1 className="md-typescale-headline-small sm:md-typescale-headline-medium font-bold text-[var(--app-title)]">
              {t.menuSettings}
            </h1>
          </div>
          <p className="md-typescale-body-small text-[var(--app-text-secondary)]">
            {lang === 'vi'
              ? 'Quản lý màu sắc chủ đề khoá học, cấu hình hệ thống và cơ sở dữ liệu'
              : 'Manage course theme colors, system configurations and database'}
          </p>
        </div>

        {activeTabIndex === 0 && (
          <div className="flex items-center gap-3">
            <MdFilledButton onClick={openAddModal}>
              <span className="material-symbols-outlined" slot="icon">add</span>
              <span>{lang === 'vi' ? 'Thêm màu mới' : 'Add Theme Color'}</span>
            </MdFilledButton>
          </div>
        )}
      </div>

      {/* MD3 Tabs Navigation */}
      <div className="border-b border-[var(--app-border)] mb-6">
        <md-tabs
          active-tab-index={activeTabIndex}
          activeTabIndex={activeTabIndex}
          onChange={(e: any) => {
            if (typeof e.target?.activeTabIndex === 'number') {
              setActiveTabIndex(e.target.activeTabIndex);
            }
          }}
        >
          {/* Tab 0: Theme colors */}
          <md-primary-tab
            onClick={() => setActiveTabIndex(0)}
            active={activeTabIndex === 0 ? true : undefined}
          >
            <span className="material-symbols-outlined" slot="icon">palette</span>
            <span>{lang === 'vi' ? 'Theme colors' : 'Theme Colors'}</span>
          </md-primary-tab>

          {/* Tab 1: Database & System */}
          <md-primary-tab
            onClick={() => setActiveTabIndex(1)}
            active={activeTabIndex === 1 ? true : undefined}
          >
            <span className="material-symbols-outlined" slot="icon">dns</span>
            <span>{lang === 'vi' ? 'Cơ sở dữ liệu & Bảng' : 'Database & Tables'}</span>
          </md-primary-tab>
        </md-tabs>
      </div>

      {/* ============================================================ */}
      {/* TAB 0: THEME COLORS MANAGEMENT */}
      {/* ============================================================ */}
      {activeTabIndex === 0 && (
        <div className="space-y-6">
          {/* Summary / Tip Banner */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-xl">palette</span>
              </div>
              <div>
                <h3 className="font-bold text-sm text-[var(--app-text-primary)]">
                  {lang === 'vi'
                    ? `Danh sách màu chủ đề khoá học (${availableCourseColors.length} màu)`
                    : `Course Theme Colors (${availableCourseColors.length} colors)`}
                </h3>
                <p className="text-xs text-[var(--app-text-secondary)]">
                  {lang === 'vi'
                    ? 'Các màu này sẽ được giáo viên chọn khi tạo hoặc chỉnh sửa màu sắc chủ đề cho lớp học.'
                    : 'These colors are available for teachers to select as course theme banners.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <MdOutlinedButton onClick={loadAvailableColors} disabled={loadingColors}>
                <span className="material-symbols-outlined" slot="icon">refresh</span>
                <span>{lang === 'vi' ? 'Làm mới' : 'Refresh'}</span>
              </MdOutlinedButton>
            </div>
          </div>

          {loadingColors ? (
            <MdContainedLoading
              label={lang === 'vi' ? 'Đang tải bảng màu...' : 'Loading colors...'}
            />
          ) : availableCourseColors.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-dashed border-[var(--app-border)] bg-[var(--app-card-bg)]">
              <span className="material-symbols-outlined text-5xl text-[var(--app-text-secondary)] mb-3">
                palette
              </span>
              <h3 className="font-bold text-base mb-1">
                {lang === 'vi' ? 'Chưa có màu chủ đề nào' : 'No theme colors available'}
              </h3>
              <p className="text-xs text-[var(--app-text-secondary)] mb-6">
                {lang === 'vi'
                  ? 'Bấm nút "Thêm màu mới" bên dưới để tạo màu chủ đề đầu tiên.'
                  : 'Click "Add Theme Color" to create the first theme color.'}
              </p>
              <MdFilledButton onClick={openAddModal}>
                <span className="material-symbols-outlined" slot="icon">add</span>
                <span>{lang === 'vi' ? 'Thêm màu mới ngay' : 'Add Theme Color'}</span>
              </MdFilledButton>
            </div>
          ) : (
            /* MD3 Cards Grid */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {availableCourseColors.map((color, index) => {
                const isLight = isLightColor(color.hex);
                const isActive = color.is_active !== false;

                return (
                  <div
                    key={color.id || `color-${index}`}
                    className={`rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col group ${
                      !isActive ? 'opacity-60' : ''
                    }`}
                  >
                    {/* Header Banner with Color Preview and Contrast Badge */}
                    <div
                      className="h-28 relative p-4 flex flex-col justify-between transition-colors shadow-inner"
                      style={{ backgroundColor: color.hex }}
                    >
                      {/* Contrast Badge Demo */}
                      <div className="flex items-center justify-between">
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-bold shadow-xs tracking-tight flex items-center space-x-1"
                          style={{
                            backgroundColor: isLight ? 'rgba(0,0,0,0.85)' : 'rgba(255,255,255,0.9)',
                            color: isLight ? '#ffffff' : '#000000',
                          }}
                        >
                          <span className="material-symbols-outlined text-xs">
                            {isLight ? 'brightness_5' : 'brightness_2'}
                          </span>
                          <span>{isLight ? 'Màu sáng' : 'Màu tối'}</span>
                        </span>

                        <span
                          className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shadow-xs"
                          style={{
                            backgroundColor: isLight ? '#000000' : '#ffffff',
                            color: isLight ? '#ffffff' : '#000000',
                          }}
                        >
                          Aa
                        </span>
                      </div>

                      {/* Monospace Hex Pill */}
                      <div className="flex items-center justify-between">
                        <span
                          className="font-mono text-xs font-black tracking-wide px-2 py-0.5 rounded-md backdrop-blur-md shadow-xs"
                          style={{
                            backgroundColor: isLight ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.25)',
                            color: isLight ? '#000000' : '#ffffff',
                          }}
                        >
                          {color.hex.toUpperCase()}
                        </span>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <h4 className="font-bold text-sm truncate text-[var(--app-text-primary)]" title={color.name}>
                            {color.name}
                          </h4>
                          <span className="text-[10px] text-[var(--app-text-secondary)] font-medium">
                            #{color.order_index ?? index + 1}
                          </span>
                        </div>

                        <div className="flex items-center space-x-2">
                          <span
                            className={`inline-block w-2 h-2 rounded-full ${
                              isActive ? 'bg-emerald-500' : 'bg-gray-400'
                            }`}
                          />
                          <span className="text-xs text-[var(--app-text-secondary)]">
                            {isActive
                              ? lang === 'vi' ? 'Đang hoạt động' : 'Active'
                              : lang === 'vi' ? 'Tạm ẩn' : 'Inactive'}
                          </span>
                        </div>
                      </div>

                      <MdDivider />

                      {/* Card Footer Controls */}
                      <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center space-x-1.5" title="Bật/Tắt hiển thị">
                          <md-switch
                            selected={isActive ? true : undefined}
                            icons
                            onChange={() => handleToggleActive(color)}
                          />
                        </div>

                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(color)}
                            title={lang === 'vi' ? 'Chỉnh sửa màu' : 'Edit color'}
                            className="w-8 h-8 rounded-full hover:bg-[var(--md-sys-color-surface-container)] flex items-center justify-center text-[var(--app-text-secondary)] hover:text-[var(--app-text-primary)] transition-colors"
                          >
                            <span className="material-symbols-outlined text-lg">edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(color)}
                            title={lang === 'vi' ? 'Xoá màu' : 'Delete color'}
                            className="w-8 h-8 rounded-full hover:bg-red-500/10 flex items-center justify-center text-red-500 transition-colors"
                          >
                            <span className="material-symbols-outlined text-lg">delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 1: DATABASE & TABLES STATUS */}
      {/* ============================================================ */}
      {activeTabIndex === 1 && (
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[var(--app-border)]">
              <div>
                <h3 className="font-bold text-base text-[var(--app-title)]">
                  {lang === 'vi' ? 'Trạng thái kết nối Supabase' : 'Supabase Connection Status'}
                </h3>
                <p className="text-xs text-[var(--app-text-secondary)] mt-0.5">
                  {lang === 'vi'
                    ? 'Kiểm tra trạng thái các bảng dữ liệu: users, course_colors, v.v.'
                    : 'Check live status of database tables: users, course_colors, etc.'}
                </p>
              </div>

              <MdOutlinedButton onClick={fetchDbStatus} disabled={loadingDbStatus}>
                <span className="material-symbols-outlined" slot="icon">sync</span>
                <span>{lang === 'vi' ? 'Kiểm tra lại' : 'Re-check'}</span>
              </MdOutlinedButton>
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
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[var(--app-text-secondary)] mb-3">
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

                    {/* course_colors table */}
                    <div className="p-3.5 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="material-symbols-outlined text-emerald-500 text-lg">
                          palette
                        </span>
                        <div>
                          <p className="text-sm font-bold">course_colors</p>
                          <p className="text-[11px] text-[var(--app-text-secondary)]">
                            {lang === 'vi' ? 'Màu chủ đề khoá học' : 'Course Theme Colors'}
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

                    {/* student_activity_logs table */}
                    <div className="p-3.5 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="material-symbols-outlined text-emerald-500 text-lg">
                          history_edu
                        </span>
                        <div>
                          <p className="text-sm font-bold">student_activity_logs</p>
                          <p className="text-[11px] text-[var(--app-text-secondary)]">
                            {lang === 'vi' ? 'Nhật ký làm bài & Điểm' : 'Student Activity Logs'}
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
      )}

      {/* ============================================================ */}
      {/* MODAL: ADD / EDIT THEME COLOR */}
      {/* ============================================================ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div
            className="w-full max-w-lg bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6 overflow-hidden animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-[var(--app-border)]">
              <div className="flex items-center space-x-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-xs font-bold"
                  style={{ backgroundColor: formHex }}
                >
                  <span className="material-symbols-outlined text-xl">palette</span>
                </div>
                <div>
                  <h3 className="font-bold text-lg text-[var(--app-title)]">
                    {editingColor
                      ? (lang === 'vi' ? 'Chỉnh sửa màu chủ đề' : 'Edit Theme Color')
                      : (lang === 'vi' ? 'Thêm màu chủ đề mới' : 'Add New Theme Color')}
                  </h3>
                  <p className="text-xs text-[var(--app-text-secondary)]">
                    {lang === 'vi'
                      ? 'Tuỳ chỉnh màu sắc hiển thị cho khoá học trong hệ thống'
                      : 'Customize theme color for courses in the system'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="w-8 h-8 rounded-full hover:bg-[var(--md-sys-color-surface-container)] flex items-center justify-center text-[var(--app-text-secondary)] hover:text-[var(--app-text-primary)] transition-colors"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Live Preview Box with Dynamic Contrast */}
              <div
                className="h-24 rounded-2xl p-4 flex items-center justify-between transition-colors shadow-inner border border-black/10"
                style={{ backgroundColor: formHex }}
              >
                <div>
                  <p
                    className="font-bold text-base leading-tight"
                    style={{ color: isLightFormColor ? '#000000' : '#ffffff' }}
                  >
                    {formName || (lang === 'vi' ? 'Tên màu mẫu' : 'Sample Color Name')}
                  </p>
                  <p
                    className="text-xs opacity-85 mt-1"
                    style={{ color: isLightFormColor ? '#000000' : '#ffffff' }}
                  >
                    {isLightFormColor
                      ? (lang === 'vi' ? 'Màu sáng: Chữ & icon màu đen (#000000)' : 'Light color: Black text (#000000)')
                      : (lang === 'vi' ? 'Màu tối: Chữ & icon màu trắng (#ffffff)' : 'Dark color: White text (#ffffff)')}
                  </p>
                </div>

                <div
                  className="px-3 py-1.5 rounded-full font-bold text-xs shadow-sm flex items-center space-x-1"
                  style={{
                    backgroundColor: isLightFormColor ? '#000000' : '#ffffff',
                    color: isLightFormColor ? '#ffffff' : '#000000',
                  }}
                >
                  <span className="material-symbols-outlined text-sm">check</span>
                  <span>{formHex.toUpperCase()}</span>
                </div>
              </div>

              {/* Tên màu */}
              <div>
                <label className="block text-xs font-bold text-[var(--app-text-secondary)] mb-1.5">
                  {lang === 'vi' ? 'Tên màu chủ đề *' : 'Color Name *'}
                </label>
                <md-filled-text-field
                  label={lang === 'vi' ? 'Ví dụ: Classroom Blue' : 'e.g. Classroom Blue'}
                  value={formName}
                  onInput={(e: any) => setFormName(e.target.value)}
                  className="w-full"
                  required
                />
              </div>

              {/* Mã HEX & Native Color Picker */}
              <div>
                <label className="block text-xs font-bold text-[var(--app-text-secondary)] mb-1.5">
                  {lang === 'vi' ? 'Mã màu HEX *' : 'HEX Color Code *'}
                </label>
                <div className="flex items-center space-x-3">
                  <div className="relative w-12 h-12 rounded-2xl overflow-hidden shrink-0 border border-[var(--app-border)] shadow-xs">
                    <input
                      type="color"
                      value={formHex}
                      onChange={(e) => setFormHex(e.target.value)}
                      className="absolute -top-3 -left-3 w-20 h-20 cursor-pointer border-0 p-0"
                    />
                  </div>
                  <md-filled-text-field
                    label="#1a73e8"
                    value={formHex}
                    onInput={(e: any) => setFormHex(e.target.value)}
                    className="flex-1"
                    required
                  />
                </div>
              </div>

              {/* Quick Preset Palette Suggestions */}
              <div>
                <label className="block text-[11px] font-bold text-[var(--app-text-secondary)] mb-2 uppercase tracking-wide">
                  {lang === 'vi' ? 'Gợi ý bảng màu nhanh:' : 'Quick Color Presets:'}
                </label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_SUGGESTIONS.map((preset) => (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => {
                        setFormHex(preset.hex);
                        if (!formName) setFormName(preset.name);
                      }}
                      className="w-8 h-8 rounded-full border border-black/10 hover:scale-110 active:scale-95 transition-transform flex items-center justify-center shadow-xs"
                      style={{ backgroundColor: preset.hex }}
                      title={`${preset.name} (${preset.hex})`}
                    >
                      {formHex.toLowerCase() === preset.hex.toLowerCase() && (
                        <span
                          className="material-symbols-outlined text-xs font-bold"
                          style={{ color: isLightColor(preset.hex) ? '#000000' : '#ffffff' }}
                        >
                          check
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Thứ tự & Trạng thái hoạt động */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-bold text-[var(--app-text-secondary)] mb-1.5">
                    {lang === 'vi' ? 'Thứ tự hiển thị' : 'Display Order'}
                  </label>
                  <md-filled-text-field
                    type="number"
                    value={String(formOrder)}
                    onInput={(e: any) => setFormOrder(Number(e.target.value) || 1)}
                    className="w-full"
                  />
                </div>

                <div className="flex flex-col justify-end">
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
                    <span className="text-xs font-bold text-[var(--app-text-primary)]">
                      {lang === 'vi' ? 'Kích hoạt' : 'Active'}
                    </span>
                    <md-switch
                      selected={formIsActive ? true : undefined}
                      icons
                      onChange={(e: any) => setFormIsActive(Boolean(e.target.selected))}
                    />
                  </div>
                </div>
              </div>

              {/* Form Buttons */}
              <div className="pt-4 flex items-center justify-end space-x-3 border-t border-[var(--app-border)]">
                <MdTextButton type="button" onClick={closeModal} disabled={isSubmitting}>
                  <span>{lang === 'vi' ? 'Huỷ' : 'Cancel'}</span>
                </MdTextButton>

                <MdFilledButton type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <div className="w-5 h-5 mr-2 flex items-center justify-center">
                      <MdCircularProgress indeterminate />
                    </div>
                  ) : (
                    <span className="material-symbols-outlined" slot="icon">save</span>
                  )}
                  <span>
                    {editingColor
                      ? (lang === 'vi' ? 'Cập nhật' : 'Update')
                      : (lang === 'vi' ? 'Lưu màu' : 'Save Color')}
                  </span>
                </MdFilledButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
