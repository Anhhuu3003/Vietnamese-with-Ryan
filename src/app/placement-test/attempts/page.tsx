'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useApp } from '@/context/AppContext';
import { PlacementTestSession } from '@/lib/quiz-db';
import AttemptDetailModal from '@/components/quiz/AttemptDetailModal';
import FullPageLoader from '@/components/FullPageLoader';
import { formatDateTime } from '@/lib/date-format';

export default function PlacementTestAttemptsPage() {
  const { authStatus, loadingAuth, showSnackbar, t } = useApp();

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
    showSnackbar('Đã sao chép link làm bài kiểm tra cho học sinh (/placement-test)!', 'success');
  }

  async function handleDeleteAttempt(id: string, studentName?: string | null) {
    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa lượt làm bài của "${studentName || 'Học sinh'}" không? Hành động này không thể hoàn tác.`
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
        throw new Error(data.error || 'Xóa bài làm thất bại');
      }
      showSnackbar('Đã xóa lượt làm bài thành công!', 'success');
    } catch (err: any) {
      console.error('Error deleting attempt:', err);
      // Rollback on error
      setAttempts(previousAttempts);
      showSnackbar(`Lỗi khi xóa lượt làm bài: ${err.message}`, 'error');
    }
  }

  if (loadingAuth) {
    return <FullPageLoader label="Đang tải dữ liệu..." />;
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
            <span>{t.menuPlacementTest} - Danh sách bài làm (Attempts)</span>
          </h1>
          <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] mt-1 font-medium">
            Theo dõi kết quả đánh giá năng lực EduCAT IRT của toàn bộ học sinh
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleCopyTakerLink}
            className="px-4 py-2.5 rounded-full border border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] hover:border-[var(--app-primary)] text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 shadow-2xs"
            title="Sao chép đường dẫn làm bài cho học sinh (/placement-test)"
          >
            <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
              link
            </span>
            <span>Sao chép link làm bài</span>
          </button>

          <Link
            href="/placement-test"
            className="px-5 py-2.5 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer flex items-center space-x-1.5 transition-all no-underline"
          >
            <span className="material-symbols-outlined text-base">play_arrow</span>
            <span>Làm bài test</span>
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] flex flex-wrap items-center gap-3 mb-6 shadow-2xs">
        <div className="flex-1 min-w-[220px]">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm theo tên học sinh..."
            className="w-full px-3.5 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-xs font-semibold outline-none focus:border-[var(--app-primary)]"
          />
        </div>

        <select
          value={filterLevel}
          onChange={(e) => setFilterLevel(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-bold"
        >
          <option value="ALL">Mọi trình độ (A1 - C2)</option>
          {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
            <option key={lvl} value={lvl}>
              Bậc {lvl}
            </option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-bold"
        >
          <option value="ALL">Mọi trạng thái</option>
          <option value="completed">Đã hoàn thành</option>
          <option value="in_progress">Đang làm bài</option>
        </select>
      </div>

      {/* Attempts Table / Cards */}
      {loadingAttempts ? (
        <div className="p-12 text-center text-xs font-bold text-[var(--app-text-secondary)]">
          Đang tải danh sách bài làm...
        </div>
      ) : attempts.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] space-y-3">
          <span className="material-symbols-outlined text-5xl text-[var(--app-primary)]">
            assignment_late
          </span>
          <p className="text-sm font-bold text-[var(--app-text-primary)]">
            Chưa có lượt làm bài nào phù hợp.
          </p>
          <p className="text-xs text-[var(--app-text-secondary)]">
            Chia sẻ link `/placement-test` cho học sinh hoặc nhấn "Làm bài test" để tạo lượt kiểm tra mới.
          </p>
        </div>
      ) : (
        <div className="border border-[var(--app-border)] rounded-2xl bg-[var(--app-card-bg)] overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--md-sys-color-surface-container)] border-b border-[var(--app-border)]">
                <tr>
                  <th className="p-4 font-bold text-[var(--app-text-primary)]">Học sinh</th>
                  <th className="p-4 font-bold text-[var(--app-text-primary)]">Trình độ CEFR</th>
                  <th className="p-4 font-bold text-[var(--app-text-primary)]">Năng lực (θ)</th>
                  <th className="p-4 font-bold text-[var(--app-text-primary)]">Số câu đúng</th>
                  <th className="p-4 font-bold text-[var(--app-text-primary)]">Thời gian</th>
                  <th className="p-4 font-bold text-[var(--app-text-primary)]">Trạng thái</th>
                  <th className="p-4 text-right font-bold text-[var(--app-text-primary)]">Hành động</th>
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
                          {att.student_name || 'Học sinh'}
                        </div>
                        <div className="text-[11px] text-[var(--app-text-secondary)] truncate max-w-[200px]">
                          {att.student_email || 'Khách vãng lai'}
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
                        {att.questions_administered?.length || 0} câu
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
                          {isDone ? 'Hoàn thành' : 'Đang làm'}
                        </span>
                      </td>

                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            type="button"
                            onClick={() => setSelectedAttempt(att)}
                            className="px-3 py-1.5 rounded-full border border-[var(--app-border)] hover:border-[var(--app-primary)] text-[var(--app-primary)] font-bold text-xs cursor-pointer transition-all"
                          >
                            Chi tiết
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAttempt(att.id, att.student_name)}
                            className="p-1.5 rounded-full border border-red-500/20 text-[var(--app-primary)] hover:bg-red-500/10 cursor-pointer transition-all flex items-center justify-center"
                            title="Xóa lượt làm bài này"
                          >
                            <span className="material-symbols-outlined text-base">delete</span>
                          </button>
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
