'use client';

import React, { useState, useEffect } from 'react';
import { QuizPart, QuizQuestion } from '@/lib/quiz-db';
import { useApp } from '@/context/AppContext';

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
  const { showSnackbar } = useApp();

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
      title: `Phần ${newIdx}`,
      description: '',
      question_ids: [],
    };
    setParts([...parts, newPart]);
    setActivePartIndex(parts.length);
  }

  function handleRemovePart(index: number) {
    if (parts.length <= 1) {
      alert('Bài kiểm tra cần có ít nhất 1 phần (Part).');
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
      showSnackbar('Vui lòng nhập tiêu đề cho bài kiểm tra', 'error');
      return;
    }

    if (totalQuestionsSelected === 0) {
      showSnackbar('Vui lòng chọn ít nhất 1 câu hỏi từ Ngân hàng câu hỏi', 'error');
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

      showSnackbar('Đã tạo bài kiểm tra Quiz thành công và đính kèm vào Google Classroom!', 'success');
      onSuccess(data.activity);
      onClose();
    } catch (err: any) {
      showSnackbar(`Lỗi tạo bài kiểm tra: ${err.message}`, 'error');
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
            <span>Tạo hoạt động Quiz (Bài kiểm tra)</span>
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)]"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        <form onSubmit={handleCreate} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          {/* Title - Default: "Quiz | Bài kiểm tra" */}
          <div>
            <label className="block text-xs font-bold text-[var(--app-text-primary)] mb-1">
              Tiêu đề hoạt động *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full p-3 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-sm font-bold outline-none focus:border-[var(--app-primary)]"
            />
          </div>

          {/* Description / Instructions - Default empty */}
          <div>
            <label className="block text-xs font-bold text-[var(--app-text-primary)] mb-1">
              Hướng dẫn (Instructions)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nhập hướng dẫn làm bài cho học sinh (nếu có)..."
              className="w-full p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-xs font-medium outline-none focus:border-[var(--app-primary)]"
            />
          </div>

          {/* Time Limit & Passing Score */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[var(--app-text-primary)] mb-1">
                Thời gian làm bài (Phút)
              </label>
              <input
                type="number"
                min="0"
                value={timeLimit}
                onChange={(e) => setTimeLimit(parseInt(e.target.value) || 0)}
                placeholder="0 = Không giới hạn"
                className="w-full p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-semibold"
              />
              <span className="text-[10px] text-[var(--app-text-secondary)]">
                0 = Không giới hạn thời gian
              </span>
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--app-text-primary)] mb-1">
                Điểm qua (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={passingScore}
                onChange={(e) => setPassingScore(parseInt(e.target.value) || 0)}
                className="w-full p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-semibold"
              />
            </div>
          </div>

          {/* Multi-Part Manager */}
          <div className="pt-2 border-t border-[var(--app-border)]">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h4 className="font-bold text-sm text-[var(--app-title)]">
                  Phân chia các Phần (Parts) & Chọn câu hỏi
                </h4>
                <p className="text-[11px] text-[var(--app-text-secondary)]">
                  Lưu ý: Nếu bài quiz chỉ có 1 Part duy nhất, giao diện làm bài của học sinh sẽ không
                  hiển thị tiêu đề Part.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddPart}
                className="px-3 py-1.5 rounded-full border border-[var(--app-primary)] text-[var(--app-primary)] text-xs font-bold hover:bg-[var(--md-sys-color-primary-container)] cursor-pointer"
              >
                + Thêm Part mới
              </button>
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
                  <span>{p.title || `Phần ${idx + 1}`}</span>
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
                <div>
                  <label className="block text-xs font-bold text-[var(--app-text-primary)] mb-1">
                    Tên phần (Part Title)
                  </label>
                  <input
                    type="text"
                    value={currentPart.title}
                    onChange={(e) => {
                      const updated = [...parts];
                      updated[activePartIndex] = { ...currentPart, title: e.target.value };
                      setParts(updated);
                    }}
                    className="w-full p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-bold"
                  />
                </div>

                {/* Question Picker for this Part */}
                <div>
                  <label className="block text-xs font-bold text-[var(--app-text-primary)] mb-1">
                    Chọn câu hỏi cho phần này ({currentPart.question_ids.length} đã chọn)
                  </label>
                  {loadingQuestions ? (
                    <p className="text-xs text-[var(--app-text-secondary)]">Đang tải câu hỏi...</p>
                  ) : availableQuestions.length === 0 ? (
                    <p className="text-xs text-[var(--app-text-secondary)]">
                      Chưa có câu hỏi nào trong Ngân hàng câu hỏi. Vui lòng vào trang "Ngân hàng câu hỏi" để tạo câu hỏi trước.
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
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {}}
                                className="w-4 h-4 text-[var(--app-primary)]"
                              />
                              <span className="px-1.5 py-0.5 rounded bg-[var(--app-primary)] text-white dark:text-black text-[10px] font-bold">
                                {q.level}
                              </span>
                              <span className="truncate">{q.title}</span>
                            </div>
                            <span className="text-[10px] text-[var(--app-text-secondary)] font-medium ml-2">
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
              Tổng cộng: <strong>{totalQuestionsSelected} câu hỏi</strong> trong {parts.length} phần
            </span>
            <div className="flex items-center space-x-3">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="px-5 py-2 rounded-full border border-[var(--app-border)] text-xs font-bold hover:bg-[var(--md-sys-color-surface-container)] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting || totalQuestionsSelected === 0}
                className="px-6 py-2 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-xs font-bold shadow-sm hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Đang tạo...' : 'Giao bài kiểm tra'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
