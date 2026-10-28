'use client';

import React, { useState } from 'react';
import { QuizQuestion } from '@/lib/quiz-db';
import QuestionRenderer from './QuestionRenderer';
import { gradeQuestionAnswer, QuestionGradeResult } from '@/lib/quiz-grader';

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
      alert(`Lỗi kiểm tra đáp án: ${err.message}`);
    } finally {
      setChecking(false);
    }
  }

  function handleReset() {
    setTestAnswer(null);
    setGradeResult(null);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl my-8 transition-all">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[var(--app-border)] mb-5">
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">visibility</span>
            </div>
            <div>
              <h3 className="font-bold text-lg text-[var(--app-title)]">
                Xem trước câu hỏi (Preview)
              </h3>
              <div className="flex items-center space-x-2 mt-0.5">
                <span className="px-2 py-0.5 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-[10px] font-bold">
                  {question.level}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)] text-[10px] font-bold border border-[var(--app-border)]">
                  {question.qtype}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)]"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Interactive Question Card */}
        <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-1">
          <div className="p-6 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] space-y-4 shadow-2xs">
            <h4 className="font-bold text-base text-[var(--app-title)] leading-snug">
              {question.title}
            </h4>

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

          {/* Test Check & Reset Action Buttons */}
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 rounded-full border border-[var(--app-border)] text-xs font-bold hover:bg-[var(--md-sys-color-surface-container)] cursor-pointer text-[var(--app-text-secondary)]"
            >
              Làm lại từ đầu
            </button>

            <button
              type="button"
              disabled={checking || testAnswer === null || testAnswer === undefined}
              onClick={handleCheckAnswer}
              className="px-6 py-2.5 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-xs font-bold shadow-sm hover:opacity-95 disabled:opacity-40 cursor-pointer flex items-center space-x-1.5 transition-all"
            >
              <span className="material-symbols-outlined text-sm">verified</span>
              <span>{checking ? 'Đang chấm...' : 'Kiểm tra đáp án'}</span>
            </button>
          </div>

          {/* Parameters & Solution Accordion */}
          <div className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] text-xs space-y-2">
            <div className="font-bold text-[var(--app-title)] flex items-center space-x-1.5">
              <span className="material-symbols-outlined text-sm text-[var(--app-primary)]">
                analytics
              </span>
              <span>Thông số kỹ thuật EduCAT IRT:</span>
            </div>
            <div className="grid grid-cols-3 gap-2 font-medium text-[var(--app-text-secondary)]">
              <div>
                Độ phân biệt (a): <strong className="text-[var(--app-text-primary)]">{Number(question.cat_a).toFixed(2)}</strong>
              </div>
              <div>
                Độ khó (b): <strong className="text-[var(--app-text-primary)]">{Number(question.cat_b).toFixed(2)}</strong>
              </div>
              <div>
                Đoán mò (c): <strong className="text-[var(--app-text-primary)]">{Number(question.cat_c).toFixed(2)}</strong>
              </div>
            </div>
            {question.explanation && (
              <div className="pt-2 border-t border-[var(--app-border)] text-[var(--app-text-secondary)]">
                <strong className="text-[var(--app-title)]">Giải thích chi tiết:</strong> {question.explanation}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
