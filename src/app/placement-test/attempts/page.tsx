'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { PlacementTestSession } from '@/lib/quiz-db';
import AttemptDetailModal from '@/components/quiz/AttemptDetailModal';
import FullPageLoader from '@/components/FullPageLoader';
import { formatDateTime } from '@/lib/date-format';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdIconButton,
  MdFilledTextField,
  MdFilledSelect,
  MdSelectOption,
} from '@/components/md3';

export default function PlacementTestAttemptsPage() {
  const { authStatus, loadingAuth, showSnackbar, t, lang } = useApp();

  const [attempts, setAttempts] = useState<PlacementTestSession[]>([]);
  const [loadingAttempts, setLoadingAttempts] = useState(true);
  const [filterLevel, setFilterLevel] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAttempt, setSelectedAttempt] = useState<PlacementTestSession | null>(null);

  useEffect(() => {
    loadAttempts();
  }, [filterLevel, filterStatus, searchQuery]);

  async function loadAttempts() {
    try {
      setLoadingAttempts(true);
      const params = new URLSearchParams();
      if (filterLevel !== 'ALL') params.set('level', filterLevel);
      if (filterStatus !== 'ALL') params.set('status', filterStatus);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const res = await fetch(`/api/placement-test?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setAttempts(data.attempts || []);
      }
    } catch (err) {
      console.error('Error loading attempts:', err);
    } finally {
      setLoadingAttempts(false);
    }
  }

  function handleCopyTakerLink() {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const link = `${origin}/placement-test`;
    navigator.clipboard.writeText(link);
    showSnackbar(
      lang === 'vi'
        ? 'Đã sao chép link làm bài kiểm tra cho học sinh (/placement-test)!'
        : 'Copied test link for students (/placement-test)!',
      'success'
    );
  }

  async function handleDeleteAttempt(id: string, studentName?: string | null) {
    const defaultStudent = lang === 'vi' ? 'Học sinh' : 'Student';
    const confirmed = window.confirm(
      lang === 'vi'
        ? `Bạn có chắc chắn muốn xóa lượt làm bài của "${studentName || defaultStudent}" không? Hành động này không thể hoàn tác.`
        : `Are you sure you want to delete the attempt for "${studentName || defaultStudent}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    const previousAttempts = [...attempts];
    // Optimistic UI update
    setAttempts((prev) => prev.filter((a) => a.id !== id));
    if (selectedAttempt?.id === id) {
      setSelectedAttempt(null);
    }

    try {
      const res = await fetch(`/api/placement-test?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || (lang === 'vi' ? 'Xóa bài làm thất bại' : 'Failed to delete attempt'));
      }
      showSnackbar(
        lang === 'vi' ? 'Đã xóa lượt làm bài thành công!' : 'Deleted attempt successfully!',
        'success'
      );
    } catch (err: any) {
      console.error('Error deleting attempt:', err);
      // Rollback on error
      setAttempts(previousAttempts);
      showSnackbar(
        `${lang === 'vi' ? 'Lỗi khi xóa lượt làm bài: ' : 'Error deleting attempt: '}${err.message}`,
        'error'
      );
    }
  }

  if (loadingAuth || loadingAttempts) {
    return (
      <FullPageLoader
        label={lang === 'vi' ? 'Đang tải danh sách bài làm...' : 'Loading test attempts...'}
      />
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 flex flex-col">
      {/* Unified Page Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--app-border)] mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--app-title)] flex items-center space-x-2.5">
            <span className="material-symbols-outlined text-3xl text-[var(--app-primary)]">
              quiz
            </span>
            <span>
              {t.menuPlacementTest} - {lang === 'vi' ? 'Danh sách bài làm (Attempts)' : 'Test Attempts'}
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] mt-1 font-medium">
            {lang === 'vi'
              ? 'Theo dõi kết quả đánh giá năng lực EduCAT IRT của toàn bộ học sinh'
              : 'Track EduCAT IRT adaptive proficiency assessment results for all students'}
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <MdOutlinedButton
            onClick={handleCopyTakerLink}
            title={
              lang === 'vi'
                ? 'Sao chép đường dẫn làm bài cho học sinh (/placement-test)'
                : 'Copy test link for students (/placement-test)'
            }
          >
            <span className="material-symbols-outlined" slot="icon">link</span>
            {lang === 'vi' ? 'Sao chép link làm bài' : 'Copy test link'}
          </MdOutlinedButton>

          <Link href="/placement-test" className="no-underline">
            <MdFilledButton>
              <span className="material-symbols-outlined" slot="icon">play_arrow</span>
              {lang === 'vi' ? 'Làm bài test' : 'Take test'}
            </MdFilledButton>
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] flex flex-wrap items-center gap-3 mb-6 shadow-2xs">
        <div className="flex-1 min-w-[220px]">
          <MdFilledTextField
            label={lang === 'vi' ? 'Tìm kiếm theo tên học sinh...' : 'Search by student name...'}
            value={searchQuery}
            onInput={(e: any) => setSearchQuery(e.target.value)}
            style={{ width: '100%' }}
          />
        </div>

        <div className="min-w-[170px]">
          <MdFilledSelect
            label={lang === 'vi' ? 'Trình độ' : 'Level'}
            value={filterLevel}
            onChange={(e: any) => setFilterLevel(e.target.value)}
            style={{ width: '100%' }}
          >
            <MdSelectOption value="ALL">
              <div slot="headline">{lang === 'vi' ? 'Mọi trình độ (A1 - C2)' : 'All levels (A1 - C2)'}</div>
            </MdSelectOption>
            {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
              <MdSelectOption key={lvl} value={lvl}>
                <div slot="headline">{lang === 'vi' ? `Bậc ${lvl}` : `Level ${lvl}`}</div>
              </MdSelectOption>
            ))}
          </MdFilledSelect>
        </div>

        <div className="min-w-[170px]">
          <MdFilledSelect
            label={lang === 'vi' ? 'Trạng thái' : 'Status'}
            value={filterStatus}
            onChange={(e: any) => setFilterStatus(e.target.value)}
            style={{ width: '100%' }}
          >
            <MdSelectOption value="ALL">
              <div slot="headline">{lang === 'vi' ? 'Mọi trạng thái' : 'All statuses'}</div>
            </MdSelectOption>
            <MdSelectOption value="completed">
              <div slot="headline">{lang === 'vi' ? 'Đã hoàn thành' : 'Completed'}</div>
            </MdSelectOption>
            <MdSelectOption value="in_progress">
              <div slot="headline">{lang === 'vi' ? 'Đang làm bài' : 'In progress'}</div>
            </MdSelectOption>
          </MdFilledSelect>
        </div>
      </div>

      {/* Attempts Table / Cards */}
      {attempts.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] space-y-3">
          <span className="material-symbols-outlined text-5xl text-[var(--app-primary)]">
            assignment_late
          </span>
          <p className="text-sm font-bold text-[var(--app-text-primary)]">
            {lang === 'vi' ? 'Chưa có lượt làm bài nào phù hợp.' : 'No matching test attempts found.'}
          </p>
          <p className="text-xs text-[var(--app-text-secondary)]">
            {lang === 'vi'
              ? 'Chia sẻ link `/placement-test` cho học sinh hoặc nhấn "Làm bài test" để tạo lượt kiểm tra mới.'
              : 'Share the `/placement-test` link with students or click "Take test" to start a new assessment.'}
          </p>
        </div>
      ) : (
        <div className="border border-[var(--app-border)] rounded-2xl bg-[var(--app-card-bg)] overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--md-sys-color-surface-container)] border-b border-[var(--app-border)]">
                <tr>
                  <th className="p-4 font-bold text-[var(--app-text-primary)]">
                    {lang === 'vi' ? 'Học sinh' : 'Student'}
                  </th>
                  <th className="p-4 font-bold text-[var(--app-text-primary)]">
                    {lang === 'vi' ? 'Trình độ CEFR' : 'CEFR Level'}
                  </th>
                  <th className="p-4 font-bold text-[var(--app-text-primary)]">
                    {lang === 'vi' ? 'Năng lực (θ)' : 'Ability (θ)'}
                  </th>
                  <th className="p-4 font-bold text-[var(--app-text-primary)]">
                    {lang === 'vi' ? 'Số câu đúng' : 'Score'}
                  </th>
                  <th className="p-4 font-bold text-[var(--app-text-primary)]">
                    {lang === 'vi' ? 'Thời gian' : 'Date'}
                  </th>
                  <th className="p-4 font-bold text-[var(--app-text-primary)]">
                    {lang === 'vi' ? 'Trạng thái' : 'Status'}
                  </th>
                  <th className="p-4 text-right font-bold text-[var(--app-text-primary)]">
                    {lang === 'vi' ? 'Hành động' : 'Actions'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--app-border)]">
                {attempts.map((att) => {
                  const isDone = att.status === 'completed';
                  return (
                    <tr
                      key={att.id}
                      className="hover:bg-[var(--md-sys-color-surface-container-low)] transition-colors"
                    >
                      <td className="p-4">
                        <div className="font-bold text-[var(--app-title)]">
                          {att.student_name || (lang === 'vi' ? 'Học sinh' : 'Student')}
                        </div>
                        <div className="text-[11px] text-[var(--app-text-secondary)] truncate max-w-[200px]">
                          {att.student_email || (lang === 'vi' ? 'Khách vãng lai' : 'Guest student')}
                        </div>
                      </td>

                      <td className="p-4">
                        <span className="px-3 py-1 rounded-full text-[11px] font-black bg-[var(--app-primary)] text-white dark:text-black shadow-2xs">
                          {att.estimated_level || 'B1'}
                        </span>
                      </td>

                      <td className="p-4 font-bold text-[var(--app-text-primary)]">
                        {Number(att.current_theta).toFixed(2)}
                      </td>

                      <td className="p-4 font-semibold text-[var(--app-text-primary)]">
                        <strong className="text-[var(--app-title)]">{att.score}</strong> /{' '}
                        {att.questions_administered?.length || 0} {lang === 'vi' ? 'câu' : 'questions'}
                      </td>

                      <td className="p-4 text-[var(--app-text-secondary)] font-medium">
                        {att.created_at ? formatDateTime(att.created_at) : 'N/A'}
                      </td>

                      <td className="p-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isDone
                              ? 'bg-green-500/10 text-green-700 dark:text-green-300'
                              : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {isDone
                            ? lang === 'vi'
                              ? 'Hoàn thành'
                              : 'Completed'
                            : lang === 'vi'
                            ? 'Đang làm'
                            : 'In progress'}
                        </span>
                      </td>

                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end space-x-1">
                          <MdOutlinedButton
                            onClick={() => setSelectedAttempt(att)}
                          >
                            {lang === 'vi' ? 'Chi tiết' : 'Details'}
                          </MdOutlinedButton>
                          <MdIconButton
                            onClick={() => handleDeleteAttempt(att.id, att.student_name)}
                            title={lang === 'vi' ? 'Xóa lượt làm bài này' : 'Delete this attempt'}
                          >
                            <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
                              delete
                            </span>
                          </MdIconButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Attempt Detail Modal */}
      {selectedAttempt && (
        <AttemptDetailModal
          isOpen={Boolean(selectedAttempt)}
          onClose={() => setSelectedAttempt(null)}
          session={selectedAttempt}
          onDelete={(id) => handleDeleteAttempt(id, selectedAttempt.student_name)}
        />
      )}
    </div>
  );
}
