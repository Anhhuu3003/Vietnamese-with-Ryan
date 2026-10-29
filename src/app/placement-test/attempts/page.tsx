'use client';

import React, { useState, useEffect } from 'react';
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
  MdAssistChip,
  MdDialog,
  MdTextButton,
} from '@/components/md3';

export default function PlacementTestAttemptsPage() {
  const { authStatus, loadingAuth, showSnackbar, t, lang } = useApp();

  const [attempts, setAttempts] = useState<PlacementTestSession[]>([]);
  const [loadingAttempts, setLoadingAttempts] = useState(true);
  const [filterLevel, setFilterLevel] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAttempt, setSelectedAttempt] = useState<PlacementTestSession | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; studentName?: string | null } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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

  function handlePromptDelete(id: string, studentName?: string | null) {
    setDeleteTarget({ id, studentName });
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const { id } = deleteTarget;
    setIsDeleting(true);

    const previousAttempts = [...attempts];
    // Optimistic UI update
    setAttempts((prev) => prev.filter((a) => a.id !== id));
    if (selectedAttempt?.id === id) {
      setSelectedAttempt(null);
    }
    setDeleteTarget(null);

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
    } finally {
      setIsDeleting(false);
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
      <div className="pb-6 border-b border-[var(--app-border)] mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--app-title)] flex items-center space-x-2.5">
          <span className="material-symbols-outlined text-3xl text-[var(--app-primary)]">
            quiz
          </span>
          <span>
            {lang === 'vi' ? 'BKT trình độ' : 'Placement Test'}
          </span>
        </h1>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] flex flex-wrap items-center gap-3 mb-6 shadow-2xs">
        <div className="w-full sm:w-64">
          <MdFilledTextField
            label={lang === 'vi' ? 'Tìm theo tên học sinh...' : 'Search student name...'}
            value={searchQuery}
            onInput={(e: any) => setSearchQuery(e.target.value)}
            style={{ width: '100%' }}
          />
        </div>

        <div className="min-w-[150px]">
          <MdFilledSelect
            label={lang === 'vi' ? 'Trình độ' : 'Level'}
            value={filterLevel}
            onChange={(e: any) => setFilterLevel(e.target.value)}
            style={{ width: '100%' }}
          >
            <MdSelectOption value="ALL">
              <div slot="headline">{lang === 'vi' ? 'Mọi trình độ (Pre A1 - C2)' : 'All levels (Pre A1 - C2)'}</div>
            </MdSelectOption>
            {['Pre A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
              <MdSelectOption key={lvl} value={lvl}>
                <div slot="headline">{lang === 'vi' ? `Bậc ${lvl}` : `Level ${lvl}`}</div>
              </MdSelectOption>
            ))}
          </MdFilledSelect>
        </div>

        <div className="min-w-[160px]">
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

        <div className="w-full sm:w-auto sm:ml-auto">
          <MdOutlinedButton
            onClick={handleCopyTakerLink}
            title={
              lang === 'vi'
                ? 'Sao chép đường dẫn làm bài cho học sinh (/placement-test)'
                : 'Copy test link for students (/placement-test)'
            }
          >
            <span className="material-symbols-outlined" slot="icon">link</span>
            {lang === 'vi' ? 'Sao chép đường dẫn làm bài' : 'Copy test link'}
          </MdOutlinedButton>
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
              ? 'Nhấn "Sao chép đường dẫn làm bài" để gửi đường dẫn cho học sinh tham gia kiểm tra.'
              : 'Click "Copy test link" to share the assessment link with students.'}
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
                        <MdAssistChip
                          className="md-chip-level pointer-events-none cursor-default select-none"
                          label={att.estimated_level || 'B1'}
                        >
                          <span className="material-symbols-outlined" slot="icon">signal_cellular_alt</span>
                        </MdAssistChip>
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
                        <MdAssistChip
                          className="md-chip-meta pointer-events-none cursor-default select-none"
                          label={
                            isDone
                              ? lang === 'vi'
                                ? 'Hoàn thành'
                                : 'Completed'
                              : lang === 'vi'
                              ? 'Đang làm'
                              : 'In progress'
                          }
                        >
                          <span className="material-symbols-outlined" slot="icon">
                            {isDone ? 'check_circle' : 'pending'}
                          </span>
                        </MdAssistChip>
                      </td>

                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end space-x-1">
                          <MdOutlinedButton
                            onClick={() => setSelectedAttempt(att)}
                          >
                            {lang === 'vi' ? 'Chi tiết' : 'Details'}
                          </MdOutlinedButton>
                          <MdIconButton
                            onClick={() => handlePromptDelete(att.id, att.student_name)}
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
          onDelete={(id) => handlePromptDelete(id, selectedAttempt.student_name)}
        />
      )}

      {/* MD3 Confirmation Dialog for Deleting Attempt */}
      {deleteTarget && (
        <MdDialog
          open={Boolean(deleteTarget)}
          onClose={() => !isDeleting && setDeleteTarget(null)}
          maxWidth="max-w-md"
          zIndex={150}
        >
          <div slot="headline" className="flex items-center space-x-3 text-[var(--app-title)]">
            <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">delete_forever</span>
            </div>
            <span className="font-bold text-lg">
              {lang === 'vi' ? 'Xác nhận xóa bài làm' : 'Confirm Delete Attempt'}
            </span>
          </div>

          <div slot="content" className="py-2 text-[var(--app-text-primary)]">
            <p className="text-sm leading-relaxed">
              {lang === 'vi' ? (
                <>
                  Bạn có chắc chắn muốn xóa lượt làm bài của{' '}
                  <strong className="text-[var(--app-title)]">
                    &ldquo;{deleteTarget.studentName || 'Học sinh'}&rdquo;
                  </strong>
                  ? Hành động này sẽ xóa vĩnh viễn kết quả đánh giá và không thể hoàn tác.
                </>
              ) : (
                <>
                  Are you sure you want to delete the attempt for{' '}
                  <strong className="text-[var(--app-title)]">
                    &ldquo;{deleteTarget.studentName || 'Student'}&rdquo;
                  </strong>
                  ? This action will permanently remove the test result and cannot be undone.
                </>
              )}
            </p>
          </div>

          <div slot="actions" className="flex items-center space-x-2 pt-2">
            <MdTextButton
              onClick={() => setDeleteTarget(null)}
              disabled={isDeleting}
            >
              {lang === 'vi' ? 'Hủy' : 'Cancel'}
            </MdTextButton>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="px-5 py-2.5 rounded-full font-bold text-sm bg-red-600 hover:bg-red-700 active:scale-95 text-white transition-all shadow-sm disabled:opacity-50 cursor-pointer flex items-center space-x-1.5"
            >
              <span className="material-symbols-outlined text-base">delete</span>
              <span>
                {isDeleting
                  ? (lang === 'vi' ? 'Đang xóa...' : 'Deleting...')
                  : (lang === 'vi' ? 'Xác nhận xóa' : 'Delete')}
              </span>
            </button>
          </div>
        </MdDialog>
      )}
    </div>
  );
}
