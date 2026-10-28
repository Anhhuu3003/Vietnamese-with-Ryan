'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Script from 'next/script';
import { useApp } from '@/context/AppContext';
import { QuizQuestion, PlacementTestSession } from '@/lib/quiz-db';
import { CEFRLevel } from '@/lib/cat-engine';
import QuestionRenderer from '@/components/quiz/QuestionRenderer';
import AttemptDetailModal from '@/components/quiz/AttemptDetailModal';
import FullPageLoader from '@/components/FullPageLoader';
import { formatDateTime } from '@/lib/date-format';

const RECAPTCHA_SITE_KEY =
  process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '6LdivAUuAAAAAAAMGpjI_hUjO26USEgA1V_1ubc4';

function PlacementTestContent() {
  const searchParams = useSearchParams();
  const takeParam = searchParams.get('take');

  const { authStatus, loadingAuth, showSnackbar, t, lang } = useApp();

  // Mode: 'attempts' (for authenticated user viewing past tests) vs 'take' (for taking the test without login)
  const [viewMode, setViewMode] = useState<'attempts' | 'take'>('attempts');

  // Attempts state
  const [attempts, setAttempts] = useState<PlacementTestSession[]>([]);
  const [loadingAttempts, setLoadingAttempts] = useState(false);
  const [filterLevel, setFilterLevel] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAttempt, setSelectedAttempt] = useState<PlacementTestSession | null>(null);

  // Test taker state (Zero login required, only name)
  const [studentNameInput, setStudentNameInput] = useState('');
  const [session, setSession] = useState<PlacementTestSession | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion | null>(null);
  const [currentAnswer, setCurrentAnswer] = useState<any>(null);
  const [lastGradeResult, setLastGradeResult] = useState<any | null>(null);

  const [starting, setStarting] = useState(false);
  const [answering, setAnswering] = useState(false);
  const [isTestComplete, setIsTestComplete] = useState(false);
  const [finalLevel, setFinalLevel] = useState<CEFRLevel | null>(null);

  // Determine initial view mode
  useEffect(() => {
    if (takeParam === 'true' || (!loadingAuth && !authStatus.authenticated)) {
      setViewMode('take');
    } else {
      setViewMode('attempts');
      loadAttempts();
    }
  }, [loadingAuth, authStatus.authenticated, takeParam]);

  useEffect(() => {
    if (viewMode === 'attempts' && authStatus.authenticated) {
      loadAttempts();
    }
  }, [filterLevel, filterStatus, searchQuery, viewMode]);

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
    const link = `${origin}/placement-test?take=true`;
    navigator.clipboard.writeText(link);
    showSnackbar('Đã sao chép link làm bài kiểm tra cho học sinh!', 'success');
  }

  async function getRecaptchaToken(): Promise<string | null> {
    if (typeof window === 'undefined') return null;
    const grecaptcha = (window as any).grecaptcha;
    if (!grecaptcha) return null;

    return new Promise((resolve) => {
      try {
        grecaptcha.ready(async () => {
          try {
            const token = await grecaptcha.execute(RECAPTCHA_SITE_KEY, {
              action: 'placement_test_start',
            });
            resolve(token);
          } catch (err) {
            console.warn('reCAPTCHA execute failed:', err);
            resolve(null);
          }
        });
      } catch (e) {
        resolve(null);
      }
    });
  }

  async function handleStartTest(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const resolvedName = studentNameInput.trim() || authStatus.user?.name || 'Học sinh';

    try {
      setStarting(true);
      const recaptcha_token = await getRecaptchaToken();

      const res = await fetch('/api/placement-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'start',
          student_name: resolvedName,
          student_id: authStatus.user?.userId || undefined,
          student_email: authStatus.user?.email || undefined,
          recaptcha_token: recaptcha_token || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Không thể khởi động bài kiểm tra xếp lớp.');
      }

      setSession(data.session);
      setCurrentQuestion(data.currentQuestion);
      setCurrentAnswer(null);
      setLastGradeResult(null);
      setIsTestComplete(false);
    } catch (err: any) {
      showSnackbar(`Lỗi: ${err.message}`, 'error');
    } finally {
      setStarting(false);
    }
  }

  async function handleSubmitAnswer() {
    if (!session || !currentQuestion) return;

    if (currentAnswer === null || currentAnswer === undefined || currentAnswer === '') {
      showSnackbar('Vui lòng chọn hoặc nhập câu trả lời trước khi tiếp tục.', 'error');
      return;
    }

    try {
      setAnswering(true);
      const res = await fetch('/api/placement-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'answer',
          sessionId: session.id,
          questionId: currentQuestion.id,
          studentAnswer: currentAnswer,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Lỗi gửi câu trả lời.');
      }

      setSession(data.session);
      setLastGradeResult(data.gradeResult);

      if (data.isComplete) {
        setIsTestComplete(true);
        setFinalLevel(data.finalLevel || data.session?.estimated_level || 'B1');
        showSnackbar('Đã hoàn thành bài kiểm tra xếp lớp thích ứng!', 'success');
      } else {
        setCurrentQuestion(data.nextQuestion);
        setCurrentAnswer(null);
        setLastGradeResult(null);
      }
    } catch (err: any) {
      showSnackbar(`Lỗi: ${err.message}`, 'error');
    } finally {
      setAnswering(false);
    }
  }

  if (loadingAuth) {
    return <FullPageLoader label="Đang tải dữ liệu..." />;
  }

  // -------------------------------------------------------------
  // VIEW MODE 1: ATTEMPTS LIST (Menu Placement Test)
  // -------------------------------------------------------------
  if (viewMode === 'attempts' && authStatus.authenticated) {
    return (
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 flex flex-col">
        {/* Unified Page Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--app-border)] mb-6 sm:mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--app-title)] flex items-center space-x-2.5">
              <span className="material-symbols-outlined text-3xl text-[var(--app-primary)]">
                quiz
              </span>
              <span>{t.menuPlacementTest}</span>
            </h1>
            <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] mt-1 font-medium">
              Lịch sử các lượt kiểm tra xếp lớp (Attempts) và chỉ số năng lực EduCAT IRT
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={handleCopyTakerLink}
              className="px-4 py-2.5 rounded-full border border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] hover:border-[var(--app-primary)] text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 shadow-2xs"
              title="Sao chép đường dẫn làm bài cho học sinh"
            >
              <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
                link
              </span>
              <span>Sao chép link làm bài</span>
            </button>

            <button
              onClick={() => {
                setViewMode('take');
                setSession(null);
                setCurrentQuestion(null);
                setIsTestComplete(false);
              }}
              className="px-5 py-2.5 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer flex items-center space-x-1.5 transition-all"
            >
              <span className="material-symbols-outlined text-base">play_arrow</span>
              <span>Làm bài test</span>
            </button>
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
              Chia sẻ link làm bài cho học sinh hoặc nhấn "Làm bài test" để tạo lượt kiểm tra mới.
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
                          <button
                            type="button"
                            onClick={() => setSelectedAttempt(att)}
                            className="px-3 py-1.5 rounded-full border border-[var(--app-border)] hover:border-[var(--app-primary)] text-[var(--app-primary)] font-bold text-xs cursor-pointer transition-all"
                          >
                            Chi tiết
                          </button>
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
          />
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // VIEW MODE 2: TEST TAKER (No login required, student enters Name)
  // -------------------------------------------------------------

  // Completed Test Screen
  if (isTestComplete && session) {
    const evaluatedLevel = finalLevel || session.estimated_level || 'B1';

    return (
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col space-y-6">
        <div className="p-8 sm:p-12 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xl text-center space-y-6">
          <div className="w-20 h-20 rounded-full mx-auto flex items-center justify-center text-4xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)]">
            <span className="material-symbols-outlined text-5xl">military_tech</span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[var(--app-title)]">
              Chứng Nhận Trình Độ Tiếng Việt
            </h1>
            <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] mt-2 font-medium">
              Thí sinh: <strong>{session.student_name}</strong> • Chuẩn hóa theo EduCAT IRT & MFI
            </p>
          </div>

          {/* CEFR Level Badge */}
          <div className="inline-flex flex-col items-center justify-center p-6 rounded-3xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] min-w-[220px]">
            <span className="text-xs font-bold text-[var(--app-text-secondary)] uppercase tracking-wider mb-1">
              Khung Tham Chiếu Châu Âu (CEFR)
            </span>
            <span className="text-5xl font-black px-6 py-2 rounded-2xl bg-[var(--app-primary)] text-white dark:text-black shadow-md">
              {evaluatedLevel}
            </span>
            <span className="text-xs font-semibold text-[var(--app-text-primary)] mt-3">
              Chỉ số năng lực θ: <strong>{Number(session.current_theta).toFixed(2)}</strong>
            </span>
          </div>

          {/* Scale Meter */}
          <div className="max-w-md mx-auto pt-4">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--app-text-secondary)] mb-2 px-1">
              <span>A1</span>
              <span>A2</span>
              <span>B1</span>
              <span>B2</span>
              <span>C1</span>
              <span>C2</span>
            </div>
            <div className="grid grid-cols-6 gap-1 h-3 rounded-full overflow-hidden bg-[var(--md-sys-color-surface-container)] p-0.5 border border-[var(--app-border)]">
              {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => {
                const isCurrent = evaluatedLevel === lvl;
                return (
                  <div
                    key={lvl}
                    className={`h-full rounded-xs transition-all ${
                      isCurrent
                        ? 'bg-[var(--app-primary)] ring-2 ring-[var(--app-primary)]'
                        : 'bg-[var(--app-border)] opacity-40'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 max-w-lg mx-auto pt-2 text-left">
            <div className="p-3 rounded-xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)]">
              <span className="text-[11px] text-[var(--app-text-secondary)] font-semibold block">
                Số câu đã làm
              </span>
              <span className="text-lg font-black text-[var(--app-title)]">
                {session.questions_administered?.length || 0} câu
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)]">
              <span className="text-[11px] text-[var(--app-text-secondary)] font-semibold block">
                Số câu đúng
              </span>
              <span className="text-lg font-black text-[var(--app-primary)]">
                {session.score} câu
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] col-span-2 sm:col-span-1">
              <span className="text-[11px] text-[var(--app-text-secondary)] font-semibold block">
                Độ chuẩn xác EduCAT
              </span>
              <span className="text-lg font-black text-[var(--app-title)]">
                ≥ 95%
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <a
              href="https://classroom.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-2 px-8 py-3.5 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-sm font-bold shadow-md hover:opacity-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">arrow_back</span>
              <span>Quay lại Google Classroom</span>
            </a>

            {authStatus.authenticated && (
              <button
                type="button"
                onClick={() => setViewMode('attempts')}
                className="px-6 py-3.5 rounded-full border border-[var(--app-border)] text-xs font-bold hover:bg-[var(--md-sys-color-surface-container)] cursor-pointer"
              >
                Về danh sách bài làm
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Active Test Question Screen
  if (session && currentQuestion) {
    const questionIndex = (session.questions_administered?.length || 0) + 1;

    return (
      <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col space-y-6">
        <div className="p-5 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="px-3 py-1 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-xs font-black">
              Câu {questionIndex}
            </span>
            <span className="text-xs font-bold text-[var(--app-text-secondary)]">
              Thí sinh: <strong>{session.student_name}</strong> • Ước lượng: {session.estimated_level}
            </span>
          </div>

          <a
            href="https://classroom.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-bold text-[var(--app-text-secondary)] hover:text-[var(--app-primary)] flex items-center space-x-1"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            <span>Thoát</span>
          </a>
        </div>

        <div className="p-6 sm:p-8 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-md space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--app-border)]">
            <span className="font-bold text-sm text-[var(--app-title)]">
              Nội dung câu hỏi
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)] text-[11px] font-bold border border-[var(--app-border)]">
              {currentQuestion.level}
            </span>
          </div>

          <h3 className="font-bold text-lg text-[var(--app-title)] leading-snug">
            {currentQuestion.title}
          </h3>

          <QuestionRenderer
            question={currentQuestion}
            value={currentAnswer}
            onChange={(val) => setCurrentAnswer(val)}
            disabled={answering}
            result={lastGradeResult}
          />
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={answering || currentAnswer === null || currentAnswer === undefined}
            onClick={handleSubmitAnswer}
            className="px-8 py-3.5 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-sm font-bold shadow-md hover:opacity-95 disabled:opacity-50 cursor-pointer flex items-center space-x-2 transition-all"
          >
            {answering ? (
              <span>Đang tính toán CAT...</span>
            ) : (
              <>
                <span>Tiếp tục câu tiếp theo</span>
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  // Welcome Screen: No login required, simply enters Name to start!
  return (
    <div className="w-full max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col items-center justify-center text-center space-y-6">
      <div className="w-20 h-20 rounded-3xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shadow-md">
        <span className="material-symbols-outlined text-5xl">quiz</span>
      </div>

      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--app-title)]">
          Bài Kiểm Tra Xếp Lớp (Placement Test)
        </h1>
        <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] mt-2 font-medium leading-relaxed">
          Đánh giá năng lực tiếng Việt tự thích ứng thông minh (EduCAT IRT). Không cần đăng nhập tài
          khoản, chỉ cần nhập Họ và Tên của bạn.
        </p>
      </div>

      {/* Name Input Form */}
      <form
        onSubmit={handleStartTest}
        className="w-full p-6 sm:p-8 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-md space-y-5 text-left"
      >
        <div>
          <label className="block text-xs font-bold text-[var(--app-text-primary)] mb-1.5">
            Họ và tên của bạn *
          </label>
          <input
            type="text"
            required
            autoFocus
            value={studentNameInput}
            onChange={(e) => setStudentNameInput(e.target.value)}
            placeholder="Ví dụ: Nguyễn Văn An, John Smith..."
            className="w-full p-3.5 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-sm font-bold outline-none focus:border-[var(--app-primary)] transition-all"
          />
          <span className="text-[11px] text-[var(--app-text-secondary)] mt-1 block">
            Tên này sẽ được in trên chứng chỉ kết quả CEFR sau khi hoàn thành.
          </span>
        </div>

        <button
          type="submit"
          disabled={starting || !studentNameInput.trim()}
          className="w-full py-4 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-sm font-bold shadow-md hover:opacity-95 disabled:opacity-50 cursor-pointer flex items-center justify-center space-x-2 transition-all"
        >
          {starting ? (
            <span>Đang chuẩn bị câu hỏi thích ứng...</span>
          ) : (
            <>
              <span>Bắt đầu làm bài kiểm tra</span>
              <span className="material-symbols-outlined text-lg">play_arrow</span>
            </>
          )}
        </button>

        <p className="text-[10px] text-[var(--app-text-secondary)] text-center leading-relaxed">
          Được bảo vệ bởi Google reCAPTCHA v3 và tuân theo{' '}
          <a
            href="https://policies.google.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-[var(--app-primary)]"
          >
            Chính sách bảo mật
          </a>{' '}
          và{' '}
          <a
            href="https://policies.google.com/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-[var(--app-primary)]"
          >
            Điều khoản dịch vụ
          </a>
          .
        </p>
      </form>

      <div className="pt-2">
        <a
          href="https://classroom.google.com"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-bold text-[var(--app-text-secondary)] hover:text-[var(--app-primary)] flex items-center space-x-1"
        >
          <span className="material-symbols-outlined text-sm">arrow_back</span>
          <span>Quay lại Google Classroom</span>
        </a>
      </div>
    </div>
  );
}

export default function PlacementTestPage() {
  return (
    <>
      <Script
        src={`https://www.google.com/recaptcha/api.js?render=${RECAPTCHA_SITE_KEY}`}
        strategy="lazyOnload"
      />
      <Suspense fallback={<FullPageLoader label="Đang tải..." />}>
        <PlacementTestContent />
      </Suspense>
    </>
  );
}
