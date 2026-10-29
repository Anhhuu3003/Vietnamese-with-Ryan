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
  MdChipSet,
  MdAssistChip,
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
                {lang === 'vi' ? 'Xem trước câu hỏi (Preview)' : 'Question Preview'}
              </h3>
              <MdChipSet className="mt-1">
                <MdAssistChip className="md-chip-level" label={question.level}>
                  <span className="material-symbols-outlined" slot="icon">signal_cellular_alt</span>
                </MdAssistChip>
                <MdAssistChip className="md-chip-qtype" label={getQuestionTypeLabel(question.qtype, lang)}>
                  <span className="material-symbols-outlined" slot="icon">quiz</span>
                </MdAssistChip>
              </MdChipSet>
            </div>
          </div>

          <MdIconButton onClick={onClose}>
            <span className="material-symbols-outlined text-xl">close</span>
          </MdIconButton>
        </div>

        {/* Interactive Question Card */}
        <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-1">
          <div className="p-6 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] space-y-4 shadow-2xs">
            <div className="font-bold text-base text-[var(--app-title)] leading-snug">
              {isHtml(question.title) ? (
                <Md3RichTextViewer content={question.title} />
              ) : (
                <h4>{question.title}</h4>
              )}
            </div>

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
              {checking
                ? lang === 'vi'
                  ? 'Đang chấm...'
                  : 'Checking...'
                : lang === 'vi'
                ? 'Kiểm tra đáp án'
                : 'Check Answer'}
            </MdFilledButton>
          </div>

          {/* Parameters & Solution Accordion */}
          <div className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] text-xs space-y-2">
            <div className="font-bold text-[var(--app-title)] flex items-center space-x-1.5">
              <span className="material-symbols-outlined text-sm text-[var(--app-primary)]">
                analytics
              </span>
              <span>
                {lang === 'vi'
                  ? 'Thông số kỹ thuật EduCAT IRT:'
                  : 'EduCAT IRT Technical Parameters:'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 font-medium text-[var(--app-text-secondary)]">
              <div>
                {lang === 'vi' ? 'Độ phân biệt (a): ' : 'Discrimination (a): '}
                <strong className="text-[var(--app-text-primary)]">
                  {Number(question.cat_a).toFixed(2)}
                </strong>
              </div>
              <div>
                {lang === 'vi' ? 'Độ khó (b): ' : 'Difficulty (b): '}
                <strong className="text-[var(--app-text-primary)]">
                  {Number(question.cat_b).toFixed(2)}
                </strong>
              </div>
              <div>
                {lang === 'vi' ? 'Đoán mò (c): ' : 'Guessing (c): '}
                <strong className="text-[var(--app-text-primary)]">
                  {Number(question.cat_c).toFixed(2)}
                </strong>
              </div>
            </div>
            {question.explanation && (
              <div className="pt-2 border-t border-[var(--app-border)] text-[var(--app-text-secondary)]">
                <strong className="text-[var(--app-title)]">
                  {lang === 'vi' ? 'Giải thích chi tiết: ' : 'Detailed Explanation: '}
                </strong>
                {question.explanation}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
