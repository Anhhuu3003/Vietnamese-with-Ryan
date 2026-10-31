'use client';

import React, { useState } from 'react';
import { QuizQuestion, getQuestionTypeLabel } from '@/lib/quiz-db';
import QuestionRenderer from './QuestionRenderer';
import { gradeQuestionAnswer, QuestionGradeResult } from '@/lib/quiz-grader';
import { useApp } from '@/context/AppContext';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdIconButton,
} from '@/components/md3';
import { Md3RichTextViewer } from '@/components/tiptap';

const isHtml = (str?: string | null): boolean => Boolean(str && /<[a-z][\s\S]*>/i.test(str));

interface QuestionPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  question: QuizQuestion;
}

export default function QuestionPreviewModal({
  isOpen,
  onClose,
  question,
}: QuestionPreviewModalProps) {
  const { showSnackbar, lang } = useApp();
  const [testAnswer, setTestAnswer] = useState<any>(null);
  const [gradeResult, setGradeResult] = useState<QuestionGradeResult | null>(null);
  const [checking, setChecking] = useState(false);

  if (!isOpen) return null;

  async function handleCheckAnswer() {
    try {
      setChecking(true);
      const res = await gradeQuestionAnswer(question, testAnswer);
      setGradeResult(res);
    } catch (err: any) {
      showSnackbar(
        `${lang === 'vi' ? 'Lỗi kiểm tra đáp án: ' : 'Error checking answer: '}${err.message}`,
        'error'
      );
    } finally {
      setChecking(false);
    }
  }

  function handleReset() {
    setTestAnswer(null);
    setGradeResult(null);
  }

  const marks = Number(question.content?.marks) || 1.0;
  const timeLimit = Number(question.content?.time_limit_seconds) || 30;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      {/* Student-facing Exam Canvas (Synchronized 100% with Quiz & Placement Test) */}
      <div className="bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl my-6 transition-all space-y-6">
        {/* Top Header Bar matching Exam screen */}
        <div className="flex items-center justify-between pb-4 border-b border-[var(--app-border)]">
          <div className="flex items-center space-x-2.5 flex-wrap gap-y-1.5">
            <span className="px-3.5 py-1 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-xs font-black shadow-2xs">
              {lang === 'vi' ? 'Xem trước câu hỏi' : 'Question Preview'}
            </span>

            <span className="px-3 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] text-xs font-bold text-[var(--app-text-secondary)]">
              {getQuestionTypeLabel(question.qtype, lang)}
            </span>

            <span className="px-3 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] text-xs font-bold text-[var(--app-text-secondary)]">
              {lang === 'vi' ? 'Trình độ: ' : 'Level: '}
              <strong className="text-[var(--app-primary)]">{question.level}</strong>
            </span>

            <span className="px-3 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] text-xs font-bold text-[var(--app-text-secondary)] flex items-center space-x-1">
              <span className="material-symbols-outlined text-xs">timer</span>
              <span>{timeLimit > 0 ? `${timeLimit}s` : (lang === 'vi' ? 'Không giới hạn' : 'Unlimited')}</span>
            </span>

            <span className="px-3 py-1 rounded-full bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] text-xs font-bold text-[var(--app-text-secondary)] flex items-center space-x-1">
              <span className="material-symbols-outlined text-xs text-green-600 dark:text-green-400">check</span>
              <span>{marks} {lang === 'vi' ? 'điểm' : marks === 1 ? 'point' : 'points'}</span>
            </span>
          </div>

          <MdIconButton onClick={onClose} title={lang === 'vi' ? 'Đóng' : 'Close'}>
            <span className="material-symbols-outlined text-xl">close</span>
          </MdIconButton>
        </div>

        {/* Question Prompt Title (for question types where prompt is separate from interactive body) */}
        {question.qtype !== 'fill_in_blanks' && question.qtype !== 'dropdown' && (
          <div className="font-bold text-lg sm:text-xl text-[var(--app-title)] leading-snug">
            {isHtml(question.title) ? (
              <Md3RichTextViewer content={question.title} />
            ) : (
              <h3>{question.title}</h3>
            )}
          </div>
        )}

        {/* Interactive Question Renderer Body */}
        <div className="space-y-4">
          <QuestionRenderer
            question={question}
            value={testAnswer}
            onChange={(val) => {
              setTestAnswer(val);
              setGradeResult(null);
            }}
            result={gradeResult || undefined}
          />
        </div>

        {/* Action Buttons: Reset & Check Answer */}
        <div className="flex items-center justify-between pt-2 border-t border-[var(--app-border)]">
          <MdOutlinedButton
            type="button"
            onClick={handleReset}
          >
            {lang === 'vi' ? 'Làm lại từ đầu' : 'Reset'}
          </MdOutlinedButton>

          <MdFilledButton
            type="button"
            disabled={checking || testAnswer === null || testAnswer === undefined}
            onClick={handleCheckAnswer}
          >
            <span className="material-symbols-outlined" slot="icon">verified</span>
            <span>
              {checking
                ? lang === 'vi'
                  ? 'Đang kiểm tra...'
                  : 'Checking...'
                : lang === 'vi'
                ? 'Kiểm tra đáp án'
                : 'Check Answer'}
            </span>
          </MdFilledButton>
        </div>

        {/* Collapsible Technical Parameters for Teacher Inspection */}
        <details className="text-sm text-[var(--app-text-secondary)] cursor-pointer pt-2">
          <summary className="font-bold text-sm text-[var(--app-title)] hover:text-[var(--app-primary)] transition-colors flex items-center space-x-1.5 py-1">
            <span className="material-symbols-outlined text-sm">analytics</span>
            <span>{lang === 'vi' ? 'Thông số kỹ thuật EduCAT IRT & Đáp án' : 'EduCAT IRT Parameters & Solution'}</span>
          </summary>
          <div className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] mt-2 space-y-2">
            <div className="grid grid-cols-3 gap-2 font-medium">
              <div>
                {lang === 'vi' ? 'Độ phân biệt a: ' : 'Discrimination a: '}
                <strong className="text-[var(--app-text-primary)]">
                  {Number(question.cat_a).toFixed(2)}
                </strong>
              </div>
              <div>
                {lang === 'vi' ? 'Độ khó b: ' : 'Difficulty b: '}
                <strong className="text-[var(--app-text-primary)]">
                  {Number(question.cat_b).toFixed(2)}
                </strong>
              </div>
              <div>
                {lang === 'vi' ? 'Đoán mò c: ' : 'Guessing c: '}
                <strong className="text-[var(--app-text-primary)]">
                  {Number(question.cat_c).toFixed(2)}
                </strong>
              </div>
            </div>
            {(() => {
              const explanationText = question.content?.explanation || question.explanation;
              const hintText = question.content?.hint || question.hint;

              return (
                <>
                  {hintText && (
                    <div className="pt-2 border-t border-[var(--app-border)]">
                      <strong className="text-amber-600 dark:text-amber-400">
                        {lang === 'vi' ? 'Gợi ý: ' : 'Hint: '}
                      </strong>
                      {isHtml(hintText) ? (
                        <div className="mt-1">
                          <Md3RichTextViewer content={hintText} />
                        </div>
                      ) : (
                        <span>{hintText}</span>
                      )}
                    </div>
                  )}

                  {explanationText && (
                    <div className="pt-2 border-t border-[var(--app-border)]">
                      <strong className="text-[var(--app-title)]">
                        {lang === 'vi' ? 'Giải thích chi tiết: ' : 'Detailed Explanation: '}
                      </strong>
                      {isHtml(explanationText) ? (
                        <div className="mt-1">
                          <Md3RichTextViewer content={explanationText} />
                        </div>
                      ) : (
                        <span>{explanationText}</span>
                      )}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </details>
      </div>
    </div>
  );
}
