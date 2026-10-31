'use client';

import React from 'react';
import { PlacementTestSession } from '@/lib/quiz-db';
import { useApp } from '@/context/AppContext';
import { formatDateTime } from '@/lib/date-format';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdIconButton,
} from '@/components/md3';

interface AttemptDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: PlacementTestSession;
  onDelete?: (sessionId: string) => void;
}

export default function AttemptDetailModal({
  isOpen,
  onClose,
  session,
  onDelete,
}: AttemptDetailModalProps) {
  const { lang } = useApp();

  if (!isOpen) return null;

  const defaultStudent = lang === 'vi' ? 'Học sinh' : 'Student';

  const handleDelete = () => {
    onDelete?.(session.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl my-8 transition-all space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[var(--app-border)]">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">analytics</span>
            </div>
            <div>
              <h3 className="font-bold text-xl sm:text-2xl text-[var(--app-title)] leading-snug">
                {lang === 'vi' ? 'Chi tiết bài làm: ' : 'Attempt Details: '}
                {session.student_name || defaultStudent}
              </h3>
              {session.candidate_number && (
                <div className="text-sm text-[var(--app-text-secondary)] font-normal mt-0.5">
                  {session.candidate_number}
                </div>
              )}
            </div>
          </div>

          <MdIconButton onClick={onClose} title={lang === 'vi' ? 'Đóng' : 'Close'}>
            <span className="material-symbols-outlined text-xl">close</span>
          </MdIconButton>
        </div>

        {/* Prominent Metrics Grid (Highlighting EduCAT Ability θ) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* 1. SBD */}
          <div className="p-3.5 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] flex flex-col justify-between space-y-1">
            <span className="text-xs font-semibold text-[var(--app-text-secondary)] flex items-center space-x-1">
              <span className="material-symbols-outlined text-sm text-[var(--app-primary)]">badge</span>
              <span>{lang === 'vi' ? 'Số báo danh' : 'Candidate #'}</span>
            </span>
            <span className="text-base sm:text-lg font-normal text-[var(--app-text-primary)] truncate">
              {session.candidate_number || '—'}
            </span>
          </div>

          {/* 2. CEFR Level */}
          <div className="p-3.5 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] flex flex-col justify-between space-y-1">
            <span className="text-xs font-semibold text-[var(--app-text-secondary)] flex items-center space-x-1">
              <span className="material-symbols-outlined text-sm text-[var(--app-primary)]">signal_cellular_alt</span>
              <span>{lang === 'vi' ? 'Trình độ CEFR' : 'CEFR Level'}</span>
            </span>
            <span className="text-base sm:text-lg font-bold text-[var(--app-primary)]">
              {session.estimated_level || '—'}
            </span>
          </div>

          {/* 3. EduCAT Ability Parameter (θ) */}
          <div className="p-3.5 rounded-2xl bg-[var(--md-sys-color-primary-container)]/30 border border-[var(--app-primary)]/40 flex flex-col justify-between space-y-1">
            <span className="text-xs font-bold text-[var(--app-primary)] flex items-center space-x-1">
              <span className="material-symbols-outlined text-sm">psychology</span>
              <span>{lang === 'vi' ? 'Năng lực (θ)' : 'Ability (θ)'}</span>
            </span>
            <span className="font-mono text-base sm:text-lg font-black text-[var(--app-primary)]">
              θ = {Number(session.current_theta).toFixed(2)}
            </span>
          </div>

          {/* 4. Score */}
          <div className="p-3.5 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] flex flex-col justify-between space-y-1">
            <span className="text-xs font-semibold text-[var(--app-text-secondary)] flex items-center space-x-1">
              <span className="material-symbols-outlined text-sm text-green-600 dark:text-green-400">check_circle</span>
              <span>{lang === 'vi' ? 'Số câu đúng' : 'Score'}</span>
            </span>
            <span className="text-base sm:text-lg font-bold text-[var(--app-title)]">
              {session.score} / {session.questions_administered?.length || 0}
            </span>
          </div>
        </div>

        {/* Timestamps */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-[var(--app-text-secondary)] font-medium p-3 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)]">
          <div>
            <span className="font-semibold text-[var(--app-title)]">
              {lang === 'vi' ? 'Khởi tạo: ' : 'Created: '}
            </span>
            <span>{session.created_at ? formatDateTime(session.created_at) : '—'}</span>
          </div>
          <div>•</div>
          <div>
            <span className="font-semibold text-[var(--app-title)]">
              {lang === 'vi' ? 'Bắt đầu: ' : 'Started: '}
            </span>
            <span>
              {session.started_at
                ? formatDateTime(session.started_at)
                : session.status !== 'not_started' && session.created_at
                ? formatDateTime(session.created_at)
                : '—'}
            </span>
          </div>
          <div>•</div>
          <div>
            <span className="font-semibold text-[var(--app-title)]">
              {lang === 'vi' ? 'Hoàn thành: ' : 'Completed: '}
            </span>
            <span>
              {session.completed_at
                ? formatDateTime(session.completed_at)
                : session.status === 'completed' && session.updated_at
                ? formatDateTime(session.updated_at)
                : '—'}
            </span>
          </div>
        </div>

        {/* Responses progression */}
        <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
          <div className="text-base font-bold text-[var(--app-title)] flex items-center space-x-2">
            <span className="material-symbols-outlined text-lg text-[var(--app-primary)]">trending_up</span>
            <span>
              {lang === 'vi'
                ? `Tiến trình thích ứng EduCAT (${session.responses?.length || 0} câu hỏi)`
                : `EduCAT Adaptive Progression (${session.responses?.length || 0} questions)`}
            </span>
          </div>

          {!session.responses || session.responses.length === 0 ? (
            <p className="text-sm sm:text-base text-[var(--app-text-secondary)] py-6 text-center font-medium">
              {lang === 'vi'
                ? 'Chưa có dữ liệu câu trả lời cho lượt thi này.'
                : 'No response data available for this attempt.'}
            </p>
          ) : (
            <div className="space-y-3">
              {session.responses.map((resp, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-base text-[var(--app-title)]">
                      {lang === 'vi' ? `Lượt câu hỏi ${idx + 1}` : `Item ${idx + 1}`}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-bold shadow-2xs ${
                        resp.is_correct
                          ? 'bg-green-500/10 text-green-700 dark:text-green-300'
                          : 'bg-red-500/10 text-red-600 dark:text-red-400'
                      }`}
                    >
                      {resp.is_correct
                        ? lang === 'vi'
                          ? 'Đúng (1.0đ)'
                          : 'Correct (1.0 pt)'
                        : lang === 'vi'
                        ? 'Chưa đúng (0.0đ)'
                        : 'Incorrect (0.0 pt)'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-[var(--app-text-secondary)] font-medium p-2.5 rounded-xl bg-[var(--app-card-bg)] border border-[var(--app-border)]">
                    <div>
                      {lang === 'vi' ? 'θ trước câu hỏi: ' : 'θ before item: '}
                      <strong className="text-[var(--app-text-primary)] font-mono">
                        {Number(resp.theta_before).toFixed(2)}
                      </strong>
                    </div>
                    <div>
                      {lang === 'vi' ? 'θ sau hiệu chỉnh: ' : 'θ after adjustment: '}
                      <strong className="text-[var(--app-primary)] font-mono font-bold">
                        {Number(resp.theta_after).toFixed(2)}
                      </strong>
                    </div>
                  </div>

                  <div className="pt-0.5 text-sm text-[var(--app-text-primary)] font-medium">
                    <span className="text-[var(--app-text-secondary)] font-semibold">
                      {lang === 'vi' ? 'Đáp án của thí sinh: ' : 'Candidate answer: '}
                    </span>
                    <strong className="text-[var(--app-text-primary)]">
                      {typeof resp.student_answer === 'object'
                        ? JSON.stringify(resp.student_answer)
                        : String(resp.student_answer)}
                    </strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="pt-3 border-t border-[var(--app-border)] flex items-center justify-between">
          {onDelete ? (
            <MdOutlinedButton
              type="button"
              onClick={handleDelete}
            >
              <span className="material-symbols-outlined" slot="icon">delete</span>
              {lang === 'vi' ? 'Xóa bài làm' : 'Delete Attempt'}
            </MdOutlinedButton>
          ) : (
            <div />
          )}
          <MdFilledButton
            type="button"
            onClick={onClose}
          >
            {lang === 'vi' ? 'Đóng' : 'Close'}
          </MdFilledButton>
        </div>
      </div>
    </div>
  );
}
