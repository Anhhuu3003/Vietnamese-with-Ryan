'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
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
  MdAssistChip,
} from '@/components/md3';
import { Md3RichTextViewer } from '@/components/tiptap';

const isHtml = (str?: string | null): boolean => Boolean(str && /<[a-z][\s\S]*>/i.test(str));

const RECAPTCHA_SITE_KEY =
  process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '6LdivAUuAAAAAAAMGpjI_hUjO26USEgA1V_1ubc4';

/**
 * OTP-style Candidate Number Input component for 8 digits.
 * Supports auto-focus next, backspace navigation, left/right arrows, and paste.
 */
function OtpCandidateInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 8 }, (_, i) => value[i] || '');

  function handleDigitChange(index: number, e: React.ChangeEvent<HTMLInputElement>) {
    const rawVal = e.target.value;
    const cleanDigits = rawVal.replace(/\D/g, '');

    if (!cleanDigits) {
      const newDigits = [...digits];
      newDigits[index] = '';
      onChange(newDigits.join('').trim());
      return;
    }

    if (cleanDigits.length > 1) {
      const remaining = cleanDigits.slice(0, 8);
      onChange(remaining);
      const nextIdx = Math.min(7, remaining.length);
      inputRefs.current[nextIdx]?.focus();
      return;
    }

    const newDigits = [...digits];
    newDigits[index] = cleanDigits;
    const full = newDigits.join('');
    onChange(full);

    if (index < 7) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 7) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 8);
    if (pasteData) {
      onChange(pasteData);
      const nextIdx = Math.min(7, pasteData.length);
      inputRefs.current[nextIdx]?.focus();
    }
  }

  return (
    <div
      className="flex items-center justify-center gap-1.5 sm:gap-2.5 select-none"
      onPaste={handlePaste}
    >
      {digits.map((digit, idx) => (
        <React.Fragment key={idx}>
          {idx === 4 && (
            <span className="text-[var(--app-border)] font-bold text-lg select-none px-0.5">
              -
            </span>
          )}
          <input
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={1}
            disabled={disabled}
            value={digit}
            onChange={(e) => handleDigitChange(idx, e)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            className="w-9 h-12 sm:w-11 sm:h-14 rounded-xl text-center text-xl sm:text-2xl font-bold bg-[var(--md-sys-color-surface-container)] text-[var(--app-title)] border-2 border-[var(--app-border)] focus:border-[var(--app-primary)] focus:outline-hidden transition-all shadow-2xs disabled:opacity-50"
          />
        </React.Fragment>
      ))}
    </div>
  );
}

function PlacementTestContent() {
  const { authStatus, loadingAuth, showSnackbar, lang, setLang, toggleTheme, isDark } = useApp();

  useEffect(() => {
    document.title =
      lang === 'vi'
        ? 'Bài kiểm tra trình độ | Vietnamese with Ryan'
        : 'Placement Test | Vietnamese with Ryan';
  }, [lang]);

  const searchParams = useSearchParams();

  // Candidate state
  const [candidateNumber, setCandidateNumber] = useState('');
  const [isFromUrl, setIsFromUrl] = useState(false);
  const [candidateInfo, setCandidateInfo] = useState<{
    id: string;
    candidate_number: string;
    student_name: string;
    status: string;
  } | null>(null);
  const [isVerifyingCandidate, setIsVerifyingCandidate] = useState(false);
  const [candidateError, setCandidateError] = useState<string | null>(null);

  // Self-assessment state (Question 1)
  const [isSelfAssessing, setIsSelfAssessing] = useState(false);
  const [selfRating, setSelfRating] = useState<number>(1);
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  // Active test & CAT state
  const [session, setSession] = useState<PlacementTestSession | null>(null);
  const [prevConfidence, setPrevConfidence] = useState<number>(0);
  const [currentQuestion, setCurrentQuestion] = useState<QuizQuestion | null>(null);
  const [currentAnswer, setCurrentAnswer] = useState<any>(null);
  const [lastGradeResult, setLastGradeResult] = useState<any | null>(null);

  const [starting, setStarting] = useState(false);
  const [answering, setAnswering] = useState(false);
  const [isTestComplete, setIsTestComplete] = useState(false);
  const [finalLevel, setFinalLevel] = useState<CEFRLevel | null>(null);

  // Auto-lookup candidate if present in URL
  useEffect(() => {
    const param =
      searchParams.get('candidate-number') ||
      searchParams.get('candidate_number') ||
      searchParams.get('candidateNumber') ||
      searchParams.get('candidate');

    if (param) {
      const cleaned = param.replace(/\D/g, '').slice(0, 8);
      setCandidateNumber(cleaned);
      if (cleaned.length === 8) {
        setIsFromUrl(true);
        verifyCandidate(cleaned);
      }
    }
  }, [searchParams]);

  async function verifyCandidate(num: string) {
    try {
      setIsVerifyingCandidate(true);
      setCandidateError(null);
      const res = await fetch(`/api/placement-test?candidateNumber=${encodeURIComponent(num)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error ||
            (lang === 'vi'
              ? 'Số báo danh không hợp lệ hoặc chưa được giáo viên cấp.'
              : 'Candidate number is invalid or not yet issued.')
        );
      }
      setCandidateInfo(data.candidate);

      // If already completed, directly show their final result screen (no retake allowed)
      if (data.candidate?.status === 'completed') {
        const sessRes = await fetch(`/api/placement-test?sessionId=${data.candidate.id}`);
        const sessData = await sessRes.json();
        if (sessRes.ok && sessData.session) {
          setSession(sessData.session);
          setFinalLevel(sessData.session.estimated_level || 'B1');
          setIsTestComplete(true);
        }
      }
    } catch (err: any) {
      setCandidateInfo(null);
      setCandidateError(err.message);
    } finally {
      setIsVerifyingCandidate(false);
    }
  }

  function handleCandidateDigitsChange(val: string) {
    setCandidateNumber(val);
    setCandidateError(null);
    if (val.length === 8) {
      verifyCandidate(val);
    } else {
      setCandidateInfo(null);
    }
  }

  async function getRecaptchaToken(): Promise<string | null> {
    if (typeof window === 'undefined') return null;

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

  function handleProceedToSelfAssessment() {
    if (!candidateInfo) {
      showSnackbar(
        lang === 'vi'
          ? 'Vui lòng nhập đúng 8 chữ số số báo danh do giáo viên cấp.'
          : 'Please enter a valid 8-digit candidate number issued by your teacher.',
        'error'
      );
      return;
    }
    setIsSelfAssessing(true);
  }

  async function handleStartCatTest() {
    if (!candidateInfo) return;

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
          candidate_number: candidateInfo.candidate_number,
          recaptcha_token: recaptcha_token || undefined,
          self_rating: selfRating,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error ||
            (lang === 'vi'
              ? 'Không thể khởi động bài kiểm tra xếp lớp.'
              : 'Unable to start placement test.')
        );
      }

      setIsSelfAssessing(false);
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
        throw new Error(
          data.error || (lang === 'vi' ? 'Lỗi gửi câu trả lời.' : 'Error submitting answer.')
        );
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
    const finalStudentName =
      session.student_name || candidateInfo?.student_name || (lang === 'vi' ? 'Học sinh' : 'Student');
    const finalCandidateNum =
      session.candidate_number || candidateInfo?.candidate_number || candidateNumber;

    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {LanguageAndThemeControls}
        <div className="w-full p-8 sm:p-12 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xl text-center space-y-6">
          <div className="w-20 h-20 rounded-full mx-auto flex items-center justify-center text-4xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)]">
            <span className="material-symbols-outlined text-5xl">military_tech</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-sm sm:text-base font-bold uppercase tracking-wider text-[var(--app-text-secondary)]">
              {lang === 'vi' ? 'Chứng nhận trình độ tiếng Việt' : 'Certificate of Vietnamese Proficiency'}
            </h1>
            <div className="flex flex-col items-center justify-center space-y-2">
              <h2 className="text-3xl sm:text-5xl font-black text-[var(--app-title)] tracking-tight">
                {finalStudentName}
              </h2>
              {finalCandidateNum && (
                <div className="flex justify-center pt-0.5">
                  <MdAssistChip
                    className="md-chip-meta pointer-events-none cursor-default select-none"
                    label={finalCandidateNum}
                  >
                    <span className="material-symbols-outlined" slot="icon">badge</span>
                  </MdAssistChip>
                </div>
              )}
            </div>
          </div>

          {/* CEFR Level Badge */}
          <div className="inline-flex flex-col items-center justify-center p-6 rounded-3xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] min-w-[200px]">
            <span className="text-xs font-bold text-[var(--app-text-secondary)] uppercase tracking-wider mb-2">
              CEFR level
            </span>
            <span className="text-5xl font-black px-6 py-2 rounded-2xl bg-[var(--app-primary)] text-white dark:text-black shadow-md">
              {evaluatedLevel}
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
          <div className="grid grid-cols-2 gap-4 max-w-sm sm:max-w-md mx-auto pt-2 text-left">
            <div className="p-3 rounded-xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)]">
              <span className="text-[11px] text-[var(--app-text-secondary)] font-semibold block">
                {lang === 'vi' ? 'Số câu đã làm' : 'Questions Answered'}
              </span>
              <span className="text-lg font-black text-[var(--app-title)]">
                {(session.questions_administered?.length || 0) + 1} {lang === 'vi' ? 'câu' : 'questions'}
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
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // ACTIVE TEST QUESTION SCREEN (Full-page, Question 2+)
  // Prominent candidate name & SBD MD3 chip at top during test
  // -------------------------------------------------------------
  if (session && currentQuestion) {
    const questionIndex = (session.questions_administered?.length || 0) + 2;
    const currentConfidence = session.confidence ?? 0;
    const confidenceDiff =
      session.questions_administered && session.questions_administered.length > 0
        ? currentConfidence - prevConfidence
        : 0;

    const displayName =
      session.student_name || candidateInfo?.student_name || (lang === 'vi' ? 'Học sinh' : 'Student');
    const displayCandidateNumber =
      session.candidate_number || candidateInfo?.candidate_number || candidateNumber;

    return (
      <div className="min-h-screen w-full flex flex-col justify-center max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
        {LanguageAndThemeControls}

        {/* Candidate Header: Prominent Name & Candidate Number with MD3 Chip */}
        <div className="p-6 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--app-title)]">
            {displayName}
          </h2>
          {displayCandidateNumber && (
            <div className="flex justify-center pt-1">
              <MdAssistChip
                className="md-chip-meta pointer-events-none cursor-default select-none"
                label={`${lang === 'vi' ? 'Số báo danh: ' : 'Candidate #: '}${displayCandidateNumber}`}
              >
                <span className="material-symbols-outlined" slot="icon">badge</span>
              </MdAssistChip>
            </div>
          )}
        </div>

        {/* Question Header Bar */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs flex items-center justify-between">
          <span className="px-3.5 py-1 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-xs font-black">
            {lang === 'vi' ? `Câu ${questionIndex}` : `Question ${questionIndex}`}
          </span>

          <span className="px-3 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] text-xs font-bold text-[var(--app-text-secondary)]">
            {lang === 'vi' ? 'Ước lượng: ' : 'Estimated: '}
            <strong className="text-[var(--app-primary)]">{session.estimated_level}</strong>
          </span>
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
  // STEP 1: SELF ASSESSMENT (First question after clicking Start)
  // Prominent candidate name & SBD MD3 chip at top during test
  // Only stars - NO level chip, NO extra text descriptions
  // -------------------------------------------------------------
  if (isSelfAssessing && candidateInfo) {
    return (
      <div className="min-h-screen w-full flex flex-col justify-center max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
        {LanguageAndThemeControls}

        {/* Candidate Header: Prominent Name & Candidate Number with MD3 Chip */}
        <div className="p-6 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--app-title)]">
            {candidateInfo.student_name}
          </h2>
          <div className="flex justify-center pt-1">
            <MdAssistChip
              className="md-chip-meta pointer-events-none cursor-default select-none"
              label={`${lang === 'vi' ? 'Số báo danh: ' : 'Candidate #: '}${candidateInfo.candidate_number}`}
            >
              <span className="material-symbols-outlined" slot="icon">badge</span>
            </MdAssistChip>
          </div>
        </div>

        {/* Question Header Bar */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs flex items-center justify-between">
          <span className="px-3.5 py-1 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-xs font-black">
            {lang === 'vi' ? 'Câu 1' : 'Question 1'}
          </span>
          <span className="text-xs font-bold text-[var(--app-text-secondary)]">
            {lang === 'vi' ? 'Tự đánh giá ban đầu' : 'Initial Self-Assessment'}
          </span>
        </div>

        {/* Question Content Box */}
        <div className="p-6 sm:p-10 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-md space-y-8 text-center">
          <div className="space-y-2">
            <h3 className="font-bold text-xl sm:text-2xl text-[var(--app-title)]">
              {lang === 'vi'
                ? 'Tự đánh giá năng lực tiếng Việt của bạn'
                : 'Self-assess your Vietnamese proficiency'}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--app-text-secondary)]">
              {lang === 'vi'
                ? 'Chọn mức độ số sao bạn tự tin khi sử dụng tiếng Việt:'
                : 'Select the number of stars matching your confidence in Vietnamese:'}
            </p>
          </div>

          {/* 5 Stars ONLY: No level chips, no extra descriptions */}
          <div className="py-4 flex items-center justify-center space-x-2 sm:space-x-3">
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
                  className="p-1 sm:p-2 rounded-2xl hover:scale-110 active:scale-95 transition-all cursor-pointer focus:outline-hidden"
                  aria-label={`${star} star`}
                >
                  <span
                    className={`material-symbols-outlined text-4xl sm:text-5xl transition-colors ${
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
          </div>
        </div>

        {/* Action Footer */}
        <div className="flex justify-end">
          <MdFilledButton
            type="button"
            disabled={starting}
            onClick={handleStartCatTest}
          >
            {starting ? (
              <span>
                {lang === 'vi'
                  ? 'Đang chuẩn bị câu hỏi thích ứng...'
                  : 'Preparing adaptive questions...'}
              </span>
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

      {/* CASE 1: Candidate number provided via URL */}
      {isFromUrl ? (
        <div className="w-full p-6 sm:p-8 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-md space-y-6 text-center">
          {isVerifyingCandidate ? (
            <div className="py-8 flex flex-col items-center justify-center space-y-2 text-[var(--app-text-secondary)] animate-pulse">
              <span className="material-symbols-outlined text-3xl animate-spin">progress_activity</span>
              <p className="text-sm font-medium">
                {lang === 'vi' ? 'Đang xác thực số báo danh...' : 'Verifying candidate number...'}
              </p>
            </div>
          ) : candidateInfo ? (
            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] text-center space-y-2">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--app-title)]">
                  {candidateInfo.student_name}
                </h2>
                <div className="flex justify-center pt-1">
                  <MdAssistChip
                    className="md-chip-meta pointer-events-none cursor-default select-none"
                    label={`${lang === 'vi' ? 'Số báo danh: ' : 'Candidate #: '}${candidateInfo.candidate_number}`}
                  >
                    <span className="material-symbols-outlined" slot="icon">badge</span>
                  </MdAssistChip>
                </div>
              </div>

              {/* Only start button - cannot edit candidate number */}
              <MdFilledButton
                type="button"
                onClick={handleProceedToSelfAssessment}
                style={{ width: '100%' }}
              >
                <span className="material-symbols-outlined" slot="icon">play_arrow</span>
                <span>{lang === 'vi' ? 'Bắt đầu làm bài' : 'Start Placement Test'}</span>
              </MdFilledButton>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-center space-y-2">
                <span className="material-symbols-outlined text-3xl text-[var(--app-primary)]">
                  error
                </span>
                <p className="text-sm font-bold text-[var(--app-title)]">
                  {candidateError ||
                    (lang === 'vi'
                      ? 'Số báo danh không hợp lệ hoặc chưa được giáo viên cấp.'
                      : 'Candidate number is invalid or not yet issued.')}
                </p>
              </div>
              <MdOutlinedButton
                type="button"
                onClick={() => {
                  setIsFromUrl(false);
                  setCandidateNumber('');
                  setCandidateError(null);
                }}
              >
                <span>{lang === 'vi' ? 'Nhập số báo danh khác' : 'Enter different number'}</span>
              </MdOutlinedButton>
            </div>
          )}
        </div>
      ) : (
        /* CASE 2: Manual entry via OTP-style input */
        <div className="w-full p-6 sm:p-8 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-md space-y-6 text-center">
          <div className="space-y-3">
            <label className="block text-sm font-bold text-[var(--app-title)]">
              {lang === 'vi' ? 'Số báo danh *' : 'Candidate Number *'}
            </label>

            <OtpCandidateInput
              value={candidateNumber}
              onChange={handleCandidateDigitsChange}
              disabled={isVerifyingCandidate}
            />
          </div>

          {isVerifyingCandidate && (
            <div className="text-xs text-[var(--app-text-secondary)] flex items-center justify-center space-x-1.5 animate-pulse">
              <span className="material-symbols-outlined text-sm animate-spin">
                progress_activity
              </span>
              <span>
                {lang === 'vi' ? 'Đang kiểm tra số báo danh...' : 'Verifying candidate number...'}
              </span>
            </div>
          )}

          {candidateError && (
            <p className="text-xs font-bold text-red-600 dark:text-red-400">
              {candidateError}
            </p>
          )}

          {candidateInfo && (
            <div className="p-6 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] text-center space-y-2 animate-fadeIn">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--app-title)]">
                {candidateInfo.student_name}
              </h2>
              <div className="flex justify-center pt-1">
                <MdAssistChip
                  className="md-chip-meta pointer-events-none cursor-default select-none"
                  label={`${lang === 'vi' ? 'Số báo danh: ' : 'Candidate #: '}${candidateInfo.candidate_number}`}
                >
                  <span className="material-symbols-outlined" slot="icon">badge</span>
                </MdAssistChip>
              </div>
            </div>
          )}

          <MdFilledButton
            type="button"
            disabled={!candidateInfo || isVerifyingCandidate}
            onClick={handleProceedToSelfAssessment}
            style={{ width: '100%' }}
          >
            <span className="material-symbols-outlined" slot="icon">play_arrow</span>
            <span>{lang === 'vi' ? 'Bắt đầu làm bài' : 'Start Placement Test'}</span>
          </MdFilledButton>
        </div>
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