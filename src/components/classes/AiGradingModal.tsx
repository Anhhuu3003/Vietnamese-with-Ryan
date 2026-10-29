'use client';

import React, { useState } from 'react';
import { useApp } from '@/context/AppContext';
import {
  MdDialog,
  MdFilledButton,
  MdOutlinedButton,
  MdTextButton,
  MdFilledTextField,
  MdAssistChip,
} from '@/components/md3';
import { AssignmentGradingResult } from '@/lib/gemini-grader';

interface AiGradingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyGrade: (grade: number, feedback?: string) => void;
  assignmentTitle: string;
  assignmentDescription?: string;
  maxPoints?: number;
  studentName?: string;
  initialContent?: string;
}

export default function AiGradingModal({
  isOpen,
  onClose,
  onApplyGrade,
  assignmentTitle,
  assignmentDescription = '',
  maxPoints = 10,
  studentName = 'Học sinh',
  initialContent = '',
}: AiGradingModalProps) {
  const { lang, showSnackbar } = useApp();

  const [content, setContent] = useState(initialContent);
  const [rubric, setRubric] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AssignmentGradingResult | null>(null);

  if (!isOpen) return null;

  async function handleGradeWithAi() {
    const trimmed = content.trim();
    if (!trimmed) {
      showSnackbar(
        lang === 'vi'
          ? 'Vui lòng dán hoặc nhập nội dung bài làm của học sinh'
          : 'Please enter or paste the student submission content',
        'error'
      );
      return;
    }

    try {
      setLoading(true);
      const res = await fetch('/api/ai/grade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'assignment',
          assignmentTitle,
          assignmentDescription,
          maxPoints,
          studentName,
          submissionContent: trimmed,
          rubric: rubric.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || (lang === 'vi' ? 'Lỗi chấm bài AI' : 'AI Grading error'));
      }

      setResult(data.result);
      showSnackbar(
        lang === 'vi'
          ? 'Gemini AI đã hoàn tất chấm bài!'
          : 'Gemini AI completed grading!',
        'success'
      );
    } catch (err: any) {
      showSnackbar(
        `${lang === 'vi' ? 'Lỗi: ' : 'Error: '}${err.message}`,
        'error'
      );
    } finally {
      setLoading(false);
    }
  }

  function handleApply() {
    if (!result) return;
    onApplyGrade(result.suggestedGrade, result.feedback);
    showSnackbar(
      lang === 'vi'
        ? `Đã áp dụng điểm ${result.suggestedGrade}/${result.maxPoints} vào ô nhập điểm!`
        : `Applied grade ${result.suggestedGrade}/${result.maxPoints}!`,
      'success'
    );
    onClose();
  }

  function handleCopyFeedback() {
    if (!result?.feedback) return;
    navigator.clipboard.writeText(result.feedback);
    showSnackbar(
      lang === 'vi' ? 'Đã sao chép nhận xét của AI!' : 'Copied AI feedback!',
      'success'
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl my-8 transition-all space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[var(--app-border)]">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">auto_awesome</span>
            </div>
            <div>
              <h3 className="font-bold text-lg text-[var(--app-title)]">
                {lang === 'vi' ? 'Chấm bài bằng Gemini AI' : 'AI Grading with Gemini'}
              </h3>
              <p className="text-xs text-[var(--app-text-secondary)] font-medium">
                {lang === 'vi' ? 'Thí sinh: ' : 'Student: '}
                <strong className="text-[var(--app-title)]">{studentName}</strong>
                {' • '}
                {lang === 'vi' ? 'Thang điểm: ' : 'Max Points: '}
                <strong className="text-[var(--app-primary)]">{maxPoints}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)] transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Assignment info */}
        <div className="p-3.5 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] text-xs space-y-1">
          <div className="font-bold text-[var(--app-title)]">{assignmentTitle}</div>
          {assignmentDescription && (
            <p className="text-[var(--app-text-secondary)] line-clamp-2 leading-relaxed">
              {assignmentDescription}
            </p>
          )}
        </div>

        {/* Submission Content Textarea */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-[var(--app-title)]">
            {lang === 'vi' ? 'Nội dung bài làm của học sinh *' : 'Student Submission Content *'}
          </label>
          <textarea
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              lang === 'vi'
                ? 'Dán nội dung bài viết, câu trả lời hoặc đoạn văn của học sinh vào đây...'
                : 'Paste student essay, writing or response here...'
            }
            className="w-full p-3.5 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] text-xs text-[var(--app-text-primary)] focus:outline-hidden focus:ring-2 focus:ring-[var(--app-primary)] transition-all leading-relaxed"
          />
        </div>

        {/* Rubric / Criteria (Optional) */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-[var(--app-title)]">
            {lang === 'vi'
              ? 'Tiêu chí chấm điểm / Rubric (Tuỳ chọn)'
              : 'Grading Criteria / Rubric (Optional)'}
          </label>
          <MdFilledTextField
            value={rubric}
            onInput={(e: any) => setRubric(e.target.value)}
            placeholder={
              lang === 'vi'
                ? 'Ví dụ: Đúng chính tả, đủ 3 ý chính, diễn đạt mạch lạc...'
                : 'e.g. Accurate spelling, covering 3 key points, coherent flow...'
            }
            style={{ width: '100%' }}
          />
        </div>

        {/* AI Result Card */}
        {result && (
          <div className="p-5 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] space-y-4 animate-in fade-in duration-300">
            {/* Score header */}
            <div className="flex items-center justify-between pb-3 border-b border-[var(--app-border)]">
              <div className="flex items-center space-x-2">
                <span className="material-symbols-outlined text-[var(--app-primary)] text-xl">
                  verified
                </span>
                <span className="font-bold text-sm text-[var(--app-title)]">
                  {lang === 'vi' ? 'Điểm đề xuất bởi Gemini AI' : 'Suggested Score by Gemini AI'}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-2xl font-black px-4 py-1 rounded-xl bg-[var(--app-primary)] text-white dark:text-black shadow-xs">
                  {result.suggestedGrade} / {result.maxPoints}
                </span>
              </div>
            </div>

            {/* Detailed Feedback */}
            <div className="space-y-1">
              <div className="text-xs font-bold text-[var(--app-title)]">
                {lang === 'vi' ? 'Nhận xét sư phạm:' : 'Pedagogical Feedback:'}
              </div>
              <p className="text-xs text-[var(--app-text-primary)] leading-relaxed whitespace-pre-line bg-[var(--app-card-bg)] p-3 rounded-xl border border-[var(--app-border)]">
                {result.feedback}
              </p>
            </div>

            {/* Strengths & Improvements */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {result.strengths && result.strengths.length > 0 && (
                <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-800 dark:text-green-300 space-y-1.5">
                  <div className="font-bold flex items-center space-x-1">
                    <span className="material-symbols-outlined text-sm">thumb_up</span>
                    <span>{lang === 'vi' ? 'Điểm mạnh:' : 'Strengths:'}</span>
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-[11px] leading-relaxed">
                    {result.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.improvements && result.improvements.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 space-y-1.5">
                  <div className="font-bold flex items-center space-x-1">
                    <span className="material-symbols-outlined text-sm">lightbulb</span>
                    <span>{lang === 'vi' ? 'Cần cải thiện:' : 'Areas to Improve:'}</span>
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-[11px] leading-relaxed">
                    {result.improvements.map((imp, i) => (
                      <li key={i}>{imp}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Modal Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--app-border)]">
          <div>
            {result && (
              <MdOutlinedButton type="button" onClick={handleCopyFeedback}>
                <span className="material-symbols-outlined" slot="icon">content_copy</span>
                <span>{lang === 'vi' ? 'Sao chép nhận xét' : 'Copy Feedback'}</span>
              </MdOutlinedButton>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <MdTextButton type="button" onClick={onClose}>
              {lang === 'vi' ? 'Đóng' : 'Close'}
            </MdTextButton>

            {!result ? (
              <MdFilledButton
                type="button"
                disabled={loading || !content.trim()}
                onClick={handleGradeWithAi}
              >
                <span className="material-symbols-outlined" slot="icon">auto_awesome</span>
                <span>
                  {loading
                    ? lang === 'vi'
                      ? 'Gemini đang chấm...'
                      : 'Gemini is grading...'
                    : lang === 'vi'
                    ? 'Chấm điểm bằng AI'
                    : 'Grade with AI'}
                </span>
              </MdFilledButton>
            ) : (
              <MdFilledButton type="button" onClick={handleApply}>
                <span className="material-symbols-outlined" slot="icon">check</span>
                <span>
                  {lang === 'vi'
                    ? `Áp dụng điểm (${result.suggestedGrade})`
                    : `Apply Grade (${result.suggestedGrade})`}
                </span>
              </MdFilledButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
