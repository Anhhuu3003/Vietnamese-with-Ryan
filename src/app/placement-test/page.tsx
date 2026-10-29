'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Script from 'next/script';
import { useSearchParams } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { QuizQuestion, PlacementTestSession } from '@/lib/quiz-db';
import { CEFRLevel } from '@/lib/cat-engine';
import QuestionRenderer from '@/components/quiz/QuestionRenderer';
import FullPageLoader from '@/components/FullPageLoader';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdFilledTextField,
  MdAssistChip,
  MdDialog,
  MdTextButton,
} from '@/components/md3';
import { Md3RichTextViewer } from '@/components/tiptap';

const isHtml = (str?: string | null): boolean => Boolean(str && /<[a-z][\s\S]*>/i.test(str));

const RECAPTCHA_SITE_KEY =
  process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '6LdivAUuAAAAAAAMGpjI_hUjO26USEgA1V_1ubc4';

const STAR_LEVEL_INFO: Record<
  number,
  {
    level: CEFRLevel;
    titleVi: string;
    titleEn: string;
    descVi: string;
    descEn: string;
  }
> = {
  1: {
    level: 'Pre A1',
    titleVi: 'Pre A1 - Tiền Bậc 1',
    titleEn: 'Pre A1 - Absolute Beginner',
    descVi: 'Chưa từng học tiếng Việt hoặc chỉ mới bắt đầu làm quen với bảng chữ cái.',
    descEn: 'Have never studied Vietnamese or just getting started with the alphabet.',
  },
  2: {
    level: 'A1',
    titleVi: 'A1 - Mới bắt đầu',
    titleEn: 'A1 - Beginner',
    descVi: 'Biết một vài từ vựng cơ bản và câu chào hỏi, giới thiệu bản thân đơn giản.',
    descEn: 'Know basic greetings, personal introductions, and everyday simple words.',
  },
  3: {
    level: 'A2',
    titleVi: 'A2 - Sơ cấp',
    titleEn: 'A2 - Elementary',
    descVi: 'Giao tiếp được những câu ngắn trong mua sắm, gia đình, tình huống quen thuộc.',
    descEn: 'Can communicate in routine, familiar daily situations and simple sentences.',
  },
  4: {
    level: 'B1',
    titleVi: 'B1 - Trung cấp',
    titleEn: 'B1 - Intermediate',
    descVi: 'Hiểu được ý chính, có thể tự diễn đạt suy nghĩ, sở thích và trải nghiệm.',
    descEn: 'Can understand main ideas and express opinions, travel topics and experiences.',
  },
  5: {
    level: 'B2',
    titleVi: 'B2 - Trung cao cấp',
    titleEn: 'B2 - Upper-Intermediate',
    descVi: 'Giao tiếp tự tin, trôi chảy; hiểu văn bản phức tạp và thảo luận chuyên đề.',
    descEn: 'Can interact fluently and understand complex or technical discussions.',
  },
};

function PlacementTestContent() {
  const { authStatus, loadingAuth, showSnackbar, lang, setLang, toggleTheme, isDark } = useApp();

  useEffect(() => {
    document.title =
      lang === 'vi'
        ? 'Bài kiểm tra trình độ | Vietnamese with Ryan'
        : 'Placement Test | Vietnamese with Ryan';
  }, [lang]);

  // Test taker state: 8-digit candidate number & self assessment
  const searchParams = useSearchParams();
  const [candidateNumber, setCandidateNumber] = useState('');
  const [selfRating, setSelfRating] = useState<number>(1);
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  // Auto-populate candidate number from URL (?candidate-number=xxxxxxxx)
  useEffect(() => {
    const param =
      searchParams.get('candidate-number') ||
      searchParams.get('candidate_number') ||
      searchParams.get('candidateNumber') ||
      searchParams.get('candidate');
    if (param) {
      setCandidateNumber(param.replace(/\D/g, '').slice(0, 8));
    }
  }, [searchParams]);

  const [session, setSession] = useState<PlacementTestSession | null>(null);
  const [prevConfidence, setPrevConfidence] = useState<number>(0);
  const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion | null>(null);
  const [currentAnswer, setCurrentAnswer] = useState<any>(null);
  const [lastGradeResult, setLastGradeResult] = useState<any | null>(null);

  const [starting, setStarting] = useState(false);
  const [answering, setAnswering] = useState(false);
  const [isTestComplete, setIsTestComplete] = useState(false);
  const [finalLevel, setFinalLevel] = useState<CEFRLevel | null>(null);
  const [showRestartConfirm, setShowRestartConfirm] = useState(false);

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
    const cleanedNumber = candidateNumber.replace(/\D/g, '').trim();

    if (cleanedNumber.length !== 8) {
      showSnackbar(
        lang === 'vi'
          ? 'Số báo danh phải bao gồm đúng 8 chữ số do giáo viên cấp.'
          : 'Candidate number must be exactly 8 digits provided by your teacher.',
        'error'
      );
      return;
    }

    try {
      setStarting(true);
      const recaptcha_token = await getRecaptchaToken();

      if (!recaptcha_token && !authStatus.authenticated) {
        showSnackbar(
          lang === 'vi'
            ? 'Không thể tải mã bảo mật reCAPTCHA. Vui lòng tắt tiện ích chặn quảng cáo và thử lại.'
            : 'Could not load reCAPTCHA security token. Please disable ad-blockers and try again.',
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
          candidate_number: cleanedNumber,
          recaptcha_token: recaptcha_token || undefined,
          self_rating: selfRating,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || (lang === 'vi' ? 'Không thể khởi động bài kiểm tra xếp lớp.' : 'Unable to start placement test.'));
      }

      setSession(data.session);
      setPrevConfidence(0);
      setCurrentQuestion(data.currentQuestion);
      setCurrentAnswer(null);
      setLastGradeResult(null);
      setIsTestComplete(false);
    } catch (err: any) {
      showSnackbar(`${lang === 'vi' ? 'Lỗi: ' : 'Error: '}${err.message}`, 'error');
    } finally {
      setStarting(false);
    }
  }

  async function handleSubmitAnswer() {
    if (!session || !currentQuestion) return;

    if (currentAnswer === null || currentAnswer === undefined || currentAnswer === '') {
      showSnackbar(
        lang === 'vi'
          ? 'Vui lòng chọn hoặc nhập câu trả lời trước khi tiếp tục.'
          : 'Please select or enter an answer before continuing.',
        'error'
      );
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
        throw new Error(data.error || (lang === 'vi' ? 'Lỗi gửi câu trả lời.' : 'Error submitting answer.'));
      }

      setPrevConfidence(session?.confidence ?? 0);
      setSession(data.session);
      setLastGradeResult(data.gradeResult);

      if (data.isComplete) {
        setIsTestComplete(true);
        setFinalLevel(data.finalLevel || data.session?.estimated_level || 'B1');
        showSnackbar(
          lang === 'vi'
            ? 'Đã hoàn thành bài kiểm tra xếp lớp thích ứng!'
            : 'Adaptive placement test completed successfully!',
          'success'
        );
      } else {
        setCurrentQuestion(data.nextQuestion);
        setCurrentAnswer(null);
        setLastGradeResult(null);
      }
    } catch (err: any) {
      showSnackbar(`${lang === 'vi' ? 'Lỗi: ' : 'Error: '}${err.message}`, 'error');
    } finally {
      setAnswering(false);
    }
  }

  function handleRestart() {
    setSession(null);
    setPrevConfidence(0);
    setCurrentQuestion(null);
    setCurrentAnswer(null);
    setLastGradeResult(null);
    setIsTestComplete(false);
    setFinalLevel(null);
    setSelfRating(1);
    setHoverRating(null);
  }

  if (loadingAuth) {
    return <FullPageLoader label={lang === 'vi' ? 'Đang tải...' : 'Loading...'} />;
  }

  const LanguageAndThemeControls = (
    <div className="w-full flex items-center justify-end space-x-2 pb-2">
      <div className="flex items-center space-x-1 px-1.5 py-0.5 rounded-full bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
        <button
          type="button"
          className={`text-xs font-bold px-2 py-0.5 rounded-full transition-colors cursor-pointer ${
            lang === 'vi'
              ? 'bg-[var(--app-primary)] text-white dark:text-black shadow-2xs'
              : 'text-[var(--app-text-secondary)] hover:text-[var(--app-text)]'
          }`}
          onClick={() => setLang('vi')}
        >
          VI
        </button>
        <button
          type="button"
          className={`text-xs font-bold px-2 py-0.5 rounded-full transition-colors cursor-pointer ${
            lang === 'en'
              ? 'bg-[var(--app-primary)] text-white dark:text-black shadow-2xs'
              : 'text-[var(--app-text-secondary)] hover:text-[var(--app-text)]'
          }`}
          onClick={() => setLang('en')}
        >
          EN
        </button>
      </div>

      <button
        type="button"
        onClick={toggleTheme}
        className="p-1.5 rounded-full hover:bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)] transition-colors cursor-pointer flex items-center justify-center"
        title={lang === 'vi' ? 'Đổi giao diện Sáng / Tối' : 'Toggle Dark / Light mode'}
      >
        <span className="material-symbols-outlined text-base">
          {isDark ? 'light_mode' : 'dark_mode'}
        </span>
      </button>
    </div>
  );

  // -------------------------------------------------------------
  // COMPLETED SCREEN: Certificate & CEFR scale meter (Full-page)
  // -------------------------------------------------------------
  if (isTestComplete && session) {
    const evaluatedLevel = finalLevel || session.estimated_level || 'B1';

    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {LanguageAndThemeControls}
        <div className="w-full p-8 sm:p-12 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xl text-center space-y-6">
          <div className="w-20 h-20 rounded-full mx-auto flex items-center justify-center text-4xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)]">
            <span className="material-symbols-outlined text-5xl">military_tech</span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[var(--app-title)]">
              {lang === 'vi' ? 'Chứng Nhận Trình Độ Tiếng Việt' : 'Certificate of Vietnamese Proficiency'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] mt-2 font-medium">
              <strong className="text-[var(--app-title)]">{session.student_name || (lang === 'vi' ? 'Học sinh' : 'Student')}</strong>
              {session.candidate_number && (
                <span> • {lang === 'vi' ? 'Số báo danh: ' : 'Candidate #: '}<strong>{session.candidate_number}</strong></span>
              )}
              {lang === 'vi' ? ' • Chuẩn hóa theo EduCAT IRT & MFI' : ' • Standardized via EduCAT IRT & MFI'}
            </p>
          </div>

          {/* CEFR Level Badge */}
          <div className="inline-flex flex-col items-center justify-center p-6 rounded-3xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] min-w-[220px]">
            <span className="text-xs font-bold text-[var(--app-text-secondary)] uppercase tracking-wider mb-1">
              {lang === 'vi' ? 'Khung Tham Chiếu Châu Âu (CEFR)' : 'Common European Framework (CEFR)'}
            </span>
            <span className="text-5xl font-black px-6 py-2 rounded-2xl bg-[var(--app-primary)] text-white dark:text-black shadow-md">
              {evaluatedLevel}
            </span>
            <span className="text-xs font-semibold text-[var(--app-text-primary)] mt-3">
              {lang === 'vi' ? 'Chỉ số năng lực θ: ' : 'Ability Index θ: '}<strong>{Number(session.current_theta).toFixed(2)}</strong>
            </span>
          </div>

          {/* Scale Meter (Pre A1 to C2) */}
          <div className="max-w-lg mx-auto pt-4">
            <div className="flex items-center justify-between text-[11px] font-bold text-[var(--app-text-secondary)] mb-2 px-1">
              <span>Pre A1</span>
              <span>A1</span>
              <span>A2</span>
              <span>B1</span>
              <span>B2</span>
              <span>C1</span>
              <span>C2</span>
            </div>
            <div className="grid grid-cols-7 gap-1 h-3.5 rounded-full overflow-hidden bg-[var(--md-sys-color-surface-container)] p-0.5 border border-[var(--app-border)]">
              {['Pre A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => {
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
                {lang === 'vi' ? 'Số câu đã làm' : 'Questions Answered'}
              </span>
              <span className="text-lg font-black text-[var(--app-title)]">
                {session.questions_administered?.length || 0} {lang === 'vi' ? 'câu' : 'questions'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)]">
              <span className="text-[11px] text-[var(--app-text-secondary)] font-semibold block">
                {lang === 'vi' ? 'Số câu đúng' : 'Correct Answers'}
              </span>
              <span className="text-lg font-black text-[var(--app-primary)]">
                {session.score} {lang === 'vi' ? 'câu' : 'correct'}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] col-span-2 sm:col-span-1">
              <span className="text-[11px] text-[var(--app-text-secondary)] font-semibold block">
                {lang === 'vi' ? 'Độ chuẩn xác EduCAT' : 'EduCAT Precision'}
              </span>
              <span className="text-lg font-black text-[var(--app-title)]">
                {session.confidence ? `${session.confidence}%` : '≥ 95%'}
              </span>
            </div>
          </div>

          {/* Actions: Clean standalone actions without Classroom or attempts */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <MdFilledButton
              type="button"
              onClick={handleRestart}
            >
              <span className="material-symbols-outlined" slot="icon">refresh</span>
              {lang === 'vi' ? 'Làm lại bài kiểm tra' : 'Retake Placement Test'}
            </MdFilledButton>

            <MdOutlinedButton
              type="button"
              onClick={() => window.print()}
            >
              <span className="material-symbols-outlined" slot="icon">print</span>
              {lang === 'vi' ? 'In / Lưu kết quả' : 'Print / Save Results'}
            </MdOutlinedButton>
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
    const currentConfidence = session.confidence ?? 0;
    const confidenceDiff =
      session.questions_administered && session.questions_administered.length > 0
        ? currentConfidence - prevConfidence
        : 0;

    return (
      <div className="min-h-screen w-full flex flex-col justify-center max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
        {LanguageAndThemeControls}
        <div className="p-5 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="px-3 py-1 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-xs font-black">
              {lang === 'vi' ? `Câu ${questionIndex}` : `Question ${questionIndex}`}
            </span>
            <div className="flex items-center space-x-1.5 text-xs font-bold">
              {session.student_name && (
                <span className="text-[var(--app-title)]">{session.student_name}</span>
              )}
              {session.candidate_number && (
                <span className="text-[var(--app-text-secondary)]">
                  (SBD: <strong className="text-[var(--app-title)]">{session.candidate_number}</strong>)
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <span className="px-3 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] text-xs font-bold text-[var(--app-text-secondary)]">
              {lang === 'vi' ? 'Ước lượng: ' : 'Estimated: '}<strong className="text-[var(--app-primary)]">{session.estimated_level}</strong>
            </span>
            <button
              type="button"
              onClick={() => setShowRestartConfirm(true)}
              className="text-xs font-bold text-[var(--app-text-secondary)] hover:text-[var(--app-primary)] flex items-center space-x-1 cursor-pointer"
              title={lang === 'vi' ? 'Làm lại từ đầu' : 'Restart from beginning'}
            >
              <span className="material-symbols-outlined text-sm">restart_alt</span>
              <span>{lang === 'vi' ? 'Làm lại' : 'Restart'}</span>
            </button>
          </div>
        </div>

        {/* Dynamic EduCAT Adaptive Progress & Confidence Bar */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <div className="flex items-center space-x-2 text-[var(--app-title)]">
              <span className="material-symbols-outlined text-lg text-[var(--app-primary)]">
                psychology
              </span>
              <span>
                {lang === 'vi' ? 'Tiến trình hội tụ thích ứng (EduCAT)' : 'Adaptive Confidence (EduCAT)'}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              {session.questions_administered && session.questions_administered.length > 0 && confidenceDiff !== 0 && (
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center space-x-0.5 ${
                    confidenceDiff > 0
                      ? 'bg-green-500/10 text-green-700 dark:text-green-300'
                      : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  <span className="material-symbols-outlined text-xs">
                    {confidenceDiff > 0 ? 'trending_up' : 'trending_down'}
                  </span>
                  <span>{confidenceDiff > 0 ? `+${confidenceDiff}%` : `${confidenceDiff}%`}</span>
                </span>
              )}
              <span className="text-sm font-black text-[var(--app-primary)]">
                {currentConfidence}%
              </span>
            </div>
          </div>

          {/* Animated Progress Bar */}
          <div className="w-full bg-[var(--md-sys-color-surface-container)] rounded-full h-3 overflow-hidden border border-[var(--app-border)] p-0.5">
            <div
              className="h-full rounded-full bg-[var(--app-primary)] transition-all duration-700 ease-out shadow-xs"
              style={{ width: `${Math.max(4, currentConfidence)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-[var(--app-text-secondary)]">
            <span>
              {lang === 'vi'
                ? 'Độ tin cậy đo lường tự động tăng/giảm theo độ nhất quán của câu trả lời'
                : 'Measurement confidence dynamically adjusts based on response consistency'}
            </span>
            <span className="font-semibold text-[var(--app-text-primary)]">
              {lang === 'vi' ? 'Hội tụ: ≥ 90%' : 'Convergence: ≥ 90%'}
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-md space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--app-border)]">
            <span className="font-bold text-sm text-[var(--app-title)]">
              {lang === 'vi' ? 'Nội dung câu hỏi' : 'Question Content'}
            </span>
            <MdAssistChip className="md-chip-level" label={currentQuestion.level}>
              <span className="material-symbols-outlined" slot="icon">signal_cellular_alt</span>
            </MdAssistChip>
          </div>

          <div className="font-bold text-lg text-[var(--app-title)] leading-snug">
            {isHtml(currentQuestion.title) ? (
              <Md3RichTextViewer content={currentQuestion.title} />
            ) : (
              <h3>{currentQuestion.title}</h3>
            )}
          </div>

          <QuestionRenderer
            question={currentQuestion}
            value={currentAnswer}
            onChange={(val) => setCurrentAnswer(val)}
            disabled={answering}
            result={lastGradeResult}
          />
        </div>

        <div className="flex justify-end">
          <MdFilledButton
            type="button"
            disabled={answering || currentAnswer === null || currentAnswer === undefined}
            onClick={handleSubmitAnswer}
          >
            {answering ? (
              <span>{lang === 'vi' ? 'Đang tính toán CAT...' : 'Calculating CAT...'}</span>
            ) : (
              <>
                <span>{lang === 'vi' ? 'Tiếp tục câu tiếp theo' : 'Continue to next question'}</span>
                <span className="material-symbols-outlined" slot="icon">arrow_forward</span>
              </>
            )}
          </MdFilledButton>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // WELCOME SCREEN: Full-page test taker start screen
  // -------------------------------------------------------------
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center space-y-6">
      {LanguageAndThemeControls}
      <div className="w-20 h-20 rounded-3xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shadow-md">
        <span className="material-symbols-outlined text-5xl">quiz</span>
      </div>

      <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--app-title)]">
        {lang === 'vi' ? 'Bài kiểm tra trình độ' : 'Placement Test'}
      </h1>

      {/* Candidate Number Form */}
      <form
        onSubmit={handleStartTest}
        className="w-full p-6 sm:p-8 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-md space-y-5 text-left"
      >
        <MdFilledTextField
          label={lang === 'vi' ? 'Số báo danh (8 chữ số) *' : 'Candidate Number (8 digits) *'}
          required
          autoFocus
          value={candidateNumber}
          onInput={(e: any) => {
            const digits = e.target.value.replace(/\D/g, '').slice(0, 8);
            setCandidateNumber(digits);
          }}
          placeholder="Ví dụ: 87219453"
          maxLength={8}
          style={{ width: '100%' }}
        />

        {/* 5-Star Self Assessment Section */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] space-y-3">
          <label className="block text-xs font-bold text-[var(--app-title)]">
            {lang === 'vi'
              ? 'Tự đánh giá năng lực tiếng Việt của bạn:'
              : 'Self-assess your Vietnamese proficiency:'}
          </label>

          <div className="flex items-center space-x-1 sm:space-x-2">
            {[1, 2, 3, 4, 5].map((star) => {
              const activeRating = hoverRating !== null ? hoverRating : selfRating;
              const isFilled = star <= activeRating;

              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => setSelfRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(null)}
                  className="p-1 rounded-xl hover:scale-110 active:scale-95 transition-all cursor-pointer focus:outline-hidden"
                  title={`${star} ${lang === 'vi' ? 'sao' : 'stars'} = ${STAR_LEVEL_INFO[star].level}`}
                >
                  <span
                    className={`material-symbols-outlined text-3xl sm:text-4xl transition-colors ${
                      isFilled
                        ? 'text-amber-400 fill-current'
                        : 'text-[var(--app-border)] hover:text-amber-300'
                    }`}
                    style={{ fontVariationSettings: isFilled ? "'FILL' 1" : "'FILL' 0" }}
                  >
                    star
                  </span>
                </button>
              );
            })}

            <span className="ml-2 px-2.5 py-1 rounded-full text-xs font-black bg-[var(--app-primary)] text-white dark:text-black shadow-xs">
              {STAR_LEVEL_INFO[selfRating].level}
            </span>
          </div>

          {/* Level summary card */}
          <div className="p-3 rounded-xl bg-[var(--app-card-bg)] border border-[var(--app-border)]">
            <div className="font-bold text-xs text-[var(--app-title)]">
              {selfRating} {lang === 'vi' ? 'sao' : 'stars'}:{' '}
              {lang === 'vi'
                ? STAR_LEVEL_INFO[selfRating].titleVi
                : STAR_LEVEL_INFO[selfRating].titleEn}
            </div>
            <p className="text-[11px] text-[var(--app-text-secondary)] mt-0.5 leading-relaxed">
              {lang === 'vi'
                ? STAR_LEVEL_INFO[selfRating].descVi
                : STAR_LEVEL_INFO[selfRating].descEn}
            </p>
          </div>
        </div>

        <MdFilledButton
          type="submit"
          disabled={starting || candidateNumber.length !== 8}
          style={{ width: '100%' }}
        >
          {starting ? (
            <span>{lang === 'vi' ? 'Đang chuẩn bị câu hỏi thích ứng...' : 'Preparing adaptive test questions...'}</span>
          ) : (
            <>
              <span className="material-symbols-outlined" slot="icon">play_arrow</span>
              <span>{lang === 'vi' ? 'Bắt đầu làm bài kiểm tra' : 'Start Placement Test'}</span>
            </>
          )}
        </MdFilledButton>
      </form>

      {/* MD3 Restart Confirmation Dialog */}
      {showRestartConfirm && (
        <MdDialog
          open={showRestartConfirm}
          onClose={() => setShowRestartConfirm(false)}
          maxWidth="max-w-md"
          zIndex={150}
        >
          <div slot="headline" className="flex items-center space-x-3 text-[var(--app-title)]">
            <div className="w-10 h-10 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">restart_alt</span>
            </div>
            <span className="font-bold text-lg">
              {lang === 'vi' ? 'Làm lại bài kiểm tra?' : 'Restart Placement Test?'}
            </span>
          </div>

          <div slot="content" className="py-2 text-[var(--app-text-primary)]">
            <p className="text-sm leading-relaxed">
              {lang === 'vi'
                ? 'Bạn có chắc chắn muốn hủy lượt làm bài hiện tại để bắt đầu lại từ đầu? Mọi câu trả lời của lượt này sẽ bị đặt lại.'
                : 'Are you sure you want to cancel the current attempt and start over from the beginning? All responses in this attempt will be reset.'}
            </p>
          </div>

          <div slot="actions" className="flex items-center space-x-2 pt-2">
            <MdTextButton onClick={() => setShowRestartConfirm(false)}>
              {lang === 'vi' ? 'Tiếp tục làm' : 'Continue'}
            </MdTextButton>
            <button
              type="button"
              onClick={() => {
                setShowRestartConfirm(false);
                handleRestart();
              }}
              className="px-5 py-2.5 rounded-full font-bold text-sm bg-[var(--app-primary)] text-white dark:text-black transition-all shadow-sm active:scale-95 cursor-pointer flex items-center space-x-1.5"
            >
              <span className="material-symbols-outlined text-base">restart_alt</span>
              <span>{lang === 'vi' ? 'Bắt đầu lại' : 'Restart'}</span>
            </button>
          </div>
        </MdDialog>
      )}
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
