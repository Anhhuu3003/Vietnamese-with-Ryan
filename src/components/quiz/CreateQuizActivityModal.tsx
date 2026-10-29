'use client';

import React, { useState, useEffect } from 'react';
import { QuizPart, QuizQuestion } from '@/lib/quiz-db';
import { useApp } from '@/context/AppContext';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdIconButton,
  MdFilledTextField,
  MdCheckbox,
} from '@/components/md3';

interface CreateQuizActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  topicId?: string;
  onSuccess: (activity: any) => void;
}

export default function CreateQuizActivityModal({
  isOpen,
  onClose,
  courseId,
  topicId,
  onSuccess,
}: CreateQuizActivityModalProps) {
  const { showSnackbar, lang } = useApp();

  // Modal default Title & Instructions rule
  const [title, setTitle] = useState('Quiz | Bài kiểm tra');
  const [description, setDescription] = useState('');
  const [timeLimit, setTimeLimit] = useState(0); // 0 means unlimited
  const [passingScore, setPassingScore] = useState(60);

  // Parts Manager
  const [parts, setParts] = useState<QuizPart[]>([
    {
      id: 'part_1',
      title: 'Phần 1: Bài kiểm tra chung',
      description: '',
      question_ids: [],
    },
  ]);
  const [activePartIndex, setActivePartIndex] = useState(0);

  // Available questions from bank
  const [availableQuestions, setAvailableQuestions] = useState<QuizQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadQuestionBank();
    }
  }, [isOpen]);

  async function loadQuestionBank() {
    try {
      setLoadingQuestions(true);
      const res = await fetch('/api/quiz/questions');
      if (res.ok) {
        const data = await res.json();
        setAvailableQuestions(data.questions || []);
      }
    } catch (err) {
      console.error('Error fetching questions for quiz modal:', err);
    } finally {
      setLoadingQuestions(false);
    }
  }

  if (!isOpen) return null;

  function handleAddPart() {
    const newIdx = parts.length + 1;
    const newPart: QuizPart = {
      id: `part_${Date.now()}`,
      title: lang === 'vi' ? `Phần ${newIdx}` : `Part ${newIdx}`,
      description: '',
      question_ids: [],
    };
    setParts([...parts, newPart]);
    setActivePartIndex(parts.length);
  }

  function handleRemovePart(index: number) {
    if (parts.length <= 1) {
      showSnackbar(
        lang === 'vi'
          ? 'Bài kiểm tra cần có ít nhất 1 phần (Part).'
          : 'Quiz must have at least 1 part.',
        'error'
      );
      return;
    }
    const updated = parts.filter((_, i) => i !== index);
    setParts(updated);
    setActivePartIndex(Math.max(0, index - 1));
  }

  function toggleQuestionInPart(partIndex: number, questionId: string) {
    const part = parts[partIndex];
    if (!part) return;
    const exists = part.question_ids.includes(questionId);
    const updatedQIds = exists
      ? part.question_ids.filter((id) => id !== questionId)
      : [...part.question_ids, questionId];

    const updatedParts = [...parts];
    updatedParts[partIndex] = { ...part, question_ids: updatedQIds };
    setParts(updatedParts);
  }

  const currentPart = parts[activePartIndex] || parts[0];
  const totalQuestionsSelected = parts.reduce((acc, p) => acc + p.question_ids.length, 0);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      showSnackbar(
        lang === 'vi' ? 'Vui lòng nhập tiêu đề cho bài kiểm tra' : 'Please enter title for the quiz',
        'error'
      );
      return;
    }

    if (totalQuestionsSelected === 0) {
      showSnackbar(
        lang === 'vi'
          ? 'Vui lòng chọn ít nhất 1 câu hỏi từ Ngân hàng câu hỏi'
          : 'Please select at least 1 question from Question Bank',
        'error'
      );
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(`/api/classroom/courses/${courseId}/quiz`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          topicId: topicId || undefined,
          parts,
          time_limit_minutes: timeLimit,
          passing_score: passingScore,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create quiz activity');
      }

      showSnackbar(
        lang === 'vi'
          ? 'Đã tạo bài kiểm tra Quiz thành công và đính kèm vào Google Classroom!'
          : 'Quiz activity created and attached to Google Classroom successfully!',
        'success'
      );
      onSuccess(data.activity);
      onClose();
    } catch (err: any) {
      showSnackbar(
        `${lang === 'vi' ? 'Lỗi tạo bài kiểm tra: ' : 'Error creating quiz: '}${err.message}`,
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl max-w-3xl w-full p-6 shadow-2xl my-8 transition-all">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[var(--app-border)] mb-5">
          <h3 className="font-bold text-lg text-[var(--app-title)] flex items-center space-x-2">
            <span className="material-symbols-outlined text-2xl text-[var(--app-primary)]">
              assignment
            </span>
            <span>
              {lang === 'vi' ? 'Tạo hoạt động Quiz (Bài kiểm tra)' : 'Create Quiz Activity'}
            </span>
          </h3>
          <MdIconButton onClick={onClose}>
            <span className="material-symbols-outlined text-xl">close</span>
          </MdIconButton>
        </div>

        <form onSubmit={handleCreate} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          {/* Title - Default: "Quiz | Bài kiểm tra" */}
          <MdFilledTextField
            label={lang === 'vi' ? 'Tiêu đề hoạt động *' : 'Activity Title *'}
            required
            value={title}
            onInput={(e: any) => setTitle(e.target.value)}
            style={{ width: '100%' }}
          />

          {/* Description / Instructions - Default empty */}
          <MdFilledTextField
            type="textarea"
            rows={2}
            label={lang === 'vi' ? 'Hướng dẫn (Instructions - tùy chọn)' : 'Instructions (Optional)'}
            value={description}
            onInput={(e: any) => setDescription(e.target.value)}
            style={{ width: '100%' }}
          />

          {/* Time Limit & Passing Score */}
          <div className="grid grid-cols-2 gap-3">
            <MdFilledTextField
              type="number"
              min="0"
              label={
                lang === 'vi'
                  ? 'Thời gian (Phút - 0: Không giới hạn)'
                  : 'Time limit (Minutes - 0: Unlimited)'
              }
              value={String(timeLimit)}
              onInput={(e: any) => setTimeLimit(parseInt(e.target.value) || 0)}
              style={{ width: '100%' }}
            />
            <MdFilledTextField
              type="number"
              min="0"
              max="100"
              label={lang === 'vi' ? 'Điểm đạt (%)' : 'Passing score (%)'}
              value={String(passingScore)}
              onInput={(e: any) => setPassingScore(parseInt(e.target.value) || 0)}
              style={{ width: '100%' }}
            />
          </div>

          {/* Multi-Part Manager */}
          <div className="pt-2 border-t border-[var(--app-border)]">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h4 className="font-bold text-sm text-[var(--app-title)]">
                  {lang === 'vi'
                    ? 'Phân chia các Phần (Parts) & Chọn câu hỏi'
                    : 'Parts Division & Question Selection'}
                </h4>
                <p className="text-[11px] text-[var(--app-text-secondary)]">
                  {lang === 'vi'
                    ? 'Lưu ý: Nếu bài quiz chỉ có 1 Part duy nhất, giao diện làm bài của học sinh sẽ không hiển thị tiêu đề Part.'
                    : 'Note: If the quiz has only 1 Part, the part title will not be shown on the student test interface.'}
                </p>
              </div>
              <MdOutlinedButton
                type="button"
                onClick={handleAddPart}
              >
                <span className="material-symbols-outlined" slot="icon">add</span>
                {lang === 'vi' ? 'Thêm Part mới' : 'Add New Part'}
              </MdOutlinedButton>
            </div>

            {/* Part Tabs */}
            <div className="flex flex-wrap gap-2 mb-3">
              {parts.map((p, idx) => (
                <div
                  key={p.id}
                  onClick={() => setActivePartIndex(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center space-x-1.5 ${
                    activePartIndex === idx
                      ? 'bg-[var(--app-primary)] text-white dark:text-black shadow-xs'
                      : 'border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] hover:border-[var(--app-primary)]'
                  }`}
                >
                  <span>{p.title || (lang === 'vi' ? `Phần ${idx + 1}` : `Part ${idx + 1}`)}</span>
                  <span className="text-[10px] opacity-80">({p.question_ids.length})</span>
                  {parts.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemovePart(idx);
                      }}
                      className="ml-1 text-xs hover:text-red-300"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Current Part Editor */}
            {currentPart && (
              <div className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] space-y-3">
                <MdFilledTextField
                  label={lang === 'vi' ? 'Tên phần (Part Title)' : 'Part Title'}
                  value={currentPart.title}
                  onInput={(e: any) => {
                    const updated = [...parts];
                    updated[activePartIndex] = { ...currentPart, title: e.target.value };
                    setParts(updated);
                  }}
                  style={{ width: '100%' }}
                />

                {/* Question Picker for this Part */}
                <div>
                  <label className="block text-xs font-bold text-[var(--app-text-primary)] mb-1">
                    {lang === 'vi'
                      ? `Chọn câu hỏi cho phần này (${currentPart.question_ids.length} đã chọn)`
                      : `Select questions for this part (${currentPart.question_ids.length} selected)`}
                  </label>
                  {loadingQuestions ? (
                    <p className="text-xs text-[var(--app-text-secondary)]">
                      {lang === 'vi' ? 'Đang tải câu hỏi...' : 'Loading questions...'}
                    </p>
                  ) : availableQuestions.length === 0 ? (
                    <p className="text-xs text-[var(--app-text-secondary)]">
                      {lang === 'vi'
                        ? 'Chưa có câu hỏi nào trong Ngân hàng câu hỏi. Vui lòng vào trang "Ngân hàng câu hỏi" để tạo câu hỏi trước.'
                        : 'No questions in Question Bank yet. Please visit Question Bank to create questions first.'}
                    </p>
                  ) : (
                    <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                      {availableQuestions.map((q) => {
                        const isChecked = currentPart.question_ids.includes(q.id);
                        return (
                          <div
                            key={q.id}
                            onClick={() => toggleQuestionInPart(activePartIndex, q.id)}
                            className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between text-xs ${
                              isChecked
                                ? 'border-[var(--app-primary)] bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] font-bold'
                                : 'border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)] hover:border-[var(--app-primary)]/50'
                            }`}
                          >
                            <div className="flex items-center space-x-2.5 truncate flex-1">
                              <MdCheckbox
                                checked={isChecked}
                                onClick={(e: any) => e.stopPropagation()}
                                onChange={() => toggleQuestionInPart(activePartIndex, q.id)}
                              />
                              <span className="px-1.5 py-0.5 rounded bg-[var(--app-primary)] text-white dark:text-black text-[10px] font-bold shrink-0">
                                {q.level}
                              </span>
                              <span className="truncate">{q.title}</span>
                            </div>
                            <span className="text-[10px] text-[var(--app-text-secondary)] font-medium ml-2 shrink-0">
                              {q.qtype}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Submit Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-[var(--app-border)]">
            <span className="text-xs font-bold text-[var(--app-text-secondary)]">
              {lang === 'vi'
                ? `Tổng cộng: ${totalQuestionsSelected} câu hỏi trong ${parts.length} phần`
                : `Total: ${totalQuestionsSelected} question(s) in ${parts.length} part(s)`}
            </span>
            <div className="flex items-center space-x-3">
              <MdOutlinedButton
                type="button"
                disabled={submitting}
                onClick={onClose}
              >
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </MdOutlinedButton>
              <MdFilledButton
                type="submit"
                disabled={submitting || totalQuestionsSelected === 0}
              >
                {submitting
                  ? lang === 'vi'
                    ? 'Đang tạo...'
                    : 'Creating...'
                  : lang === 'vi'
                  ? 'Giao bài kiểm tra'
                  : 'Assign Quiz'}
              </MdFilledButton>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
