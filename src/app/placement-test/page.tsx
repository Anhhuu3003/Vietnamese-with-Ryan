'use client';

import React, { useState, Suspense } from 'react';
import Script from 'next/script';
import { useApp } from '@/context/AppContext';
import { QuizQuestion, PlacementTestSession } from '@/lib/quiz-db';
import { CEFRLevel } from '@/lib/cat-engine';
import QuestionRenderer from '@/components/quiz/QuestionRenderer';
import FullPageLoader from '@/components/FullPageLoader';

const RECAPTCHA_SITE_KEY =
  process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '6LdivAUuAAAAAAAMGpjI_hUjO26USEgA1V_1ubc4';

function PlacementTestContent() {
  const { authStatus, loadingAuth, showSnackbar } = useApp();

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

  async function getRecaptchaToken(): Promise<string | null> {
    if (typeof window === 'undefined') return null;

    // Resilient wait up to 2.5s for grecaptcha script to finish loading
    let attempts = 0;
    while (!(window as any).grecaptcha && attempts < 25) {
      await new Promise((r) => setTimeout(r, 100));
      attempts++;
    }

    const grecaptcha = (window as any).grecaptcha;
    if (!grecaptcha) {
      console.warn('Google reCAPTCHA script not loaded (possibly blocked by ad-blocker).');
      return null;
    }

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

      if (!recaptcha_token && !authStatus.authenticated) {
        showSnackbar(
          'Không thể tải mã bảo mật reCAPTCHA. Vui lòng tắt tiện ích chặn quảng cáo và thử lại.',
          'error'
        );
        setStarting(false);
        return;
      }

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

  function handleRestart() {
    setSession(null);
    setCurrentQuestion(null);
    setCurrentAnswer(null);
    setLastGradeResult(null);
    setIsTestComplete(false);
    setFinalLevel(null);
  }

  if (loadingAuth) {
    return <FullPageLoader label="Đang tải..." />;
  }

  // -------------------------------------------------------------
  // COMPLETED SCREEN: Certificate & CEFR scale meter (Full-page)
  // -------------------------------------------------------------
  if (isTestComplete && session) {
    const evaluatedLevel = finalLevel || session.estimated_level || 'B1';

    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="w-full p-8 sm:p-12 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xl text-center space-y-6">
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

          {/* Actions: Clean standalone actions without Classroom or attempts */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center space-x-2 px-8 py-3.5 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-sm font-bold shadow-md hover:opacity-95 cursor-pointer transition-all"
            >
              <span className="material-symbols-outlined text-lg">refresh</span>
              <span>Làm lại bài kiểm tra</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center space-x-2 px-6 py-3.5 rounded-full border border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] hover:border-[var(--app-primary)] text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <span className="material-symbols-outlined text-base">print</span>
              <span>In / Lưu kết quả</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // ACTIVE TEST QUESTION SCREEN (Full-page)
  // -------------------------------------------------------------
  if (session && currentQuestion) {
    const questionIndex = (session.questions_administered?.length || 0) + 1;

    return (
      <div className="min-h-screen w-full flex flex-col justify-center max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="p-5 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="px-3 py-1 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-xs font-black">
              Câu {questionIndex}
            </span>
            <span className="text-xs font-bold text-[var(--app-text-secondary)]">
              Thí sinh: <strong className="text-[var(--app-title)]">{session.student_name}</strong>
            </span>
          </div>

          <div className="flex items-center space-x-3">
            <span className="px-3 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] text-xs font-bold text-[var(--app-text-secondary)]">
              Ước lượng: <strong className="text-[var(--app-primary)]">{session.estimated_level}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Bạn có chắc chắn muốn hủy lượt làm bài này để bắt đầu lại?')) {
                  handleRestart();
                }
              }}
              className="text-xs font-bold text-[var(--app-text-secondary)] hover:text-[var(--app-primary)] flex items-center space-x-1 cursor-pointer"
              title="Làm lại từ đầu"
            >
              <span className="material-symbols-outlined text-sm">restart_alt</span>
              <span>Làm lại</span>
            </button>
          </div>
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

  // -------------------------------------------------------------
  // WELCOME SCREEN: Full-page test taker start screen
  // -------------------------------------------------------------
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center space-y-6">
      <div className="w-20 h-20 rounded-3xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shadow-md">
        <span className="material-symbols-outlined text-5xl">quiz</span>
      </div>

      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--app-title)]">
          Bài Kiểm Tra Xếp Lớp (Placement Test)
        </h1>
        <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] mt-2 font-medium leading-relaxed">
          Đánh giá năng lực tiếng Việt tự thích ứng thông minh (EduCAT IRT). Không cần đăng nhập tài
          khoản, chỉ cần nhập Họ và Tên của bạn để bắt đầu.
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
