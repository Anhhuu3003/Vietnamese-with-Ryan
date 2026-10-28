'use client';

import React from 'react';
import { PlacementTestSession } from '@/lib/quiz-db';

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
  if (!isOpen) return null;

  const handleDelete = () => {
    if (
      window.confirm(
        `Bạn có chắc chắn muốn xóa bài làm của "${session.student_name || 'Học sinh'}"? Hành động này không thể hoàn tác.`
      )
    ) {
      onDelete?.(session.id);
    }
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
                Chi tiết bài làm: {session.student_name || 'Học sinh'}
              </h3>
              <p className="text-xs text-[var(--app-text-secondary)] font-medium">
                {session.student_email || 'Khách vãng lai'} • Trình độ: {session.estimated_level} (θ ≈ {Number(session.current_theta).toFixed(2)})
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)]"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Responses progression */}
        <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
          <div className="text-xs font-bold text-[var(--app-title)] uppercase tracking-wider">
            Tiến trình thích ứng EduCAT ({session.responses?.length || 0} câu hỏi)
          </div>

          {(!session.responses || session.responses.length === 0) ? (
            <p className="text-xs text-[var(--app-text-secondary)] py-4 text-center">
              Chưa có dữ liệu câu trả lời cho lượt thi này.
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
                      Lượt {idx + 1}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-bold ${
                        resp.is_correct
                          ? 'bg-green-500/10 text-green-700 dark:text-green-300'
                          : 'bg-red-500/10 text-[var(--app-primary)]'
                      }`}
                    >
                      {resp.is_correct ? 'Đúng (1.0đ)' : 'Sai (0.0đ)'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[var(--app-text-secondary)] font-medium">
                    <div>
                      θ trước câu hỏi: <strong className="text-[var(--app-text-primary)]">{Number(resp.theta_before).toFixed(2)}</strong>
                    </div>
                    <div>
                      θ sau hiệu chỉnh: <strong className="text-[var(--app-text-primary)]">{Number(resp.theta_after).toFixed(2)}</strong>
                    </div>
                  </div>

                  <div className="pt-1 text-[var(--app-text-primary)] truncate">
                    <span className="text-[var(--app-text-secondary)]">Đáp án học sinh:</span>{' '}
                    <strong>{typeof resp.student_answer === 'object' ? JSON.stringify(resp.student_answer) : String(resp.student_answer)}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-[var(--app-border)] flex items-center justify-between">
          {onDelete ? (
            <button
              type="button"
              onClick={handleDelete}
              className="px-4 py-2 rounded-full border border-red-500/30 text-[var(--app-primary)] hover:bg-red-500/10 text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5"
            >
              <span className="material-symbols-outlined text-base">delete</span>
              <span>Xóa bài làm</span>
            </button>
          ) : (
            <div />
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
