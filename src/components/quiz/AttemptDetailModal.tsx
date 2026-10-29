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
      <div className="bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl my-8 transition-all">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[var(--app-border)] mb-5">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">analytics</span>
            </div>
            <div>
              <h3 className="font-bold text-lg text-[var(--app-title)]">
                {lang === 'vi' ? 'Chi tiết bài làm: ' : 'Attempt Details: '}
                {session.student_name
                  ? `${session.student_name}${session.candidate_number ? ` (SBD ${session.candidate_number})` : ''}`
                  : session.candidate_number
                  ? `SBD ${session.candidate_number}`
                  : defaultStudent}
              </h3>
              <p className="text-xs text-[var(--app-text-secondary)] font-medium">
                {session.candidate_number && (
                  <span>
                    {lang === 'vi' ? 'Số báo danh: ' : 'Candidate #: '}
                    <strong className="text-[var(--app-title)]">{session.candidate_number}</strong>
                    {' • '}
                  </span>
                )}
                {lang === 'vi' ? 'Trình độ: ' : 'Level: '}
                <strong className="text-[var(--app-primary)]">{session.estimated_level}</strong>
                {' '}(θ ≈ {Number(session.current_theta).toFixed(2)})
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[var(--app-text-secondary)] pt-1">
                <span>
                  {lang === 'vi' ? 'Tạo: ' : 'Created: '}
                  <strong className="text-[var(--app-text-primary)]">
                    {session.created_at ? formatDateTime(session.created_at) : '—'}
                  </strong>
                </span>
                <span>•</span>
                <span>
                  {lang === 'vi' ? 'Bắt đầu: ' : 'Started: '}
                  <strong className="text-[var(--app-text-primary)]">
                    {session.started_at
                      ? formatDateTime(session.started_at)
                      : session.status !== 'not_started' && session.created_at
                      ? formatDateTime(session.created_at)
                      : '—'}
                  </strong>
                </span>
                <span>•</span>
                <span>
                  {lang === 'vi' ? 'Hoàn thành: ' : 'Completed: '}
                  <strong className="text-[var(--app-text-primary)]">
                    {session.completed_at
                      ? formatDateTime(session.completed_at)
                      : session.status === 'completed' && session.updated_at
                      ? formatDateTime(session.updated_at)
                      : '—'}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          <MdIconButton onClick={onClose}>
            <span className="material-symbols-outlined text-xl">close</span>
          </MdIconButton>
        </div>

        {/* Responses progression */}
        <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
          <div className="text-xs font-bold text-[var(--app-title)] uppercase tracking-wider">
            {lang === 'vi'
              ? `Tiến trình thích ứng EduCAT (${session.responses?.length || 0} câu hỏi)`
              : `EduCAT Adaptive Progression (${session.responses?.length || 0} questions)`}
          </div>

          {!session.responses || session.responses.length === 0 ? (
            <p className="text-xs text-[var(--app-text-secondary)] py-4 text-center">
              {lang === 'vi'
                ? 'Chưa có dữ liệu câu trả lời cho lượt thi này.'
                : 'No response data available for this attempt.'}
            </p>
          ) : (
            <div className="space-y-3">
              {session.responses.map((resp, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--app-title)]">
                      {lang === 'vi' ? `Lượt ${idx + 1}` : `Item ${idx + 1}`}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold ${
                        resp.is_correct
                          ? 'bg-green-500/10 text-green-700 dark:text-green-300'
                          : 'bg-red-500/10 text-[var(--app-primary)]'
                      }`}
                    >
                      {resp.is_correct
                        ? lang === 'vi'
                          ? 'Đúng (1.0đ)'
                          : 'Correct (1.0 pt)'
                        : lang === 'vi'
                        ? 'Sai (0.0đ)'
                        : 'Incorrect (0.0 pt)'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[var(--app-text-secondary)] font-medium">
                    <div>
                      {lang === 'vi' ? 'θ trước câu hỏi: ' : 'θ before item: '}
                      <strong className="text-[var(--app-text-primary)]">
                        {Number(resp.theta_before).toFixed(2)}
                      </strong>
                    </div>
                    <div>
                      {lang === 'vi' ? 'θ sau hiệu chỉnh: ' : 'θ after adjustment: '}
                      <strong className="text-[var(--app-text-primary)]">
                        {Number(resp.theta_after).toFixed(2)}
                      </strong>
                    </div>
                  </div>

                  <div className="pt-1 text-[var(--app-text-primary)] truncate">
                    <span className="text-[var(--app-text-secondary)]">
                      {lang === 'vi' ? 'Đáp án học sinh:' : 'Student answer:'}
                    </span>{' '}
                    <strong>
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

        <div className="pt-4 border-t border-[var(--app-border)] flex items-center justify-between">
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
