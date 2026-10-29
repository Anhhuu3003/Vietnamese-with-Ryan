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
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [newCandidateName, setNewCandidateName] = useState('');
  const [generatedCandidateNumber, setGeneratedCandidateNumber] = useState('');
  const [isSubmittingCandidate, setIsSubmittingCandidate] = useState(false);

  function generateRandom8Digits(): string {
    return String(Math.floor(10000000 + Math.random() * 90000000));
  }

  function handleOpenGenerateModal() {
    setNewCandidateName('');
    setGeneratedCandidateNumber(generateRandom8Digits());
    setShowGenerateModal(true);
  }

  function handleCopyCandidateLink(customNumber?: string) {
    const num = customNumber || generatedCandidateNumber;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const link = `${origin}/placement-test?candidate-number=${num}`;
    navigator.clipboard.writeText(link);
    showSnackbar(
      lang === 'vi'
        ? `Đã sao chép link làm bài với SBD ${num}!`
        : `Copied test link with Candidate #${num}!`,
      'success'
    );
  }

  async function handleSaveAndIssueCandidate() {
    const trimmedName = newCandidateName.trim();
    if (!trimmedName) {
      showSnackbar(
        lang === 'vi' ? 'Vui lòng nhập họ và tên thí sinh.' : 'Please enter candidate name.',
        'error'
      );
      return;
    }
    const cleanedNum = generatedCandidateNumber.replace(/\D/g, '').slice(0, 8);
    if (cleanedNum.length !== 8) {
      showSnackbar(
        lang === 'vi' ? 'Số báo danh phải có đúng 8 chữ số.' : 'Candidate number must be 8 digits.',
        'error'
      );
      return;
    }

    try {
      setIsSubmittingCandidate(true);
      const res = await fetch('/api/placement-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_candidate',
          candidate_number: cleanedNum,
          student_name: trimmedName,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || (lang === 'vi' ? 'Lỗi tạo số báo danh' : 'Failed to issue candidate number'));
      }

      if (data.session) {
        setAttempts((prev) => [
          data.session,
          ...prev.filter((a) => a.id !== data.session.id && a.candidate_number !== cleanedNum),
        ]);
      }

      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const link = `${origin}/placement-test?candidate-number=${cleanedNum}`;
      navigator.clipboard.writeText(link);

      showSnackbar(
        lang === 'vi'
          ? `Đã cấp SBD ${cleanedNum} cho thí sinh "${trimmedName}" và sao chép link làm bài!`
          : `Issued Candidate #${cleanedNum} for "${trimmedName}" and copied link!`,
        'success'
      );

      setShowGenerateModal(false);
    } catch (err: any) {
      showSnackbar(err.message, 'error');
    } finally {
      setIsSubmittingCandidate(false);
    }
  }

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
            label={lang === 'vi' ? 'Tìm theo SBD, họ tên...' : 'Search candidate, name...'}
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
            <MdSelectOption value="not_started">
              <div slot="headline">{lang === 'vi' ? 'Chưa bắt đầu' : 'Not started'}</div>
            </MdSelectOption>
            <MdSelectOption value="in_progress">
              <div slot="headline">{lang === 'vi' ? 'Đang làm bài' : 'In progress'}</div>
            </MdSelectOption>
            <MdSelectOption value="completed">
              <div slot="headline">{lang === 'vi' ? 'Đã hoàn thành' : 'Completed'}</div>
            </MdSelectOption>
          </MdFilledSelect>
        </div>

        <div className="w-full sm:w-auto sm:ml-auto flex items-center space-x-2">
          <MdFilledButton
            onClick={handleOpenGenerateModal}
          >
            <span className="material-symbols-outlined" slot="icon">badge</span>
            {lang === 'vi' ? 'Cấp số báo danh' : 'Issue Candidate #'}
          </MdFilledButton>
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
        </div>
      ) : (
        <div className="border border-[var(--app-border)] rounded-2xl bg-[var(--app-card-bg)] overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--md-sys-color-surface-container)] border-b border-[var(--app-border)]">
                <tr>
                  <th className="p-4 font-bold text-[var(--app-text-primary)]">
                    {lang === 'vi' ? 'Thí sinh' : 'Candidate'}
                  </th>
                  <th className="p-4 font-bold text-[var(--app-text-primary)]">
                    {lang === 'vi' ? 'Số báo danh (SBD)' : 'Candidate Number'}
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
                    {lang === 'vi' ? 'Dấu thời gian' : 'Timestamps'}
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
                  const isNotStarted = att.status === 'not_started';
                  const candidateNum = att.candidate_number || 'N/A';
                  const studentName = att.student_name || (lang === 'vi' ? 'Học sinh' : 'Student');

                  return (
                    <tr
                      key={att.id}
                      className="hover:bg-[var(--md-sys-color-surface-container-low)] transition-colors"
                    >
                      <td className="p-4">
                        <span className="font-bold text-sm text-[var(--app-title)]">
                          {studentName}
                        </span>
                      </td>

                      <td className="p-4">
                        <span className="font-bold text-sm text-[var(--app-text-primary)] tracking-wide">
                          {candidateNum}
                        </span>
                      </td>

                      <td className="p-4">
                        {isNotStarted ? (
                          <span className="text-[var(--app-text-secondary)] font-medium">-</span>
                        ) : (
                          <MdAssistChip
                            className="md-chip-level pointer-events-none cursor-default select-none"
                            label={att.estimated_level || 'B1'}
                          >
                            <span className="material-symbols-outlined" slot="icon">signal_cellular_alt</span>
                          </MdAssistChip>
                        )}
                      </td>

                      <td className="p-4 font-bold text-[var(--app-text-primary)]">
                        {isNotStarted ? '-' : Number(att.current_theta).toFixed(2)}
                      </td>

                      <td className="p-4 font-semibold text-[var(--app-text-primary)]">
                        {isNotStarted ? (
                          <span className="text-[var(--app-text-secondary)] font-medium">-</span>
                        ) : (
                          <>
                            <strong className="text-[var(--app-title)]">{att.score}</strong> /{' '}
                            {att.questions_administered?.length || 0} {lang === 'vi' ? 'câu' : 'questions'}
                          </>
                        )}
                      </td>

                      <td className="p-4 whitespace-nowrap text-[11px] leading-relaxed">
                        <div className="flex flex-col space-y-0.5">
                          <div>
                            <span className="font-semibold text-[var(--app-text-secondary)]">
                              {lang === 'vi' ? 'Tạo: ' : 'Created: '}
                            </span>
                            <span className="font-medium text-[var(--app-text-primary)]">
                              {att.created_at ? formatDateTime(att.created_at) : '—'}
                            </span>
                          </div>
                          <div>
                            <span className="font-semibold text-[var(--app-text-secondary)]">
                              {lang === 'vi' ? 'Bắt đầu: ' : 'Started: '}
                            </span>
                            <span className="font-medium text-[var(--app-text-primary)]">
                              {att.started_at
                                ? formatDateTime(att.started_at)
                                : att.status !== 'not_started' && att.created_at
                                ? formatDateTime(att.created_at)
                                : '—'}
                            </span>
                          </div>
                          <div>
                            <span className="font-semibold text-[var(--app-text-secondary)]">
                              {lang === 'vi' ? 'Hoàn thành: ' : 'Completed: '}
                            </span>
                            <span className="font-medium text-[var(--app-text-primary)]">
                              {att.completed_at
                                ? formatDateTime(att.completed_at)
                                : att.status === 'completed' && att.updated_at
                                ? formatDateTime(att.updated_at)
                                : '—'}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="p-4">
                        <MdAssistChip
                          className="md-chip-meta pointer-events-none cursor-default select-none"
                          label={
                            isDone
                              ? lang === 'vi'
                                ? 'Hoàn thành'
                                : 'Completed'
                              : isNotStarted
                              ? lang === 'vi'
                                ? 'Chưa bắt đầu'
                                : 'Not started'
                              : lang === 'vi'
                              ? 'Đang làm'
                              : 'In progress'
                          }
                        >
                          <span className="material-symbols-outlined" slot="icon">
                            {isDone
                              ? 'check_circle'
                              : isNotStarted
                              ? 'schedule'
                              : 'pending'}
                          </span>
                        </MdAssistChip>
                      </td>

                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end space-x-1">
                          {isNotStarted && att.candidate_number && (
                            <MdIconButton
                              onClick={() => handleCopyCandidateLink(att.candidate_number!)}
                              title={lang === 'vi' ? 'Sao chép link làm bài' : 'Copy test link'}
                            >
                              <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
                                link
                              </span>
                            </MdIconButton>
                          )}
                          {isDone && (
                            <MdIconButton
                              onClick={() => setSelectedAttempt(att)}
                              title={lang === 'vi' ? 'Chi tiết bài làm' : 'View attempt details'}
                            >
                              <span className="material-symbols-outlined text-base text-[var(--app-title)]">
                                visibility
                              </span>
                            </MdIconButton>
                          )}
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

      {/* Modal Cấp số báo danh cho học sinh */}
      {showGenerateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl my-8 transition-all space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--app-border)]">
              <div className="flex items-center space-x-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-2xl">badge</span>
                </div>
                <div>
                  <h3 className="font-bold text-lg text-[var(--app-title)]">
                    {lang === 'vi' ? 'Cấp số báo danh' : 'Issue Candidate Number'}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isSubmittingCandidate && setShowGenerateModal(false)}
                className="p-2 rounded-full hover:bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)] transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            {/* Candidate Name Input */}
            <div className="space-y-4">
              <MdFilledTextField
                label={lang === 'vi' ? 'Họ và tên thí sinh *' : 'Candidate Name *'}
                value={newCandidateName}
                onInput={(e: any) => setNewCandidateName(e.target.value)}
                required
                autoFocus
                placeholder={lang === 'vi' ? 'Ví dụ: Nguyễn Văn A' : 'e.g. John Doe'}
                style={{ width: '100%' }}
              />

              {/* Candidate Number with Randomize button */}
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <MdFilledTextField
                    label={lang === 'vi' ? 'Số báo danh (8 chữ số) *' : 'Candidate Number (8 digits) *'}
                    value={generatedCandidateNumber}
                    onInput={(e: any) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 8);
                      setGeneratedCandidateNumber(digits);
                    }}
                    maxLength={8}
                    required
                    style={{ width: '100%' }}
                  />
                </div>
                <div className="shrink-0 pt-1">
                  <MdOutlinedButton
                    type="button"
                    onClick={() => setGeneratedCandidateNumber(generateRandom8Digits())}
                  >
                    <span className="material-symbols-outlined" slot="icon">refresh</span>
                    {lang === 'vi' ? 'Tạo mới' : 'Randomize'}
                  </MdOutlinedButton>
                </div>
              </div>

              {/* Link Preview */}
              <div className="space-y-1.5 text-left pt-1">
                <label className="text-xs font-bold text-[var(--app-title)] block">
                  {lang === 'vi' ? 'Đường dẫn bài làm:' : 'Test link:'}
                </label>
                <div className="p-3 rounded-xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] font-sans text-xs text-[var(--app-text-primary)] font-medium break-all select-all">
                  {typeof window !== 'undefined' ? window.location.origin : ''}/placement-test?candidate-number={generatedCandidateNumber}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-[var(--app-border)]">
              <MdTextButton
                type="button"
                onClick={() => setShowGenerateModal(false)}
                disabled={isSubmittingCandidate}
              >
                {lang === 'vi' ? 'Đóng' : 'Close'}
              </MdTextButton>
              <MdFilledButton
                type="button"
                disabled={
                  isSubmittingCandidate ||
                  !newCandidateName.trim() ||
                  generatedCandidateNumber.length !== 8
                }
                onClick={handleSaveAndIssueCandidate}
              >
                <span className="material-symbols-outlined" slot="icon">
                  {isSubmittingCandidate ? 'hourglass_empty' : 'save'}
                </span>
                <span>
                  {isSubmittingCandidate
                    ? (lang === 'vi' ? 'Đang lưu...' : 'Saving...')
                    : (lang === 'vi' ? 'Lưu & Sao chép link' : 'Save & Copy Link')}
                </span>
              </MdFilledButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}