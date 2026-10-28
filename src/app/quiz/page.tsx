'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import {
  ClassQuizActivity,
  QuizPart,
  QuizQuestion,
} from '@/lib/quiz-db';
import QuestionRenderer from '@/components/quiz/QuestionRenderer';
import FullPageLoader from '@/components/FullPageLoader';
import StudentActivityLogin from '@/components/auth/StudentActivityLogin';

function QuizPageContent() {
  const searchParams = useSearchParams();
  const classId = searchParams.get('classId');
  const activityId = searchParams.get('activityId');
  const courseWorkId = searchParams.get('courseWorkId');

  const { authStatus, loadingAuth, showSnackbar } = useApp();

  const [activity, setActivity] = useState<ClassQuizActivity | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Student Responses: Record<string, any> -> questionId: answer
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [activePartIndex, setActivePartIndex] = useState(0);

  // Timer
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number | null>(null);

  // Submission & Results
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<any | null>(null);

  useEffect(() => {
    if (activityId || (classId && courseWorkId)) {
      loadQuiz();
    }
  }, [activityId, classId, courseWorkId]);

  // Countdown timer
  useEffect(() => {
    if (timeLeftSeconds === null || timeLeftSeconds <= 0 || submittedResult) return;
    const timer = setInterval(() => {
      setTimeLeftSeconds((prev) => {
        if (prev !== null && prev <= 1) {
          clearInterval(timer);
          handleSubmitQuiz();
          return 0;
        }
        return prev !== null ? prev - 1 : null;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeftSeconds, submittedResult]);

  async function loadQuiz() {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (activityId) params.set('id', activityId);
      if (classId) params.set('classId', classId);
      if (courseWorkId) params.set('courseWorkId', courseWorkId);

      const res = await fetch(`/api/quiz/activities?${params.toString()}`);
      if (!res.ok) {
        throw new Error('Không tìm thấy bài kiểm tra này.');
      }
      const data = await res.json();
      setActivity(data.activity);
      setQuestions(data.questions || []);

      if (data.activity?.time_limit_minutes > 0) {
        setTimeLeftSeconds(data.activity.time_limit_minutes * 60);
      }
    } catch (err: any) {
      setError(err.message || 'Lỗi tải bài kiểm tra.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitQuiz() {
    if (!activity) return;
    const studentEmail = authStatus.user?.email || 'student@vietnamesewithryan.com';
    const studentName = authStatus.user?.name || 'Học sinh';

    try {
      setSubmitting(true);
      const res = await fetch('/api/quiz/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activity_id: activity.id,
          class_id: classId || activity.class_id,
          student_email: studentEmail,
          student_name: studentName,
          student_id: authStatus.user?.userId || undefined,
          answers,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Nộp bài thất bại.');
      }

      setSubmittedResult(data);
      showSnackbar('Đã nộp bài kiểm tra thành công!', 'success');
    } catch (err: any) {
      showSnackbar(`Lỗi nộp bài: ${err.message}`, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  // Handle student authentication check
  if (!loadingAuth && !authStatus.authenticated) {
    const returnUrl = `/quiz?classId=${classId || ''}&activityId=${activityId || ''}&courseWorkId=${courseWorkId || ''}`;
    return (
      <StudentActivityLogin
        activityTitle="Bài kiểm tra (Quiz)"
        activityType="quiz"
        classId={classId}
        returnTo={returnUrl}
      />
    );
  }

  if (loading || loadingAuth) {
    return <FullPageLoader label="Đang tải bài kiểm tra..." />;
  }

  if (error || !activity) {
    return (
      <div className="w-full max-w-2xl mx-auto px-4 py-16 text-center">
        <span className="material-symbols-outlined text-6xl text-[var(--app-primary)] mb-3">
          error
        </span>
        <h2 className="text-xl font-bold text-[var(--app-title)] mb-2">
          {error || 'Bài kiểm tra không tồn tại'}
        </h2>
        <a
          href="https://classroom.google.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center space-x-2 px-6 py-3 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-xs font-bold shadow-md hover:opacity-95 mt-4"
        >
          <span className="material-symbols-outlined text-base">arrow_back</span>
          <span>Quay lại Google Classroom</span>
        </a>
      </div>
    );
  }

  const parts = activity.parts || [];
  // Rule: "Nếu chỉ có 1 part thì không hiện part."
  const isSinglePart = parts.length <= 1;
  const currentPart = parts[activePartIndex] || parts[0];

  // Map questions for current part
  const partQuestions = isSinglePart
    ? questions
    : questions.filter((q) => (currentPart?.question_ids || []).includes(q.id));

  // If submitted, show result review
  if (submittedResult) {
    const isPassed =
      activity.passing_score > 0
        ? submittedResult.percentage >= activity.passing_score
        : true;

    return (
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col space-y-6">
        {/* Results Banner */}
        <div className="p-8 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-md text-center space-y-4">
          <div
            className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center text-3xl ${
              isPassed ? 'bg-green-500/20 text-green-600' : 'bg-red-500/20 text-red-600'
            }`}
          >
            <span className="material-symbols-outlined">
              {isPassed ? 'emoji_events' : 'sentiment_dissatisfied'}
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--app-title)]">
            {isPassed ? 'Hoàn thành xuất sắc!' : 'Đã nộp bài kiểm tra'}
          </h2>

          <div className="flex flex-wrap items-center justify-center gap-6 py-4 border-y border-[var(--app-border)] max-w-md mx-auto">
            <div>
              <div className="text-2xl font-black text-[var(--app-primary)]">
                {submittedResult.score} / {submittedResult.total_points}
              </div>
              <div className="text-xs text-[var(--app-text-secondary)] font-semibold">
                Điểm số
              </div>
            </div>
            <div>
              <div className="text-2xl font-black text-[var(--app-primary)]">
                {submittedResult.percentage}%
              </div>
              <div className="text-xs text-[var(--app-text-secondary)] font-semibold">
                Tỷ lệ chính xác
              </div>
            </div>
            {submittedResult.submission?.estimated_theta !== undefined && (
              <div>
                <div className="text-2xl font-black text-[var(--app-primary)]">
                  {Number(submittedResult.submission.estimated_theta).toFixed(2)}
                </div>
                <div className="text-xs text-[var(--app-text-secondary)] font-semibold">
                  Năng lực (EduCAT θ)
                </div>
              </div>
            )}
          </div>

          <div className="pt-2">
            <a
              href="https://classroom.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-2 px-8 py-3.5 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-sm font-bold shadow-md hover:opacity-95 transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg">arrow_back</span>
              <span>Quay lại Google Classroom</span>
            </a>
          </div>
        </div>

        {/* Detailed Question Review */}
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-[var(--app-title)]">Chi tiết câu trả lời & Giải thích:</h3>
          {questions.map((q, idx) => {
            const qResult = submittedResult.results?.[q.id];
            return (
              <div
                key={q.id}
                className="p-6 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] space-y-4 shadow-2xs"
              >
                <div className="flex items-center justify-between pb-2 border-b border-[var(--app-border)]">
                  <span className="font-bold text-sm text-[var(--app-title)]">
                    Câu hỏi {idx + 1} ({q.level})
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      qResult?.isCorrect
                        ? 'bg-green-500/10 text-green-700 dark:text-green-300'
                        : 'bg-red-500/10 text-red-700 dark:text-red-300'
                    }`}
                  >
                    {qResult?.isCorrect ? 'Đúng' : 'Chưa đúng'} ({qResult?.score ?? 0}đ)
                  </span>
                </div>

                <h4 className="font-bold text-sm text-[var(--app-text-primary)]">{q.title}</h4>

                <QuestionRenderer
                  question={q}
                  value={answers[q.id]}
                  onChange={() => {}}
                  disabled={true}
                  result={qResult}
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Active Quiz View
  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col space-y-6">
      {/* Top Banner with Quiz Title & Prominent Back Button */}
      <div className="p-6 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[var(--app-title)]">
            {activity.title}
          </h1>
          {activity.description && (
            <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] mt-1 font-medium">
              {activity.description}
            </p>
          )}
        </div>

        <div className="flex items-center space-x-4 self-end sm:self-auto">
          {timeLeftSeconds !== null && (
            <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-[var(--md-sys-color-surface-container)] text-[var(--app-primary)] font-black text-sm border border-[var(--app-border)]">
              <span className="material-symbols-outlined text-base">timer</span>
              <span>
                {Math.floor(timeLeftSeconds / 60)}:
                {(timeLeftSeconds % 60).toString().padStart(2, '0')}
              </span>
            </div>
          )}

          <a
            href="https://classroom.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-full border border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] hover:bg-[var(--md-sys-color-surface-container)] text-xs font-bold transition-all"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            <span>Google Classroom</span>
          </a>
        </div>
      </div>

      {/* Parts Navigation Tabs (ONLY displayed if parts.length > 1) */}
      {!isSinglePart && (
        <div className="flex items-center space-x-2 overflow-x-auto pb-1">
          {parts.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActivePartIndex(idx)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                activePartIndex === idx
                  ? 'bg-[var(--app-primary)] text-white dark:text-black shadow-xs'
                  : 'bg-[var(--app-card-bg)] border border-[var(--app-border)] text-[var(--app-text-primary)] hover:border-[var(--app-primary)]'
              }`}
            >
              {p.title || `Phần ${idx + 1}`}
            </button>
          ))}
        </div>
      )}

      {/* Part Heading (ONLY displayed if parts.length > 1) */}
      {!isSinglePart && currentPart && (
        <div className="pb-2 border-b border-[var(--app-border)]">
          <h2 className="text-base font-bold text-[var(--app-title)]">{currentPart.title}</h2>
          {currentPart.description && (
            <p className="text-xs text-[var(--app-text-secondary)] mt-0.5">
              {currentPart.description}
            </p>
          )}
        </div>
      )}

      {/* Questions in this Part */}
      <div className="space-y-6">
        {partQuestions.map((q, idx) => (
          <div
            key={q.id}
            className="p-6 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--app-border)]">
              <span className="font-bold text-sm text-[var(--app-primary)]">
                Câu {idx + 1}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)] text-[11px] font-bold border border-[var(--app-border)]">
                {q.level}
              </span>
            </div>

            <h3 className="font-bold text-base text-[var(--app-title)] leading-snug">
              {q.title}
            </h3>

            <QuestionRenderer
              question={q}
              value={answers[q.id]}
              onChange={(val) => setAnswers({ ...answers, [q.id]: val })}
              disabled={submitting}
            />
          </div>
        ))}
      </div>

      {/* Submit Action Bar */}
      <div className="p-6 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] flex items-center justify-between shadow-md">
        <span className="text-xs text-[var(--app-text-secondary)] font-semibold">
          Đã trả lời: {Object.keys(answers).length} / {questions.length} câu hỏi
        </span>

        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmitQuiz}
          className="px-8 py-3 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-sm font-bold shadow-md hover:opacity-95 disabled:opacity-50 cursor-pointer transition-all flex items-center space-x-2"
        >
          {submitting ? (
            <span>Đang nộp bài...</span>
          ) : (
            <>
              <span>Nộp bài kiểm tra</span>
              <span className="material-symbols-outlined text-base">send</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default function QuizPage() {
  return (
    <Suspense fallback={<FullPageLoader label="Đang tải..." />}>
      <QuizPageContent />
    </Suspense>
  );
}
