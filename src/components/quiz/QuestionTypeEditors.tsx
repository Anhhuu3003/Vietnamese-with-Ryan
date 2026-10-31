'use client';

import React, { useState, useRef, useEffect } from 'react';
import { QuestionType, QuizQuestion, getQuestionTypeLabel, BlankItem, normalizeBlanks, extractBlanksFromQuestionText } from '@/lib/quiz-db';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdTextButton,
  MdIconButton,
  MdFilledTextField,
  MdFilledSelect,
  MdSelectOption,
  MdRadio,
  MdCheckbox,
  MdSwitch,
} from '@/components/md3';
import { Md3RichTextEditor } from '@/components/tiptap';

export async function uploadImageFile(file: File): Promise<string> {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', 'quiz-images');
    const res = await fetch('/api/r2', { method: 'POST', body: formData });
    if (res.ok) {
      const data = await res.json();
      if (data.url) return data.url;
    }
  } catch (e) {
    console.warn('R2 upload failed, fallback to Data URL', e);
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function deleteR2MediaClient(urlOrKey: string): Promise<void> {
  if (!urlOrKey) return;
  try {
    await fetch('/api/r2', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: urlOrKey }),
    });
  } catch (e) {
    console.warn('Failed to delete media from R2:', e);
  }
}

// ----------------------------------------------------
// 1. Multiple Choice Editor
// ----------------------------------------------------
export function MultipleChoiceEditor({
  content,
  setContent,
  lang,
  showSnackbar,
}: {
  content: any;
  setContent: (c: any) => void;
  lang: string;
  showSnackbar: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const options: any[] = React.useMemo(() => {
    if (Array.isArray(content.options) && content.options.length >= 2) {
      return content.options.slice(0, 10);
    }
    return [
      { id: 'opt_1', text: '' },
      { id: 'opt_2', text: '' },
      { id: 'opt_3', text: '' },
      { id: 'opt_4', text: '' },
    ];
  }, [content.options]);

  const isMulti = Boolean(content.multiple_answers);

  const handleToggleMultiple = (selected: boolean) => {
    if (selected) {
      const currArr = content.correctAnswers || (content.correctAnswer ? [content.correctAnswer] : []);
      setContent({
        ...content,
        multiple_answers: true,
        correctAnswers: currArr.length > 0 ? currArr : (options[0]?.id ? [options[0].id] : []),
        allow_partial_grading: content.allow_partial_grading ?? true,
      });
    } else {
      const single = content.correctAnswers?.[0] || content.correctAnswer || (options[0]?.id || '');
      setContent({
        ...content,
        multiple_answers: false,
        correctAnswer: single,
      });
    }
  };

  const handleAddOption = () => {
    if (options.length >= 10) {
      showSnackbar(
        lang === 'vi' ? 'Tối đa 10 phương án lựa chọn' : 'Maximum 10 choices allowed',
        'info'
      );
      return;
    }
    const nextId = `opt_${Date.now()}_${options.length + 1}`;
    const newOptions = [...options, { id: nextId, text: '', image_url: null }];
    setContent({ ...content, options: newOptions });
  };

  const handleRemoveOption = (index: number) => {
    if (options.length <= 2) {
      showSnackbar(
        lang === 'vi' ? 'Tối thiểu cần có 2 phương án lựa chọn' : 'Minimum 2 choices required',
        'info'
      );
      return;
    }
    const targetId = options[index].id;
    const newOptions = options.filter((_, i) => i !== index);
    const newCorrectAnswers = (content.correctAnswers || []).filter((id: string) => id !== targetId);
    let newCorrectAnswer = content.correctAnswer;
    if (newCorrectAnswer === targetId) {
      newCorrectAnswer = newOptions[0]?.id || '';
    }
    setContent({
      ...content,
      options: newOptions,
      correctAnswers: newCorrectAnswers.length > 0 ? newCorrectAnswers : (newOptions[0]?.id ? [newOptions[0].id] : []),
      correctAnswer: newCorrectAnswer,
    });
  };

  const handleOptionTextChange = (index: number, val: string) => {
    const newOptions = [...options];
    newOptions[index] = { ...newOptions[index], text: val };
    setContent({ ...content, options: newOptions });
  };

  const handleToggleOptionCorrect = (optId: string) => {
    if (isMulti) {
      const curr: string[] = content.correctAnswers || [];
      const next = curr.includes(optId)
        ? curr.filter((x) => x !== optId)
        : [...curr, optId];
      if (next.length === 0) {
        showSnackbar(
          lang === 'vi' ? 'Cần giữ ít nhất 1 đáp án đúng' : 'Keep at least 1 correct answer',
          'info'
        );
        return;
      }
      setContent({ ...content, correctAnswers: next });
    } else {
      setContent({ ...content, correctAnswer: optId, correctAnswers: [optId] });
    }
  };

  return (
    <div className="space-y-4">
      {/* Options Grid / Column - Responsive MD3 Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        {options.map((opt, idx) => {
          const isCorrect = isMulti
            ? (content.correctAnswers || []).includes(opt.id)
            : content.correctAnswer === opt.id;

          return (
            <div
              key={opt.id}
              className={`rounded-2xl border transition-all duration-200 p-4 flex flex-col justify-between min-h-[190px] relative ${
                isCorrect
                  ? 'border-2 border-emerald-600 dark:border-emerald-400 bg-emerald-500/10 dark:bg-emerald-950/20 shadow-xs ring-1 ring-emerald-500/20'
                  : 'border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] hover:border-[var(--app-title)]/40'
              }`}
            >
              {/* Top Action Row: MD3 Radio or Checkbox (Left) & Delete Button (Right) */}
              <div className="flex items-center justify-between pb-2 mb-1 border-b border-[var(--app-border)]/50">
                <div
                  title={lang === 'vi' ? 'Đánh dấu là đáp án đúng' : 'Mark as correct answer'}
                  className="flex items-center"
                >
                  {isMulti ? (
                    <MdCheckbox
                      checked={isCorrect}
                      onChange={() => handleToggleOptionCorrect(opt.id)}
                    />
                  ) : (
                    <MdRadio
                      name="mc_type_editor_choice"
                      checked={isCorrect}
                      onChange={() => handleToggleOptionCorrect(opt.id)}
                    />
                  )}
                </div>

                {/* Delete option button */}
                {options.length > 2 && (
                  <MdIconButton
                    type="button"
                    onClick={(e: any) => {
                      e.stopPropagation();
                      handleRemoveOption(idx);
                    }}
                    title={lang === 'vi' ? 'Xóa phương án này' : 'Delete option'}
                  >
                    <span className="material-symbols-outlined text-lg text-[var(--app-text-secondary)] hover:text-red-500">
                      delete
                    </span>
                  </MdIconButton>
                )}
              </div>

              {/* Option Body: Direct MD3 Rich Text Editor */}
              <div className="flex-1 w-full pt-1">
                <Md3RichTextEditor
                  content={opt.text || ''}
                  onChange={(val) => handleOptionTextChange(idx, val)}
                  placeholder={
                    lang === 'vi'
                      ? 'Nhập nội dung phương án...'
                      : 'Enter answer option here...'
                  }
                  minHeight="100px"
                  compact={true}
                  disableStickyToolbar={true}
                />
              </div>
            </div>
          );
        })}

        {/* '+' Button to Add Option */}
        {options.length < 10 && (
          <button
            type="button"
            onClick={handleAddOption}
            className="rounded-2xl border-2 border-dashed border-[var(--app-border)] hover:border-[var(--app-primary)] hover:bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)] hover:text-[var(--app-primary)] transition-all flex flex-col items-center justify-center p-4 cursor-pointer min-h-[190px] group"
          >
            <span className="material-symbols-outlined text-3xl group-hover:scale-110 transition-transform">
              add
            </span>
            <span className="text-sm font-bold mt-1">
              {lang === 'vi' ? 'Thêm phương án' : 'Add option'}
            </span>
          </button>
        )}
      </div>

      {/* Bottom Canvas Toolbar: Multiple Correct Answers Switch */}
      <div className="pt-3 border-t border-[var(--app-border)] flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <span className="text-sm font-bold text-[var(--app-title)]">
            {lang === 'vi' ? 'Nhiều đáp án đúng:' : 'Multiple correct answers:'}
          </span>
          <MdSwitch
            selected={isMulti}
            onChange={(e: any) => handleToggleMultiple(e.target.selected)}
          />
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 2. True / False Editor
// ----------------------------------------------------
export function TrueFalseEditor({
  content,
  setContent,
  lang,
}: {
  content: any;
  setContent: (c: any) => void;
  lang: string;
}) {
  const items = [
    { val: true, label: lang === 'vi' ? 'Đúng' : 'True', icon: 'check_circle' },
    { val: false, label: lang === 'vi' ? 'Sai' : 'False', icon: 'cancel' },
  ];

  return (
    <div className="space-y-4">
      {/* Options Grid for True/False - Responsive MD3 Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
        {items.map((item) => {
          const isCorrect =
            content.correctAnswer === item.val ||
            (content.correctAnswer === undefined && item.val === true);

          return (
            <div
              key={String(item.val)}
              onClick={() => setContent({ ...content, correctAnswer: item.val })}
              className={`rounded-2xl border transition-all duration-200 p-5 flex flex-col justify-between min-h-[180px] cursor-pointer select-none relative ${
                isCorrect
                  ? 'border-2 border-emerald-600 dark:border-emerald-400 bg-emerald-500/10 dark:bg-emerald-950/20 shadow-xs ring-1 ring-emerald-500/20'
                  : 'border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] hover:border-[var(--app-title)]/40 hover:bg-[var(--md-sys-color-surface-container)]'
              }`}
            >
              {/* Top Action Row: MD3 Radio (Left) & Label */}
              <div className="flex items-center pb-2 mb-2 border-b border-[var(--app-border)]/50">
                <div className="flex items-center space-x-2">
                  <div
                    title={lang === 'vi' ? 'Đánh dấu là đáp án đúng' : 'Mark as correct answer'}
                    className="flex items-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <MdRadio
                      name="tf_type_editor_correct"
                      checked={isCorrect}
                      onChange={() => setContent({ ...content, correctAnswer: item.val })}
                    />
                  </div>
                  <span className="font-bold text-base text-[var(--app-title)]">
                    {item.label}
                  </span>
                </div>
              </div>

              {/* True / False Card Body */}
              <div className="flex-1 flex flex-col items-center justify-center py-6 space-y-2">
                <span
                  className={`material-symbols-outlined text-5xl transition-transform duration-200 ${
                    item.val ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
                  }`}
                >
                  {item.icon}
                </span>
                <span className="text-xl font-bold text-[var(--app-title)] tracking-wide">
                  {item.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 3. Fill in the Blanks Editor (Standardized Studio Layout)
// ----------------------------------------------------
export function FillInBlanksEditor({
  title,
  content,
  setContent,
  lang,
  showSnackbar,
}: {
  title?: string;
  content: any;
  setContent: (c: any) => void;
  lang: string;
  showSnackbar: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const extracted = extractBlanksFromQuestionText(title || '');
  const currentBlanks = normalizeBlanks(content.blanks);

  // Synchronize blanks with {{...}} in question title in sequential order
  useEffect(() => {
    const nextExtracted = extractBlanksFromQuestionText(title || '');
    const curr = normalizeBlanks(content.blanks);

    const isDifferent =
      nextExtracted.length !== curr.length ||
      nextExtracted.some(
        (ext, idx) =>
          ext.answer !== curr[idx]?.answer ||
          JSON.stringify(ext.alternatives) !== JSON.stringify(curr[idx]?.alternatives || [])
      );

    if (isDifferent) {
      const mergedBlanks: BlankItem[] = nextExtracted.map((ext, idx) => {
        const existing = curr[idx];
        const separate_boxes = existing ? Boolean(existing.separate_boxes) : false;
        return {
          id: existing?.id || `blank_${idx + 1}`,
          answer: ext.answer,
          alternatives: separate_boxes ? [] : ext.alternatives,
          separate_boxes,
        };
      });

      setContent({
        ...content,
        blanks: mergedBlanks,
        ignore_accent_marks: content.ignore_accent_marks !== false,
      });
    }
  }, [title]);

  // Read synchronized blanks for display
  const blanks: BlankItem[] = extracted.map((ext, idx) => {
    const existing = currentBlanks[idx];
    const separate_boxes = existing ? Boolean(existing.separate_boxes) : false;
    return {
      id: existing?.id || `blank_${idx + 1}`,
      answer: ext.answer,
      alternatives: separate_boxes ? [] : ext.alternatives,
      separate_boxes,
    };
  });

  const handleToggleSeparateBoxes = (index: number, val: boolean) => {
    const next = [...blanks];
    next[index] = {
      ...next[index],
      separate_boxes: val,
      alternatives: val ? [] : extracted[index]?.alternatives || [],
    };
    setContent({ ...content, blanks: next });
  };

  return (
    <div className="space-y-4">
      {/* If no blanks found in title, show prompt banner */}
      {blanks.length === 0 ? (
        <div className="p-6 rounded-2xl border-2 border-dashed border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] text-center space-y-2">
          <span className="material-symbols-outlined text-3xl text-[var(--app-primary)]">
            edit_note
          </span>
          <p className="text-sm font-bold text-[var(--app-title)]">
            {lang === 'vi' ? 'Chưa có chỗ trống nào' : 'No blanks detected'}
          </p>
          <p className="text-sm text-[var(--app-text-secondary)] max-w-md mx-auto">
            {lang === 'vi'
              ? 'Đặt từ cần điền vào trong cặp dấu {{...}} trong ô nhập câu hỏi ở trên để tạo chỗ trống. Ví dụ: {{Hà Nội}} hoặc {{bạn|anh}}'
              : 'Wrap target words in {{...}} in the question prompt above to create blanks. Example: {{Hanoi}} or {{friend|pal}}'}
          </p>
        </div>
      ) : (
        /* Blanks List */
        <div className="space-y-4">
          {blanks.map((b, idx) => {
            const chars = (b.answer || '').split('');

            return (
              <div
                key={b.id || idx}
                className="p-4 sm:p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] space-y-3 transition-all"
              >
                {/* Top Row: Blank badge & Target word & Separate boxes switch */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--app-border)]/60">
                  <div className="flex items-center space-x-2.5">
                    <span className="w-6 h-6 rounded-full bg-[var(--app-primary)] text-white dark:text-black font-black text-xs flex items-center justify-center shadow-2xs">
                      {idx + 1}
                    </span>
                    <span className="font-bold text-sm text-[var(--app-title)]">
                      {lang === 'vi' ? `Chỗ trống ${idx + 1}` : `Blank ${idx + 1}`}:
                    </span>
                    <span className="text-sm font-bold text-[var(--app-primary)] px-2.5 py-0.5 rounded-lg bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] font-mono">
                      {b.answer}
                    </span>
                  </div>

                  {/* Separate Boxes Switch */}
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-bold text-[var(--app-title)]">
                      Separate boxes
                    </span>
                    <MdSwitch
                      selected={Boolean(b.separate_boxes)}
                      onChange={(e: any) => handleToggleSeparateBoxes(idx, e.target.selected)}
                    />
                  </div>
                </div>

                {/* Body: Separate Boxes Character Preview OR Extracted Alternative Answers */}
                {b.separate_boxes ? (
                  /* Clean Character Preview without untranslated instructions or texts */
                  <div className="flex items-center flex-wrap gap-1.5 py-2">
                    {chars.map((ch, cIdx) =>
                      ch === ' ' ? (
                        <div key={cIdx} className="w-3 sm:w-4 text-center text-xs text-gray-400 font-bold self-center">
                          ␣
                        </div>
                      ) : (
                        <div
                          key={cIdx}
                          className="w-8 h-10 sm:w-9 sm:h-11 rounded-lg border-2 border-[var(--app-border)] bg-[var(--app-card-bg)] text-[var(--app-title)] font-bold text-base flex items-center justify-center uppercase shadow-2xs"
                        >
                          {ch}
                        </div>
                      )
                    )}
                  </div>
                ) : (
                  /* Alternative Answers (Extracted from {{ans|alt1|alt2}}, read-only) */
                  b.alternatives && b.alternatives.length > 0 ? (
                    <div className="flex items-center flex-wrap gap-2 pt-1">
                      <span className="text-sm font-semibold text-[var(--app-text-secondary)]">
                        {lang === 'vi' ? 'Đáp án thay thế:' : 'Alternative answers:'}
                      </span>
                      {b.alternatives.map((alt, aIdx) => (
                        <span
                          key={aIdx}
                          className="text-sm font-bold text-[var(--app-text-primary)] px-2.5 py-1 rounded-lg bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] font-mono"
                        >
                          {alt}
                        </span>
                      ))}
                    </div>
                  ) : null
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Global Canvas Settings: Ignore accent marks & Allow partial grading */}
      <div className="pt-4 border-t border-[var(--app-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Ignore Accent Marks Switch */}
        <div className="flex items-center space-x-3">
          <MdSwitch
            selected={content.ignore_accent_marks !== false}
            onChange={(e: any) =>
              setContent({ ...content, ignore_accent_marks: e.target.selected })
            }
          />
          <span className="text-sm font-bold text-[var(--app-title)]">
            {lang === 'vi' ? 'Bỏ qua dấu tiếng Việt' : 'Ignore accent marks'}
          </span>
        </div>

        {/* Allow Partial Grading Switch */}
        <div className="flex items-center space-x-3">
          <MdSwitch
            selected={content.allow_partial_grading !== false}
            onChange={(e: any) =>
              setContent({ ...content, allow_partial_grading: e.target.selected })
            }
          />
          <span className="text-sm font-bold text-[var(--app-title)]">
            {lang === 'vi' ? 'Chấm điểm từng phần' : 'Allow partial grading'}
          </span>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 4. Passage Editor (With Sub-Questions of all types EXCEPT passage)
// ----------------------------------------------------
export function PassageEditor({
  content,
  setContent,
  lang,
  showSnackbar,
}: {
  content: any;
  setContent: (c: any) => void;
  lang: string;
  showSnackbar: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [activeChildIdx, setActiveChildIdx] = useState<number | null>(0);
  const questions: QuizQuestion[] = content.questions || [];

  const handleAddChildQuestion = () => {
    const newChild: QuizQuestion = {
      id: `child_${Date.now()}_${questions.length + 1}`,
      category_id: null,
      level: 'A1',
      qtype: 'multiple_choice',
      title: '',
      content: {
        options: [
          { id: 'opt_1', text: '' },
          { id: 'opt_2', text: '' },
          { id: 'opt_3', text: '' },
          { id: 'opt_4', text: '' },
        ],
        correctAnswer: 'opt_1',
      },
      cat_a: 1.0,
      cat_b: 0.0,
      cat_c: 0.0,
      times_answered: 0,
      times_correct: 0,
    };
    const nextList = [...questions, newChild];
    setContent({ ...content, questions: nextList });
    setActiveChildIdx(nextList.length - 1);
  };

  const handleUpdateChild = (index: number, updated: Partial<QuizQuestion>) => {
    const nextList = [...questions];
    nextList[index] = { ...nextList[index], ...updated };
    setContent({ ...content, questions: nextList });
  };

  const handleDeleteChild = (index: number) => {
    const nextList = questions.filter((_, i) => i !== index);
    setContent({ ...content, questions: nextList });
    if (activeChildIdx === index) {
      setActiveChildIdx(nextList.length > 0 ? 0 : null);
    } else if (activeChildIdx !== null && activeChildIdx > index) {
      setActiveChildIdx(activeChildIdx - 1);
    }
  };

  const handleMoveChild = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= questions.length) return;
    const nextList = [...questions];
    const temp = nextList[index];
    nextList[index] = nextList[target];
    nextList[target] = temp;
    setContent({ ...content, questions: nextList });
    setActiveChildIdx(target);
  };

  return (
    <div className="space-y-5">
      {/* Passage text */}
      <div className="space-y-1.5">
        <label className="block text-base font-bold text-[var(--app-title)] flex items-center space-x-1.5">
          <span className="material-symbols-outlined text-lg text-[var(--app-primary)]">
            article
          </span>
          <span>{lang === 'vi' ? 'Nội dung đoạn văn đọc hiểu:' : 'Reading passage content:'}</span>
        </label>
        <Md3RichTextEditor
          content={content.passage || ''}
          onChange={(val) => setContent({ ...content, passage: val })}
          placeholder={
            lang === 'vi'
              ? 'Nhập nội dung đoạn văn đọc hiểu (hỗ trợ ảnh, âm thanh, video)...'
              : 'Enter reading passage (supports images, audio, video)...'
          }
          minHeight="140px"
        />
      </div>

      {/* Sub-questions Header */}
      <div className="p-4 bg-[var(--app-card-bg)] rounded-2xl border border-[var(--app-border)] space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--app-border)]">
          <div>
            <h4 className="text-base font-bold text-[var(--app-title)] flex items-center space-x-1.5">
              <span className="material-symbols-outlined text-lg text-[var(--app-primary)]">
                quiz
              </span>
              <span>
                {lang === 'vi'
                  ? `Danh sách câu hỏi con (${questions.length})`
                  : `Child Questions (${questions.length})`}
              </span>
            </h4>
            <span className="text-xs sm:text-sm text-[var(--app-text-secondary)]">
              {lang === 'vi'
                ? 'Hỗ trợ tất cả các dạng câu hỏi trừ Đọc hiểu (Passage).'
                : 'Supports all question types except Passage.'}
            </span>
          </div>
          <MdFilledButton
            type="button"
            onClick={handleAddChildQuestion}
          >
            <span className="material-symbols-outlined text-sm" slot="icon">
              add
            </span>
            {lang === 'vi' ? 'Thêm câu hỏi con' : 'Add Child Question'}
          </MdFilledButton>
        </div>

        {questions.length === 0 ? (
          <div className="p-6 text-center text-sm text-[var(--app-text-secondary)] border border-dashed border-[var(--app-border)] rounded-xl">
            {lang === 'vi'
              ? 'Chưa có câu hỏi con nào. Nhấn nút "+ Thêm câu hỏi con" để tạo câu hỏi cho bài đọc.'
              : 'No child questions yet. Click "+ Add Child Question" to add questions for this passage.'}
          </div>
        ) : (
          <div className="space-y-3">
            {questions.map((child, cIdx) => {
              const isExpanded = activeChildIdx === cIdx;
              return (
                <div
                  key={child.id || cIdx}
                  className="rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] overflow-hidden transition-all"
                >
                  {/* Child Question Accordion Bar */}
                  <div
                    className="p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-[var(--md-sys-color-surface-container)] transition-colors"
                    onClick={() => setActiveChildIdx(isExpanded ? null : cIdx)}
                  >
                    <div className="flex items-center space-x-2.5 truncate">
                      <span className="w-6 h-6 rounded-full bg-[var(--app-primary)] text-white dark:text-black font-bold text-xs flex items-center justify-center shrink-0">
                        {cIdx + 1}
                      </span>
                      <span className="font-bold text-sm text-[var(--app-title)] truncate">
                        {child.title ? child.title.replace(/<[^>]*>/g, '').trim() || `[Câu hỏi con ${cIdx + 1}]` : `[Câu hỏi con ${cIdx + 1}]`}
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] shrink-0">
                        {getQuestionTypeLabel(child.qtype, lang)}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        disabled={cIdx === 0}
                        onClick={() => handleMoveChild(cIdx, -1)}
                        className="p-1 rounded-md hover:bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-secondary)] disabled:opacity-30 cursor-pointer"
                        title={lang === 'vi' ? 'Di chuyển lên' : 'Move up'}
                      >
                        <span className="material-symbols-outlined text-sm">arrow_upward</span>
                      </button>
                      <button
                        type="button"
                        disabled={cIdx === questions.length - 1}
                        onClick={() => handleMoveChild(cIdx, 1)}
                        className="p-1 rounded-md hover:bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-secondary)] disabled:opacity-30 cursor-pointer"
                        title={lang === 'vi' ? 'Di chuyển xuống' : 'Move down'}
                      >
                        <span className="material-symbols-outlined text-sm">arrow_downward</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteChild(cIdx)}
                        className="p-1 rounded-md hover:bg-red-500/10 text-red-500 hover:text-red-700 transition-colors cursor-pointer"
                        title={lang === 'vi' ? 'Xóa câu hỏi con' : 'Delete child question'}
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                      <span className="material-symbols-outlined text-base text-[var(--app-text-secondary)] ml-1">
                        {isExpanded ? 'expand_less' : 'expand_more'}
                      </span>
                    </div>
                  </div>

                  {/* Child Question Body */}
                  {isExpanded && (
                    <div className="p-4 border-t border-[var(--app-border)] bg-[var(--app-card-bg)] space-y-4">
                      {/* Stem */}
                      <div className="space-y-1">
                        <label className="block text-sm font-bold text-[var(--app-title)]">
                          {lang === 'vi' ? `Nội dung câu hỏi con ${cIdx + 1} *` : `Child Question ${cIdx + 1} Content *`}
                        </label>
                        <Md3RichTextEditor
                          content={child.title || ''}
                          onChange={(val) => handleUpdateChild(cIdx, { title: val })}
                          placeholder={
                            lang === 'vi'
                              ? 'Nhập nội dung câu hỏi con...'
                              : 'Enter child question content...'
                          }
                          minHeight="100px"
                          compact
                        />
                      </div>

                      {/* QType selector for child question (EXCLUDING PASSAGE) */}
                      <div className="max-w-xs">
                        <MdFilledSelect
                          label={lang === 'vi' ? 'Loại câu hỏi' : 'Question Type'}
                          value={child.qtype}
                          onChange={(e: any) =>
                            handleUpdateChild(cIdx, {
                              qtype: e.target.value as QuestionType,
                              content: {},
                            })
                          }
                          style={{ width: '100%' }}
                        >
                          <MdSelectOption value="multiple_choice">
                            <div slot="headline">{lang === 'vi' ? 'Trắc nghiệm' : 'Multiple Choice'}</div>
                          </MdSelectOption>
                          <MdSelectOption value="true_false">
                            <div slot="headline">{lang === 'vi' ? 'Đúng / Sai' : 'True / False'}</div>
                          </MdSelectOption>
                          <MdSelectOption value="fill_in_blanks">
                            <div slot="headline">{lang === 'vi' ? 'Điền chỗ trống' : 'Fill in blanks'}</div>
                          </MdSelectOption>
                          <MdSelectOption value="drag_and_drop">
                            <div slot="headline">{lang === 'vi' ? 'Kéo thả chữ' : 'Drag and Drop'}</div>
                          </MdSelectOption>
                          <MdSelectOption value="dropdown">
                            <div slot="headline">{lang === 'vi' ? 'Menu thả xuống' : 'Dropdown'}</div>
                          </MdSelectOption>
                          <MdSelectOption value="categorize">
                            <div slot="headline">{lang === 'vi' ? 'Phân loại nhóm' : 'Categorize'}</div>
                          </MdSelectOption>
                          <MdSelectOption value="reorder">
                            <div slot="headline">{lang === 'vi' ? 'Sắp xếp thứ tự' : 'Reorder'}</div>
                          </MdSelectOption>
                          <MdSelectOption value="match">
                            <div slot="headline">{lang === 'vi' ? 'Nối cột' : 'Match'}</div>
                          </MdSelectOption>
                          <MdSelectOption value="hot_text">
                            <div slot="headline">{lang === 'vi' ? 'Chọn từ văn bản' : 'Hot text'}</div>
                          </MdSelectOption>
                          <MdSelectOption value="match_table_grid">
                            <div slot="headline">{lang === 'vi' ? 'Ma trận tích chọn' : 'Match Table Grid'}</div>
                          </MdSelectOption>
                          <MdSelectOption value="labeling">
                            <div slot="headline">{lang === 'vi' ? 'Gắn nhãn ảnh' : 'Labeling'}</div>
                          </MdSelectOption>
                          <MdSelectOption value="hotspot">
                            <div slot="headline">{lang === 'vi' ? 'Điểm nóng ảnh' : 'Hotspot'}</div>
                          </MdSelectOption>
                          <MdSelectOption value="open_ended">
                            <div slot="headline">{lang === 'vi' ? 'Tự luận' : 'Open Ended'}</div>
                          </MdSelectOption>
                        </MdFilledSelect>
                      </div>

                      {/* Type-specific editor for this child */}
                      <div className="p-3.5 rounded-xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)]">
                        {renderTypeEditor(
                          child.qtype,
                          child.content || {},
                          (newChildContent) => handleUpdateChild(cIdx, { content: newChildContent }),
                          lang,
                          showSnackbar,
                          child.title || ''
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 5. Drag and Drop & Dropdown Editor (Question with {{đáp án đúng}} + Distractors)
// ----------------------------------------------------
export function DragAndDropEditor({
  title,
  content,
  setContent,
  lang,
  isDropdown = false,
}: {
  title: string;
  content: any;
  setContent: (c: any) => void;
  lang: string;
  isDropdown?: boolean;
}) {
  const [newDistractor, setNewDistractor] = useState('');

  // Extract correct blanks from title
  const regex = /\{\{([^}]+)\}\}/g;
  const blanks: string[] = [];
  let match;
  while ((match = regex.exec(title)) !== null) {
    blanks.push(match[1].trim());
  }

  const distractors: string[] = content.distractors || [];

  const handleAddDistractor = () => {
    const text = newDistractor.trim();
    if (!text) return;
    if (distractors.includes(text) || blanks.includes(text)) return;
    const nextDistractors = [...distractors, text];
    updateContent(blanks, nextDistractors);
    setNewDistractor('');
  };

  const handleRemoveDistractor = (idx: number) => {
    const nextDistractors = distractors.filter((_, i) => i !== idx);
    updateContent(blanks, nextDistractors);
  };

  const updateContent = (bl: string[], dist: string[]) => {
    const allItems = Array.from(new Set([...bl, ...dist]));
    const slots: Record<string, string> = {};
    const dropdowns: Record<string, { options: string[]; correct: string }> = {};

    bl.forEach((ans, idx) => {
      slots[String(idx)] = ans;
      dropdowns[String(idx)] = {
        options: allItems,
        correct: ans,
      };
    });

    setContent({
      ...content,
      text: title,
      blanks: bl,
      distractors: dist,
      items: allItems,
      slots,
      dropdowns,
    });
  };

  React.useEffect(() => {
    updateContent(blanks, distractors);
  }, [title]);

  return (
    <div className="space-y-4">
      <div className="p-4 bg-[var(--app-card-bg)] rounded-2xl border border-[var(--app-border)] space-y-3">
        <div className="flex items-center space-x-2 text-base font-bold text-[var(--app-title)]">
          <span className="material-symbols-outlined text-lg text-[var(--app-primary)]">
            {isDropdown ? 'arrow_drop_down_circle' : 'drag_indicator'}
          </span>
          <span>
            {isDropdown
              ? lang === 'vi'
                ? 'Cấu hình Menu thả xuống (Dropdown)'
                : 'Dropdown Configuration'
              : lang === 'vi'
              ? 'Cấu hình Kéo thả chữ (Drag and Drop)'
              : 'Drag & Drop Configuration'}
          </span>
        </div>

        <p className="text-sm text-[var(--app-text-secondary)] leading-relaxed">
          {lang === 'vi'
            ? 'Nhập nội dung câu hỏi phía trên với các đáp án đúng nằm trong {{đáp án đúng}}. Bên dưới bạn có thể thêm các đáp án sai (đáp án nhiễu).'
            : 'Enter question text above with correct answers inside {{correct answer}}. Add false distractor choices below.'}
        </p>

        {/* Detected correct answers */}
        <div className="space-y-2 pt-2 border-t border-[var(--app-border)]">
          <span className="text-sm font-bold text-[var(--app-title)] block">
            {lang === 'vi'
              ? `Các vị trí đáp án đúng (${blanks.length}):`
              : `Correct Answer Slots (${blanks.length}):`}
          </span>
          {blanks.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {blanks.map((b, idx) => (
                <div
                  key={idx}
                  className="px-3 py-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold text-sm inline-flex items-center space-x-1.5 shadow-2xs"
                >
                  <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold text-[11px] flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span>{b}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-3 rounded-xl border border-dashed border-[var(--app-border)] text-center text-sm text-[var(--app-text-secondary)]">
              {lang === 'vi'
                ? 'Chưa có chỗ trống đáp án đúng nào. Hãy nhập {{từ cần điền}} vào ô câu hỏi phía trên.'
                : 'No correct answer slots yet. Enter {{word}} into the question editor above.'}
            </div>
          )}
        </div>

        {/* Distractors section */}
        <div className="space-y-3 pt-3 border-t border-[var(--app-border)]">
          <span className="text-sm font-bold text-[var(--app-title)] block">
            {lang === 'vi'
              ? 'Các đáp án sai / đáp án nhiễu:'
              : 'False choices / Distractors:'}
          </span>
          <div className="flex items-center space-x-2">
            <div className="flex-1">
              <MdFilledTextField
                label={lang === 'vi' ? 'Nhập đáp án sai / nhiễu' : 'Enter false / distractor word'}
                value={newDistractor}
                onInput={(e: any) => setNewDistractor(e.target.value)}
                onKeyDown={(e: any) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddDistractor();
                  }
                }}
                style={{ width: '100%' }}
              />
            </div>
            <MdFilledButton
              type="button"
              disabled={!newDistractor.trim()}
              onClick={handleAddDistractor}
            >
              <span className="material-symbols-outlined text-sm" slot="icon">add</span>
              {lang === 'vi' ? 'Thêm' : 'Add'}
            </MdFilledButton>
          </div>

          {distractors.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {distractors.map((d, dIdx) => (
                <div
                  key={dIdx}
                  className="px-3 py-1 rounded-full border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] font-bold text-sm inline-flex items-center space-x-1.5 shadow-2xs"
                >
                  <span>{d}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveDistractor(dIdx)}
                    className="p-0.5 rounded-full hover:bg-red-500/10 text-red-500 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">close</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 6. Categorize Editor
// ----------------------------------------------------
export function CategorizeEditor({
  content,
  setContent,
  lang,
  showSnackbar,
}: {
  content: any;
  setContent: (c: any) => void;
  lang: string;
  showSnackbar?: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [newCatName, setNewCatName] = useState('');
  const [newItemInputs, setNewItemInputs] = useState<Record<string, string>>({});

  // Strictly sanitize categories
  const categories: string[] = React.useMemo(() => {
    return Array.isArray(content?.categories)
      ? content.categories
          .map((c: any) => (typeof c === 'string' ? c.trim() : ''))
          .filter(Boolean)
      : [];
  }, [content?.categories]);

  // Strictly sanitize items: eliminate strings, non-objects, empty texts, or orphaned categories
  const items: Array<{ id: string; text: string; correctCategory: string }> = React.useMemo(() => {
    if (!Array.isArray(content?.items)) return [];
    return content.items
      .filter(
        (i: any) =>
          i &&
          typeof i === 'object' &&
          !Array.isArray(i) &&
          typeof i.text === 'string' &&
          i.text.trim()
      )
      .map((i: any, idx: number) => ({
        id: String(i.id || `cat_item_${idx}`),
        text: String(i.text).trim(),
        correctCategory: String(i.correctCategory || '').trim(),
      }))
      .filter((i: any) => categories.includes(i.correctCategory));
  }, [content?.items, categories]);

  const handleAddCategory = () => {
    const name = newCatName.trim();
    if (!name) return;
    if (categories.includes(name)) {
      showSnackbar?.(
        lang === 'vi' ? 'Nhóm này đã tồn tại' : 'Category already exists',
        'info'
      );
      return;
    }
    const nextCats = [...categories, name];
    setContent({
      ...content,
      categories: nextCats,
      items,
    });
    setNewCatName('');
  };

  const handleRemoveCategory = (catName: string) => {
    const nextCats = categories.filter((c) => c !== catName);
    const nextItems = items.filter((i) => i.correctCategory !== catName);
    setContent({
      ...content,
      categories: nextCats,
      items: nextItems,
    });
  };

  const handleAddItemToCategory = (catName: string) => {
    const text = (newItemInputs[catName] || '').trim();
    if (!text) return;
    if (items.some((i) => i.text.toLowerCase() === text.toLowerCase())) {
      showSnackbar?.(
        lang === 'vi' ? 'Từ vựng này đã tồn tại trong danh sách' : 'This word already exists in the list',
        'info'
      );
      return;
    }
    const newItem = {
      id: `cat_item_${Date.now()}_${items.length + 1}`,
      text,
      correctCategory: catName,
    };
    setContent({
      ...content,
      categories,
      items: [...items, newItem],
    });
    setNewItemInputs({ ...newItemInputs, [catName]: '' });
  };

  const handleRemoveItem = (itemId: string) => {
    const nextItems = items.filter((i) => i.id !== itemId);
    setContent({
      ...content,
      categories,
      items: nextItems,
    });
  };

  return (
    <div className="space-y-4">
      <div className="p-4 bg-[var(--app-card-bg)] rounded-2xl border border-[var(--app-border)] space-y-4">
        <div>
          <span className="text-sm font-bold text-[var(--app-title)] block">
            {lang === 'vi' ? 'Thêm nhóm / danh mục mới:' : 'Add new group / category:'}
          </span>
          <div className="flex items-center space-x-2 mt-2">
            <div className="flex-1">
              <MdFilledTextField
                label={lang === 'vi' ? 'Tên danh mục (ví dụ: Đồ ăn, Đồ uống)' : 'Category name'}
                value={newCatName}
                onInput={(e: any) => setNewCatName(e.target.value)}
                onKeyDown={(e: any) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCategory();
                  }
                }}
                style={{ width: '100%' }}
              />
            </div>
            <MdFilledButton
              type="button"
              disabled={!newCatName.trim()}
              onClick={handleAddCategory}
            >
              <span className="material-symbols-outlined text-sm" slot="icon">add</span>
              {lang === 'vi' ? 'Thêm nhóm' : 'Add Group'}
            </MdFilledButton>
          </div>
        </div>

        {/* Categories Grid */}
        {categories.length === 0 ? (
          <div className="p-6 text-center text-sm text-[var(--app-text-secondary)] border border-dashed border-[var(--app-border)] rounded-xl">
            {lang === 'vi'
              ? 'Chưa có danh mục nào. Hãy nhập tên nhóm ở trên để bắt đầu thêm từ vựng.'
              : 'No categories yet. Enter a category name above to start adding words.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--app-border)]">
            {categories.map((cat) => {
              const catItems = items.filter((i) => i.correctCategory === cat);
              return (
                <div
                  key={cat}
                  className="p-4 rounded-2xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] space-y-3"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-[var(--app-border)]">
                    <span className="font-bold text-sm text-[var(--app-title)] flex items-center space-x-1.5 truncate">
                      <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
                        folder
                      </span>
                      <span className="truncate">{cat}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCategory(cat)}
                      className="p-1 rounded-md text-red-500 hover:bg-red-500/10 cursor-pointer"
                      title={lang === 'vi' ? 'Xóa nhóm này' : 'Delete category'}
                    >
                      <span className="material-symbols-outlined text-sm">delete</span>
                    </button>
                  </div>

                  {/* Add word to this category */}
                  <div className="flex items-center space-x-1.5">
                    <div className="flex-1">
                      <MdFilledTextField
                        label={lang === 'vi' ? 'Thêm từ vựng vào nhóm này' : 'Add word'}
                        value={newItemInputs[cat] || ''}
                        onInput={(e: any) =>
                          setNewItemInputs({ ...newItemInputs, [cat]: e.target.value })
                        }
                        onKeyDown={(e: any) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddItemToCategory(cat);
                          }
                        }}
                        style={{ width: '100%' }}
                      />
                    </div>
                    <MdFilledButton
                      type="button"
                      disabled={!(newItemInputs[cat] || '').trim()}
                      onClick={() => handleAddItemToCategory(cat)}
                    >
                      <span className="material-symbols-outlined text-sm" slot="icon">add</span>
                    </MdFilledButton>
                  </div>

                  {/* Words list in this category */}
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {catItems.length === 0 ? (
                      <span className="text-xs sm:text-sm text-[var(--app-text-secondary)] italic block py-1">
                        {lang === 'vi' ? 'Chưa có từ nào trong nhóm này' : 'No words in this group yet'}
                      </span>
                    ) : (
                      catItems.map((item) => (
                        <div
                          key={item.id}
                          className="px-3 py-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-card-bg)] flex items-center justify-between text-sm"
                        >
                          <span className="font-medium text-[var(--app-text-primary)] truncate">
                            {item.text}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            className="p-0.5 rounded-full hover:bg-red-500/10 text-red-500 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-sm">close</span>
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 7. Reorder Editor (With Drag-to-Reorder)
// ----------------------------------------------------
export function ReorderEditor({
  content,
  setContent,
  lang,
}: {
  content: any;
  setContent: (c: any) => void;
  lang: string;
}) {
  const [newItemText, setNewItemText] = useState('');
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

  const items: string[] = content.items || content.correctOrder || [];

  const handleAddItem = () => {
    const text = newItemText.trim();
    if (!text) return;
    const nextItems = [...items, text];
    setContent({
      ...content,
      items: nextItems,
      correctOrder: nextItems,
    });
    setNewItemText('');
  };

  const handleRemoveItem = (idx: number) => {
    const nextItems = items.filter((_, i) => i !== idx);
    setContent({
      ...content,
      items: nextItems,
      correctOrder: nextItems,
    });
  };

  const handleMove = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const nextItems = [...items];
    const temp = nextItems[idx];
    nextItems[idx] = nextItems[target];
    nextItems[target] = temp;
    setContent({
      ...content,
      items: nextItems,
      correctOrder: nextItems,
    });
  };

  const handleDragStart = (e: React.DragEvent, idx: number) => {
    setDraggedIdx(idx);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === idx) return;
    const nextItems = [...items];
    const moved = nextItems.splice(draggedIdx, 1)[0];
    nextItems.splice(idx, 0, moved);
    setDraggedIdx(idx);
    setContent({
      ...content,
      items: nextItems,
      correctOrder: nextItems,
    });
  };

  const handleDragEnd = () => {
    setDraggedIdx(null);
  };

  return (
    <div className="space-y-4">
      <div className="p-4 bg-[var(--app-card-bg)] rounded-2xl border border-[var(--app-border)] space-y-4">
        <span className="text-sm font-bold text-[var(--app-title)] block">
          {lang === 'vi'
            ? 'Nhập các mục theo THỨ TỰ ĐÚNG (Kéo thả để sắp xếp):'
            : 'Enter items in CORRECT ORDER (Drag to reorder):'}
        </span>

        {/* Add item */}
        <div className="flex items-center space-x-2">
          <div className="flex-1">
            <MdFilledTextField
              label={lang === 'vi' ? 'Nhập nội dung mục mới' : 'Enter item text'}
              value={newItemText}
              onInput={(e: any) => setNewItemText(e.target.value)}
              onKeyDown={(e: any) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddItem();
                }
              }}
              style={{ width: '100%' }}
            />
          </div>
          <MdFilledButton
            type="button"
            disabled={!newItemText.trim()}
            onClick={handleAddItem}
          >
            <span className="material-symbols-outlined text-sm" slot="icon">add</span>
            {lang === 'vi' ? 'Thêm' : 'Add'}
          </MdFilledButton>
        </div>

        {/* Drag-to-reorder list */}
        <div className="space-y-2 pt-2 border-t border-[var(--app-border)]">
          {items.map((item, idx) => (
            <div
              key={idx}
              draggable
              onDragStart={(e) => handleDragStart(e, idx)}
              onDragOver={(e) => handleDragOver(e, idx)}
              onDragEnd={handleDragEnd}
              className={`p-3 rounded-xl border flex items-center justify-between transition-all cursor-grab active:cursor-grabbing ${
                draggedIdx === idx
                  ? 'border-[var(--app-primary)] bg-[var(--md-sys-color-primary-container)] shadow-md'
                  : 'border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] hover:border-[var(--app-primary)]/50'
              }`}
            >
              <div className="flex items-center space-x-3">
                <span className="material-symbols-outlined text-base text-[var(--app-text-secondary)]">
                  drag_indicator
                </span>
                <span className="w-6 h-6 rounded-full bg-[var(--app-primary)] text-white dark:text-black font-bold text-xs flex items-center justify-center">
                  {idx + 1}
                </span>
                <span className="font-semibold text-sm text-[var(--app-text-primary)]">
                  {item}
                </span>
              </div>

              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMove(idx, -1)}
                  className="p-1 rounded-md text-[var(--app-text-secondary)] hover:bg-[var(--md-sys-color-surface-container)] disabled:opacity-30 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">arrow_upward</span>
                </button>
                <button
                  type="button"
                  disabled={idx === items.length - 1}
                  onClick={() => handleMove(idx, 1)}
                  className="p-1 rounded-md text-[var(--app-text-secondary)] hover:bg-[var(--md-sys-color-surface-container)] disabled:opacity-30 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">arrow_downward</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveItem(idx)}
                  className="p-1 rounded-md text-red-500 hover:bg-red-500/10 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Partial Grading Switch */}
        <div className="pt-3 border-t border-[var(--app-border)] flex items-center justify-between">
          <div>
            <span className="text-sm font-bold text-[var(--app-title)] block">
              {lang === 'vi' ? 'Chấm điểm từng phần' : 'Partial grading'}
            </span>
            <span className="text-xs sm:text-sm text-[var(--app-text-secondary)] block">
              {lang === 'vi'
                ? 'Tính điểm theo tỷ lệ các mục sắp xếp đúng vị trí'
                : 'Award marks proportionally based on correctly ordered items'}
            </span>
          </div>
          <MdSwitch
            selected={content.allow_partial_grading !== false}
            onChange={(e: any) =>
              setContent({ ...content, allow_partial_grading: e.target.selected })
            }
          />
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 8. Match Editor (2-Column Pairs)
// ----------------------------------------------------
export function MatchEditor({
  content,
  setContent,
  lang,
}: {
  content: any;
  setContent: (c: any) => void;
  lang: string;
}) {
  const [leftText, setLeftText] = useState('');
  const [rightText, setRightText] = useState('');

  const pairs: Array<{ left: string; right: string }> = content.pairs || [];

  const handleAddPair = () => {
    if (!leftText.trim() || !rightText.trim()) return;
    const nextPairs = [...pairs, { left: leftText.trim(), right: rightText.trim() }];
    setContent({ ...content, pairs: nextPairs });
    setLeftText('');
    setRightText('');
  };

  const handleRemovePair = (idx: number) => {
    const nextPairs = pairs.filter((_, i) => i !== idx);
    setContent({ ...content, pairs: nextPairs });
  };

  return (
    <div className="space-y-4">
      <div className="p-4 bg-[var(--app-card-bg)] rounded-2xl border border-[var(--app-border)] space-y-4">
        <span className="text-sm font-bold text-[var(--app-title)] block">
          {lang === 'vi' ? 'Thêm cặp nối 2 cột:' : 'Add matching pair (2 columns):'}
        </span>

        {/* Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          <MdFilledTextField
            label={lang === 'vi' ? 'Cột 1 (Vế trái)' : 'Column 1 (Left)'}
            value={leftText}
            onInput={(e: any) => setLeftText(e.target.value)}
            style={{ width: '100%' }}
          />
          <MdFilledTextField
            label={lang === 'vi' ? 'Cột 2 (Vế phải - Đáp án tương ứng)' : 'Column 2 (Right match)'}
            value={rightText}
            onInput={(e: any) => setRightText(e.target.value)}
            style={{ width: '100%' }}
          />
        </div>

        <div className="flex justify-end">
          <MdFilledButton
            type="button"
            disabled={!leftText.trim() || !rightText.trim()}
            onClick={handleAddPair}
          >
            <span className="material-symbols-outlined text-sm" slot="icon">add</span>
            {lang === 'vi' ? 'Thêm cặp nối' : 'Add Pair'}
          </MdFilledButton>
        </div>

        {/* Pairs list */}
        <div className="space-y-2 pt-2 border-t border-[var(--app-border)]">
          {pairs.length === 0 ? (
            <div className="p-4 text-center text-sm text-[var(--app-text-secondary)] border border-dashed border-[var(--app-border)] rounded-xl">
              {lang === 'vi' ? 'Chưa có cặp nối nào' : 'No pairs added yet'}
            </div>
          ) : (
            pairs.map((pair, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] flex items-center justify-between gap-3 text-sm"
              >
                <div className="flex items-center space-x-3 flex-1">
                  <span className="w-6 h-6 rounded-full bg-[var(--app-primary)] text-white dark:text-black font-bold text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-[var(--app-text-primary)] flex-1">
                    {pair.left}
                  </span>
                  <span className="material-symbols-outlined text-sm text-[var(--app-primary)]">
                    arrow_forward
                  </span>
                  <span className="font-semibold text-[var(--app-text-primary)] flex-1">
                    {pair.right}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemovePair(idx)}
                  className="p-1 rounded-md text-red-500 hover:bg-red-500/10 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">delete</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 9. Hot Text Editor ({{*đúng*}} and {{sai}})
// ----------------------------------------------------
export function HotTextEditor({
  title,
  content,
  setContent,
  lang,
}: {
  title: string;
  content: any;
  setContent: (c: any) => void;
  lang: string;
}) {
  // Parse options: {{*correct*}} and {{distractor}}
  const regex = /\{\{([^}]+)\}\}/g;
  const correctTokens: string[] = [];
  const distractorTokens: string[] = [];
  const allTokens: Array<{ text: string; isCorrect: boolean }> = [];

  let match;
  while ((match = regex.exec(title)) !== null) {
    const raw = match[1].trim();
    if (raw.startsWith('*') && raw.endsWith('*')) {
      const clean = raw.slice(1, -1).trim();
      correctTokens.push(clean);
      allTokens.push({ text: clean, isCorrect: true });
    } else {
      distractorTokens.push(raw);
      allTokens.push({ text: raw, isCorrect: false });
    }
  }

  React.useEffect(() => {
    setContent({
      ...content,
      rawText: title,
      correctChoices: correctTokens,
      allChoices: allTokens,
    });
  }, [title]);

  return (
    <div className="space-y-4">
      <div className="p-4 bg-[var(--app-card-bg)] rounded-2xl border border-[var(--app-border)] space-y-3">
        <div className="flex items-center space-x-2 text-base font-bold text-[var(--app-title)]">
          <span className="material-symbols-outlined text-lg text-[var(--app-primary)]">
            highlight
          </span>
          <span>
            {lang === 'vi' ? 'Cấu hình Chọn từ văn bản (Hot Text)' : 'Hot Text Configuration'}
          </span>
        </div>

        <p className="text-sm text-[var(--app-text-secondary)] leading-relaxed">
          {lang === 'vi'
            ? 'Nhập đoạn văn bản phía trên. Bọc các phương án trong {{...}}. Phương án ĐÚNG nằm trong {{*từ đúng*}} (có dấu sao *). Phương án SAI nằm trong {{từ sai}}.'
            : 'Enter passage above. Wrap selectable choices in {{...}}. Mark CORRECT choices with asterisks {{*correct*}}. Mark DISTRACTORS without asterisks {{distractor}}.'}
        </p>

        {/* Real-time tokens summary */}
        <div className="space-y-3 pt-2 border-t border-[var(--app-border)]">
          <div>
            <span className="text-sm font-bold text-green-700 dark:text-green-300 block mb-1.5">
              ✓ {lang === 'vi' ? `Đáp án đúng (${correctTokens.length}):` : `Correct choices (${correctTokens.length}):`}
            </span>
            {correctTokens.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {correctTokens.map((tok, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 rounded-full border border-emerald-500/40 bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 font-bold text-sm inline-flex items-center space-x-1 shadow-2xs"
                  >
                    <span>✓</span>
                    <span>{tok}</span>
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-xs sm:text-sm text-[var(--app-text-secondary)] italic">
                {lang === 'vi' ? 'Chưa có đáp án đúng. Ví dụ: {{*thủ đô*}}' : 'No correct choices yet. Example: {{*capital*}}'}
              </span>
            )}
          </div>

          <div>
            <span className="text-sm font-bold text-[var(--app-text-secondary)] block mb-1.5">
              ✗ {lang === 'vi' ? `Đáp án nhiễu / sai (${distractorTokens.length}):` : `Distractor choices (${distractorTokens.length}):`}
            </span>
            {distractorTokens.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {distractorTokens.map((tok, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 rounded-full border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)] font-bold text-sm inline-flex items-center space-x-1 shadow-2xs"
                  >
                    <span>✗</span>
                    <span>{tok}</span>
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-xs sm:text-sm text-[var(--app-text-secondary)] italic">
                {lang === 'vi' ? 'Chưa có đáp án nhiễu. Ví dụ: {{tỉnh lẻ}}' : 'No distractors yet. Example: {{province}}'}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 10. Match Table Grid Editor
// ----------------------------------------------------
export function MatchTableGridEditor({
  content,
  setContent,
  lang,
}: {
  content: any;
  setContent: (c: any) => void;
  lang: string;
}) {
  const [newColText, setNewColText] = useState('');
  const [newRowText, setNewRowText] = useState('');

  // Editing state for columns and rows
  const [editingColIdx, setEditingColIdx] = useState<number | null>(null);
  const [editingColVal, setEditingColVal] = useState('');
  const [editingRowIdx, setEditingRowIdx] = useState<number | null>(null);
  const [editingRowVal, setEditingRowVal] = useState('');

  const columns: string[] = content.columns || ['Cột A', 'Cột B'];
  const rows: string[] = content.rows || ['Dòng 1', 'Dòng 2'];
  const correctGrid: Record<string, string> = content.correctGrid || {};

  // Add Column
  const handleAddColumn = () => {
    const col = newColText.trim();
    if (!col || columns.includes(col)) return;
    setContent({ ...content, columns: [...columns, col] });
    setNewColText('');
  };

  // Edit Column
  const handleStartEditCol = (idx: number) => {
    setEditingColIdx(idx);
    setEditingColVal(columns[idx]);
  };

  const handleSaveEditCol = (idx: number) => {
    const val = editingColVal.trim();
    if (!val) {
      setEditingColIdx(null);
      return;
    }
    const oldCol = columns[idx];
    if (val === oldCol) {
      setEditingColIdx(null);
      return;
    }
    const nextCols = [...columns];
    nextCols[idx] = val;

    // Update references in correctGrid
    const nextGrid: Record<string, string> = {};
    Object.entries(correctGrid).forEach(([r, c]) => {
      nextGrid[r] = c === oldCol ? val : c;
    });

    setContent({ ...content, columns: nextCols, correctGrid: nextGrid });
    setEditingColIdx(null);
  };

  // Move Column Left / Right
  const handleMoveColumn = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= columns.length) return;
    const nextCols = [...columns];
    const temp = nextCols[idx];
    nextCols[idx] = nextCols[target];
    nextCols[target] = temp;
    setContent({ ...content, columns: nextCols });
  };

  // Remove Column
  const handleRemoveColumn = (colIdx: number) => {
    if (columns.length <= 2) return;
    const target = columns[colIdx];
    const nextCols = columns.filter((_, i) => i !== colIdx);
    const nextGrid = { ...correctGrid };
    Object.keys(nextGrid).forEach((r) => {
      if (nextGrid[r] === target) delete nextGrid[r];
    });
    setContent({ ...content, columns: nextCols, correctGrid: nextGrid });
  };

  // Add Row
  const handleAddRow = () => {
    const row = newRowText.trim();
    if (!row || rows.includes(row)) return;
    setContent({ ...content, rows: [...rows, row] });
    setNewRowText('');
  };

  // Edit Row
  const handleStartEditRow = (idx: number) => {
    setEditingRowIdx(idx);
    setEditingRowVal(rows[idx]);
  };

  const handleSaveEditRow = (idx: number) => {
    const val = editingRowVal.trim();
    if (!val) {
      setEditingRowIdx(null);
      return;
    }
    const oldRow = rows[idx];
    if (val === oldRow) {
      setEditingRowIdx(null);
      return;
    }
    const nextRows = [...rows];
    nextRows[idx] = val;

    // Update keys in correctGrid
    const nextGrid: Record<string, string> = {};
    Object.entries(correctGrid).forEach(([r, c]) => {
      if (r === oldRow) {
        nextGrid[val] = c;
      } else {
        nextGrid[r] = c;
      }
    });

    setContent({ ...content, rows: nextRows, correctGrid: nextGrid });
    setEditingRowIdx(null);
  };

  // Move Row Up / Down
  const handleMoveRow = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= rows.length) return;
    const nextRows = [...rows];
    const temp = nextRows[idx];
    nextRows[idx] = nextRows[target];
    nextRows[target] = temp;
    setContent({ ...content, rows: nextRows });
  };

  // Remove Row
  const handleRemoveRow = (rowIdx: number) => {
    if (rows.length <= 1) return;
    const target = rows[rowIdx];
    const nextRows = rows.filter((_, i) => i !== rowIdx);
    const nextGrid = { ...correctGrid };
    delete nextGrid[target];
    setContent({ ...content, rows: nextRows, correctGrid: nextGrid });
  };

  // Set Row Correct Column
  const handleSetRowCorrectCol = (row: string, col: string) => {
    setContent({
      ...content,
      correctGrid: {
        ...correctGrid,
        [row]: col,
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="p-4 bg-[var(--app-card-bg)] rounded-2xl border border-[var(--app-border)] space-y-4">
        {/* Manage Columns and Rows */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-3.5 bg-[var(--md-sys-color-surface-container-low)] rounded-xl border border-[var(--app-border)] space-y-2">
            <span className="text-sm font-bold text-[var(--app-title)] flex items-center space-x-1.5">
              <span className="material-symbols-outlined text-sm text-[var(--app-primary)]">view_column</span>
              <span>{lang === 'vi' ? 'Thêm Cột mới (Tiêu đề):' : 'Add Column (Header):'}</span>
            </span>
            <div className="flex items-center space-x-1.5">
              <div className="flex-1">
                <MdFilledTextField
                  label={lang === 'vi' ? 'Tên cột mới' : 'Column name'}
                  value={newColText}
                  onInput={(e: any) => setNewColText(e.target.value)}
                  onKeyDown={(e: any) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddColumn();
                    }
                  }}
                  style={{ width: '100%' }}
                />
              </div>
              <MdFilledButton
                type="button"
                disabled={!newColText.trim()}
                onClick={handleAddColumn}
              >
                <span className="material-symbols-outlined text-sm" slot="icon">add</span>
              </MdFilledButton>
            </div>
          </div>

          <div className="p-3.5 bg-[var(--md-sys-color-surface-container-low)] rounded-xl border border-[var(--app-border)] space-y-2">
            <span className="text-sm font-bold text-[var(--app-title)] flex items-center space-x-1.5">
              <span className="material-symbols-outlined text-sm text-[var(--app-primary)]">table_rows</span>
              <span>{lang === 'vi' ? 'Thêm Hàng mới (Mục):' : 'Add Row (Item):'}</span>
            </span>
            <div className="flex items-center space-x-1.5">
              <div className="flex-1">
                <MdFilledTextField
                  label={lang === 'vi' ? 'Tên hàng mới' : 'Row item'}
                  value={newRowText}
                  onInput={(e: any) => setNewRowText(e.target.value)}
                  onKeyDown={(e: any) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddRow();
                    }
                  }}
                  style={{ width: '100%' }}
                />
              </div>
              <MdFilledButton
                type="button"
                disabled={!newRowText.trim()}
                onClick={handleAddRow}
              >
                <span className="material-symbols-outlined text-sm" slot="icon">add</span>
              </MdFilledButton>
            </div>
          </div>
        </div>

        {/* Interactive Matrix Table */}
        <div className="pt-2 border-t border-[var(--app-border)] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[var(--app-title)] flex items-center space-x-1">
              <span className="material-symbols-outlined text-base text-[var(--app-primary)]">grid_on</span>
              <span>
                {lang === 'vi'
                  ? 'Bảng ma trận (Tích chọn cột đúng cho từng hàng, sửa & sắp xếp):'
                  : 'Matrix Table (Select correct column, edit & reorder):'}
              </span>
            </span>
          </div>

          <div className="overflow-x-auto border border-[var(--app-border)] rounded-2xl bg-[var(--app-card-bg)] shadow-2xs">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--md-sys-color-surface-container)] border-b border-[var(--app-border)]">
                <tr>
                  <th className="p-3 font-bold text-[var(--app-title)] min-w-[180px]">
                    <div className="flex items-center justify-between">
                      <span>{lang === 'vi' ? `Hàng / Mục (${rows.length})` : `Rows (${rows.length})`}</span>
                    </div>
                  </th>
                  {columns.map((col, cIdx) => (
                    <th key={cIdx} className="p-2.5 text-center font-bold text-[var(--app-title)] min-w-[140px] border-l border-[var(--app-border)]">
                      {editingColIdx === cIdx ? (
                        <div className="flex items-center space-x-1">
                          <input
                            type="text"
                            value={editingColVal}
                            autoFocus
                            onChange={(e) => setEditingColVal(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveEditCol(cIdx);
                              if (e.key === 'Escape') setEditingColIdx(null);
                            }}
                            className="w-full px-2 py-1 text-sm border rounded border-[var(--app-primary)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)]"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEditCol(cIdx)}
                            className="p-1 rounded text-green-600 hover:bg-green-500/10"
                            title={lang === 'vi' ? 'Lưu' : 'Save'}
                          >
                            <span className="material-symbols-outlined text-sm">check</span>
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="font-bold text-sm truncate max-w-[130px] mx-auto text-[var(--app-text-primary)]" title={col}>
                            {col}
                          </div>
                          {/* Column Controls: Move Left, Move Right, Edit, Delete */}
                          <div className="flex items-center justify-center space-x-0.5">
                            <button
                              type="button"
                              disabled={cIdx === 0}
                              onClick={() => handleMoveColumn(cIdx, -1)}
                              className="p-1 rounded hover:bg-[var(--app-border)] text-[var(--app-text-secondary)] disabled:opacity-20 cursor-pointer"
                              title={lang === 'vi' ? 'Chuyển sang trái' : 'Move left'}
                            >
                              <span className="material-symbols-outlined text-xs">chevron_left</span>
                            </button>
                            <button
                              type="button"
                              disabled={cIdx === columns.length - 1}
                              onClick={() => handleMoveColumn(cIdx, 1)}
                              className="p-1 rounded hover:bg-[var(--app-border)] text-[var(--app-text-secondary)] disabled:opacity-20 cursor-pointer"
                              title={lang === 'vi' ? 'Chuyển sang phải' : 'Move right'}
                            >
                              <span className="material-symbols-outlined text-xs">chevron_right</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStartEditCol(cIdx)}
                              className="p-1 rounded hover:bg-[var(--app-primary)]/10 text-[var(--app-primary)] cursor-pointer"
                              title={lang === 'vi' ? 'Sửa tên cột' : 'Edit column'}
                            >
                              <span className="material-symbols-outlined text-xs">edit</span>
                            </button>
                            {columns.length > 2 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveColumn(cIdx)}
                                className="p-1 rounded hover:bg-red-500/10 text-red-500 cursor-pointer"
                                title={lang === 'vi' ? 'Xoá cột' : 'Delete column'}
                              >
                                <span className="material-symbols-outlined text-xs">close</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rIdx) => (
                  <tr key={rIdx} className="border-b border-[var(--app-border)] last:border-0 hover:bg-[var(--md-sys-color-surface-container-low)]">
                    <td className="p-3 font-semibold text-[var(--app-text-primary)]">
                      {editingRowIdx === rIdx ? (
                        <div className="flex items-center space-x-1">
                          <input
                            type="text"
                            value={editingRowVal}
                            autoFocus
                            onChange={(e) => setEditingRowVal(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveEditRow(rIdx);
                              if (e.key === 'Escape') setEditingRowIdx(null);
                            }}
                            className="w-full px-2 py-1 text-sm border rounded border-[var(--app-primary)] bg-[var(--app-card-bg)] text-[var(--app-text-primary)]"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEditRow(rIdx)}
                            className="p-1 rounded text-green-600 hover:bg-green-500/10"
                            title={lang === 'vi' ? 'Lưu' : 'Save'}
                          >
                            <span className="material-symbols-outlined text-sm">check</span>
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm truncate max-w-[160px]" title={row}>
                            {row}
                          </span>
                          {/* Row Controls: Move Up, Move Down, Edit, Delete */}
                          <div className="flex items-center space-x-0.5 shrink-0">
                            <button
                              type="button"
                              disabled={rIdx === 0}
                              onClick={() => handleMoveRow(rIdx, -1)}
                              className="p-1 rounded hover:bg-[var(--app-border)] text-[var(--app-text-secondary)] disabled:opacity-20 cursor-pointer"
                              title={lang === 'vi' ? 'Chuyển lên' : 'Move up'}
                            >
                              <span className="material-symbols-outlined text-xs">arrow_upward</span>
                            </button>
                            <button
                              type="button"
                              disabled={rIdx === rows.length - 1}
                              onClick={() => handleMoveRow(rIdx, 1)}
                              className="p-1 rounded hover:bg-[var(--app-border)] text-[var(--app-text-secondary)] disabled:opacity-20 cursor-pointer"
                              title={lang === 'vi' ? 'Chuyển xuống' : 'Move down'}
                            >
                              <span className="material-symbols-outlined text-xs">arrow_downward</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStartEditRow(rIdx)}
                              className="p-1 rounded hover:bg-[var(--app-primary)]/10 text-[var(--app-primary)] cursor-pointer"
                              title={lang === 'vi' ? 'Sửa tên hàng' : 'Edit row'}
                            >
                              <span className="material-symbols-outlined text-xs">edit</span>
                            </button>
                            {rows.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemoveRow(rIdx)}
                                className="p-1 rounded hover:bg-red-500/10 text-red-500 cursor-pointer"
                                title={lang === 'vi' ? 'Xoá hàng' : 'Delete row'}
                              >
                                <span className="material-symbols-outlined text-xs">delete</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </td>
                    {columns.map((col, cIdx) => {
                      const isCorrect = correctGrid[row] === col;
                      return (
                        <td key={cIdx} className="p-3 text-center border-l border-[var(--app-border)]">
                          <div className="flex items-center justify-center">
                            <MdRadio
                              name={`grid_correct_${rIdx}`}
                              checked={isCorrect}
                              onChange={() => handleSetRowCorrectCol(row, col)}
                            />
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Partial Grading Switch */}
        <div className="pt-3 border-t border-[var(--app-border)] flex items-center justify-between">
          <div>
            <span className="text-sm font-bold text-[var(--app-title)] block">
              {lang === 'vi' ? 'Chấm điểm từng phần' : 'Partial grading'}
            </span>
            <span className="text-xs sm:text-sm text-[var(--app-text-secondary)] block">
              {lang === 'vi'
                ? 'Tính điểm theo tỷ lệ các hàng chọn đúng cột'
                : 'Award marks proportionally based on correctly matched rows'}
            </span>
          </div>
          <MdSwitch
            selected={content.allow_partial_grading !== false}
            onChange={(e: any) =>
              setContent({ ...content, allow_partial_grading: e.target.selected })
            }
          />
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 11. Labeling Editor (Image Upload + Coordinates Pins + False Labels)
// ----------------------------------------------------
export function LabelingEditor({
  content,
  setContent,
  lang,
}: {
  content: any;
  setContent: (c: any) => void;
  lang: string;
}) {
  const [imageUrl, setImageUrl] = useState(content.image_url || '');
  const [newFalseLabel, setNewFalseLabel] = useState('');
  const imgRef = useRef<HTMLImageElement>(null);

  // Dragging pin state
  const [activePinId, setActivePinId] = useState<string | null>(null);
  const isDraggingRef = useRef(false);

  const pins: Array<{ id: string; label: string; correctLabel: string; x: number; y: number }> =
    content.pins || [];
  const distractors: string[] = content.distractors || [];

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const oldUrl = imageUrl;
    try {
      const url = await uploadImageFile(file);
      if (oldUrl && oldUrl !== url) {
        deleteR2MediaClient(oldUrl);
      }
      setImageUrl(url);
      setContent({ ...content, image_url: url });
    } catch (err: any) {
      console.error('Image upload failed', err);
    } finally {
      e.target.value = '';
    }
  };

  const handlePointerDownPin = (e: React.PointerEvent, pinId: string) => {
    e.stopPropagation();
    isDraggingRef.current = true;
    setActivePinId(pinId);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMovePin = (e: React.PointerEvent) => {
    if (!activePinId || !imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const x = Math.round(Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.round(Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100)));
    const nextPins = pins.map((p) => (p.id === activePinId ? { ...p, x, y } : p));
    setContent({ ...content, pins: nextPins });
  };

  const handlePointerUpPin = (e: React.PointerEvent) => {
    if (activePinId) {
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
      setActivePinId(null);
      setTimeout(() => {
        isDraggingRef.current = false;
      }, 50);
    }
  };

  const handleImageClick = (e: React.MouseEvent<HTMLImageElement>) => {
    if (isDraggingRef.current || activePinId) return;
    if (!imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);

    const nextId = String(pins.length + 1);
    const newPin = {
      id: nextId,
      label: `Vị trí ${nextId}`,
      correctLabel: '',
      x,
      y,
    };
    const nextPins = [...pins, newPin];
    setContent({ ...content, pins: nextPins });
  };

  const handleUpdatePinLabel = (pinId: string, val: string) => {
    const nextPins = pins.map((p) =>
      p.id === pinId ? { ...p, correctLabel: val, label: val } : p
    );
    setContent({ ...content, pins: nextPins });
  };

  const handleRemovePin = (pinId: string) => {
    const nextPins = pins.filter((p) => p.id !== pinId);
    setContent({ ...content, pins: nextPins });
  };

  const handleAddFalseLabel = () => {
    const text = newFalseLabel.trim();
    if (!text || distractors.includes(text)) return;
    const nextDistractors = [...distractors, text];
    setContent({
      ...content,
      distractors: nextDistractors,
      labels: [...pins.map((p) => p.correctLabel).filter(Boolean), ...nextDistractors],
    });
    setNewFalseLabel('');
  };

  const handleRemoveFalseLabel = (idx: number) => {
    const nextDistractors = distractors.filter((_, i) => i !== idx);
    setContent({
      ...content,
      distractors: nextDistractors,
      labels: [...pins.map((p) => p.correctLabel).filter(Boolean), ...nextDistractors],
    });
  };

  return (
    <div className="space-y-4">
      <div className="p-4 bg-[var(--app-card-bg)] rounded-2xl border border-[var(--app-border)] space-y-4">
        {/* Image Source */}
        <div className="space-y-2">
          <span className="text-sm font-bold text-[var(--app-title)] block">
            {lang === 'vi' ? 'Hình ảnh gắn nhãn:' : 'Image for Labeling:'}
          </span>
          <div className="flex items-center space-x-2">
            <div className="flex-1">
              <MdFilledTextField
                label={lang === 'vi' ? 'Đường dẫn ảnh (URL)' : 'Image URL'}
                value={imageUrl}
                onInput={(e: any) => {
                  setImageUrl(e.target.value);
                  setContent({ ...content, image_url: e.target.value });
                }}
                style={{ width: '100%' }}
              />
            </div>
            <label className="cursor-pointer">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <MdOutlinedButton type="button">
                <span className="material-symbols-outlined text-sm" slot="icon">upload</span>
                {lang === 'vi' ? 'Tải ảnh' : 'Upload'}
              </MdOutlinedButton>
            </label>
            {imageUrl && (
              <MdIconButton
                type="button"
                title={lang === 'vi' ? 'Xoá ảnh' : 'Remove image'}
                onClick={() => {
                  const old = imageUrl;
                  setImageUrl('');
                  setContent({ ...content, image_url: '' });
                  deleteR2MediaClient(old);
                }}
              >
                <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
                  delete
                </span>
              </MdIconButton>
            )}
          </div>
        </div>

        {/* Interactive Image with Click-to-Pin & Drag-to-Move */}
        {imageUrl && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[var(--app-title)] block">
                {lang === 'vi'
                  ? 'Nhấp chuột lên ảnh để tạo Pin, hoặc kéo rê Pin để đổi vị trí:'
                  : 'Click on image to place Pins, or drag Pins to reposition:'}
              </span>
            </div>
            <div className="relative inline-block border border-[var(--app-border)] rounded-2xl overflow-hidden max-w-full select-none">
              <img
                ref={imgRef}
                src={imageUrl}
                alt="Labeling"
                onClick={handleImageClick}
                className="max-h-96 object-contain cursor-crosshair block select-none"
              />
              {pins.map((pin) => (
                <div
                  key={pin.id}
                  style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                  onPointerDown={(e) => handlePointerDownPin(e, pin.id)}
                  onPointerMove={handlePointerMovePin}
                  onPointerUp={handlePointerUpPin}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[var(--app-primary)] text-white dark:text-black font-bold text-xs flex items-center justify-center shadow-lg ring-2 ring-white cursor-grab active:cursor-grabbing select-none transition-transform ${
                    activePinId === pin.id ? 'scale-125 ring-4 ring-emerald-500 z-20' : 'hover:scale-110 z-10'
                  }`}
                  title={`${lang === 'vi' ? 'Kéo để đổi vị trí Pin' : 'Drag to reposition Pin'} ${pin.id}`}
                >
                  {pin.id}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pins list & their correct labels */}
        {pins.length > 0 && (
          <div className="space-y-3 pt-3 border-t border-[var(--app-border)]">
            <span className="text-sm font-bold text-[var(--app-title)] block">
              {lang === 'vi' ? 'Đặt nhãn đúng cho từng vị trí Pin:' : 'Assign correct labels to pins:'}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {pins.map((pin) => (
                <div
                  key={pin.id}
                  className="p-3 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] flex items-center space-x-2"
                >
                  <span className="w-6 h-6 rounded-full bg-[var(--app-primary)] text-white dark:text-black font-bold text-xs flex items-center justify-center shrink-0">
                    {pin.id}
                  </span>
                  <div className="flex-1">
                    <MdFilledTextField
                      label={lang === 'vi' ? `Nhãn đúng cho Pin ${pin.id}` : `Label for Pin ${pin.id}`}
                      value={pin.correctLabel || ''}
                      onInput={(e: any) => handleUpdatePinLabel(pin.id, e.target.value)}
                      style={{ width: '100%' }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemovePin(pin.id)}
                    className="p-1 rounded-md text-red-500 hover:bg-red-500/10 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">delete</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Distractor / False Labels */}
        <div className="space-y-3 pt-3 border-t border-[var(--app-border)]">
          <span className="text-sm font-bold text-[var(--app-title)] block">
            {lang === 'vi' ? 'Thêm các nhãn sai (đáp án nhiễu):' : 'Add false labels (distractors):'}
          </span>
          <div className="flex items-center space-x-2">
            <div className="flex-1">
              <MdFilledTextField
                label={lang === 'vi' ? 'Nhập nhãn sai' : 'False label'}
                value={newFalseLabel}
                onInput={(e: any) => setNewFalseLabel(e.target.value)}
                onKeyDown={(e: any) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddFalseLabel();
                  }
                }}
                style={{ width: '100%' }}
              />
            </div>
            <MdFilledButton
              type="button"
              disabled={!newFalseLabel.trim()}
              onClick={handleAddFalseLabel}
            >
              <span className="material-symbols-outlined text-sm" slot="icon">add</span>
              {lang === 'vi' ? 'Thêm' : 'Add'}
            </MdFilledButton>
          </div>

          {distractors.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {distractors.map((d, dIdx) => (
                <div
                  key={dIdx}
                  className="px-3 py-1 rounded-full border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] font-bold text-sm inline-flex items-center space-x-1.5 shadow-2xs"
                >
                  <span>{d}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFalseLabel(dIdx)}
                    className="p-0.5 rounded-full hover:bg-red-500/10 text-red-500 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">close</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Partial Grading Switch */}
        <div className="pt-3 border-t border-[var(--app-border)] flex items-center justify-between">
          <div>
            <span className="text-sm font-bold text-[var(--app-title)] block">
              {lang === 'vi' ? 'Chấm điểm từng phần' : 'Partial grading'}
            </span>
            <span className="text-xs sm:text-sm text-[var(--app-text-secondary)] block">
              {lang === 'vi'
                ? 'Tính điểm theo tỷ lệ các vị trí gắn nhãn đúng'
                : 'Award marks proportionally based on correctly labeled pins'}
            </span>
          </div>
          <MdSwitch
            selected={content.allow_partial_grading !== false}
            onChange={(e: any) =>
              setContent({ ...content, allow_partial_grading: e.target.selected })
            }
          />
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 12. Hotspot Editor (Image Upload + Hotspots + isCorrect Toggle)
// ----------------------------------------------------
export function HotspotEditor({
  content,
  setContent,
  lang,
}: {
  content: any;
  setContent: (c: any) => void;
  lang: string;
}) {
  const [imageUrl, setImageUrl] = useState(content.image_url || '');
  const imgRef = useRef<HTMLImageElement>(null);

  // Dragging hotspot state
  const [activeSpotId, setActiveSpotId] = useState<string | null>(null);
  const isDraggingSpotRef = useRef(false);

  const hotspots: Array<{ id: string; name: string; x: number; y: number; radius: number; isCorrect: boolean }> =
    content.hotspots || [];

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const oldUrl = imageUrl;
    try {
      const url = await uploadImageFile(file);
      if (oldUrl && oldUrl !== url) {
        deleteR2MediaClient(oldUrl);
      }
      setImageUrl(url);
      setContent({ ...content, image_url: url });
    } catch (err: any) {
      console.error('Image upload failed', err);
    } finally {
      e.target.value = '';
    }
  };

  const handlePointerDownSpot = (e: React.PointerEvent, spotId: string) => {
    e.stopPropagation();
    isDraggingSpotRef.current = true;
    setActiveSpotId(spotId);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMoveSpot = (e: React.PointerEvent) => {
    if (!activeSpotId || !imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const x = Math.round(Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.round(Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100)));
    const nextSpots = hotspots.map((h) => (h.id === activeSpotId ? { ...h, x, y } : h));
    setContent({ ...content, hotspots: nextSpots });
  };

  const handlePointerUpSpot = (e: React.PointerEvent) => {
    if (activeSpotId) {
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
      setActiveSpotId(null);
      setTimeout(() => {
        isDraggingSpotRef.current = false;
      }, 50);
    }
  };

  const handleImageClick = (e: React.MouseEvent<HTMLImageElement>) => {
    if (isDraggingSpotRef.current || activeSpotId) return;
    if (!imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);

    const nextId = `spot_${Date.now()}`;
    const newSpot = {
      id: nextId,
      name: lang === 'vi' ? `Khu vực ${hotspots.length + 1}` : `Area ${hotspots.length + 1}`,
      x,
      y,
      radius: 6,
      isCorrect: true, // default to correct
    };
    setContent({ ...content, hotspots: [...hotspots, newSpot] });
  };

  const handleToggleSpotCorrect = (id: string, isCorrect: boolean) => {
    const nextSpots = hotspots.map((h) =>
      h.id === id ? { ...h, isCorrect } : h
    );
    setContent({ ...content, hotspots: nextSpots });
  };

  const handleUpdateSpotName = (id: string, name: string) => {
    const nextSpots = hotspots.map((h) =>
      h.id === id ? { ...h, name } : h
    );
    setContent({ ...content, hotspots: nextSpots });
  };

  const handleRemoveSpot = (id: string) => {
    const nextSpots = hotspots.filter((h) => h.id !== id);
    setContent({ ...content, hotspots: nextSpots });
  };

  return (
    <div className="space-y-4">
      <div className="p-4 bg-[var(--app-card-bg)] rounded-2xl border border-[var(--app-border)] space-y-4">
        {/* Image Source */}
        <div className="space-y-2">
          <span className="text-sm font-bold text-[var(--app-title)] block">
            {lang === 'vi' ? 'Hình ảnh điểm nóng (Hotspot):' : 'Hotspot Image:'}
          </span>
          <div className="flex items-center space-x-2">
            <div className="flex-1">
              <MdFilledTextField
                label={lang === 'vi' ? 'Đường dẫn ảnh (URL)' : 'Image URL'}
                value={imageUrl}
                onInput={(e: any) => {
                  setImageUrl(e.target.value);
                  setContent({ ...content, image_url: e.target.value });
                }}
                style={{ width: '100%' }}
              />
            </div>
            <label className="cursor-pointer">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <MdOutlinedButton type="button">
                <span className="material-symbols-outlined text-sm" slot="icon">upload</span>
                {lang === 'vi' ? 'Tải ảnh' : 'Upload'}
              </MdOutlinedButton>
            </label>
            {imageUrl && (
              <MdIconButton
                type="button"
                title={lang === 'vi' ? 'Xoá ảnh' : 'Remove image'}
                onClick={() => {
                  const old = imageUrl;
                  setImageUrl('');
                  setContent({ ...content, image_url: '' });
                  deleteR2MediaClient(old);
                }}
              >
                <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
                  delete
                </span>
              </MdIconButton>
            )}
          </div>
        </div>

        {/* Interactive Image with Click-to-add & Drag-to-move Hotspot */}
        {imageUrl && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[var(--app-title)] block">
                {lang === 'vi'
                  ? 'Nhấp chuột lên ảnh để tạo điểm nóng, hoặc kéo rê điểm để đổi vị trí:'
                  : 'Click on image to create hot spots, or drag spots to reposition:'}
              </span>
            </div>
            <div className="relative inline-block border border-[var(--app-border)] rounded-2xl overflow-hidden max-w-full select-none">
              <img
                ref={imgRef}
                src={imageUrl}
                alt="Hotspot"
                onClick={handleImageClick}
                className="max-h-96 object-contain cursor-crosshair block select-none"
              />
              {hotspots.map((h, idx) => (
                <div
                  key={h.id}
                  style={{ left: `${h.x}%`, top: `${h.y}%` }}
                  onPointerDown={(e) => handlePointerDownSpot(e, h.id)}
                  onPointerMove={handlePointerMoveSpot}
                  onPointerUp={handlePointerUpSpot}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold text-xs shadow-md transition-all cursor-grab active:cursor-grabbing select-none ${
                    h.isCorrect
                      ? 'border-green-600 bg-green-500/40 text-green-950 dark:text-green-100 ring-2 ring-green-400'
                      : 'border-red-500 bg-red-500/30 text-red-950 dark:text-red-100 ring-1 ring-red-400'
                  } ${activeSpotId === h.id ? 'scale-125 ring-4 ring-emerald-500 z-20' : 'hover:scale-110 z-10'}`}
                  title={`${h.name} (${h.isCorrect ? 'Đúng' : 'Sai'}) - ${lang === 'vi' ? 'Kéo để di chuyển' : 'Drag to move'}`}
                >
                  {idx + 1}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Hotspots list & isCorrect decisions */}
        {hotspots.length > 0 && (
          <div className="space-y-3 pt-3 border-t border-[var(--app-border)]">
            <span className="text-sm font-bold text-[var(--app-title)] block">
              {lang === 'vi'
                ? 'Cài đặt tên và quyết định điểm nào là đáp án ĐÚNG:'
                : 'Configure spot names and set which spots are CORRECT:'}
            </span>
            <div className="space-y-2.5">
              {hotspots.map((h, idx) => (
                <div
                  key={h.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                    h.isCorrect
                      ? 'border-green-500/40 bg-green-50/20 dark:bg-green-950/20'
                      : 'border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)]'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <span className="w-6 h-6 rounded-full bg-[var(--app-primary)] text-white dark:text-black font-bold text-xs flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="text-xs text-[var(--app-text-secondary)] font-medium">
                      ({h.x}%, {h.y}%)
                    </span>
                  </div>

                  <div className="flex-1 max-w-xs">
                    <MdFilledTextField
                      label={lang === 'vi' ? 'Tên điểm nóng' : 'Spot Name'}
                      value={h.name}
                      onInput={(e: any) => handleUpdateSpotName(h.id, e.target.value)}
                      style={{ width: '100%' }}
                    />
                  </div>

                  {/* Switch isCorrect */}
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-semibold text-[var(--app-title)]">
                      {lang === 'vi' ? 'Đáp án đúng' : 'Is Correct'}
                    </span>
                    <MdSwitch
                      selected={h.isCorrect}
                      onChange={(e: any) => handleToggleSpotCorrect(h.id, e.target.selected)}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveSpot(h.id)}
                    className="p-1 rounded-md text-red-500 hover:bg-red-500/10 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">delete</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Partial Grading Switch */}
        <div className="pt-3 border-t border-[var(--app-border)] flex items-center justify-between">
          <div>
            <span className="text-sm font-bold text-[var(--app-title)] block">
              {lang === 'vi' ? 'Chấm điểm từng phần' : 'Partial grading'}
            </span>
            <span className="text-xs sm:text-sm text-[var(--app-text-secondary)] block">
              {lang === 'vi'
                ? 'Tính điểm theo tỷ lệ các điểm nóng chọn đúng (trừ điểm chọn sai)'
                : 'Award marks proportionally based on correctly selected hotspots'}
            </span>
          </div>
          <MdSwitch
            selected={content.allow_partial_grading !== false}
            onChange={(e: any) =>
              setContent({ ...content, allow_partial_grading: e.target.selected })
            }
          />
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// 13. Open Ended Editor
// ----------------------------------------------------
export function OpenEndedEditor({
  content,
  setContent,
  lang,
}: {
  content: any;
  setContent: (c: any) => void;
  lang: string;
}) {
  const [criteriaMode, setCriteriaMode] = useState<'sample' | 'rubric' | 'both'>(() => {
    if (content.rubric && content.sampleAnswer) return 'both';
    if (content.rubric) return 'rubric';
    return 'sample';
  });

  const minWords = content.minWords !== undefined ? Number(content.minWords) : 5;
  const maxWords = content.maxWords !== undefined ? Number(content.maxWords) : 100;

  const handleModeChange = (mode: 'sample' | 'rubric' | 'both') => {
    setCriteriaMode(mode);
    if (mode === 'sample') {
      setContent({ ...content, rubric: null });
    } else if (mode === 'rubric') {
      setContent({ ...content, sampleAnswer: null });
    }
  };

  return (
    <div className="space-y-4">
      {/* Word Count Requirements */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <MdFilledTextField
          type="number"
          label={lang === 'vi' ? 'Số từ tối thiểu' : 'Min words'}
          value={String(minWords)}
          onInput={(e: any) =>
            setContent({
              ...content,
              minWords: parseInt(e.target.value) || 0,
              maxWords,
            })
          }
          style={{ width: '100%' }}
        />
        <MdFilledTextField
          type="number"
          label={lang === 'vi' ? 'Số từ tối đa' : 'Max words'}
          value={String(maxWords)}
          onInput={(e: any) =>
            setContent({
              ...content,
              minWords,
              maxWords: parseInt(e.target.value) || 100,
            })
          }
          style={{ width: '100%' }}
        />
      </div>

      {/* AI Evaluation Criteria Mode Selector */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
          <span className="text-sm font-bold text-[var(--app-title)]">
            {lang === 'vi' ? 'Cơ sở chấm điểm AI:' : 'AI grading basis:'}
          </span>

          {/* Segmented Pill Buttons */}
          <div className="inline-flex rounded-xl p-1 bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] self-start sm:self-auto">
            <button
              type="button"
              onClick={() => handleModeChange('sample')}
              className={`px-3 py-1 text-sm font-bold rounded-lg transition-all cursor-pointer ${
                criteriaMode === 'sample'
                  ? 'bg-[var(--app-primary)] text-white shadow-2xs'
                  : 'text-[var(--app-text-secondary)] hover:text-[var(--app-title)]'
              }`}
            >
              {lang === 'vi' ? 'Đáp án mẫu' : 'Sample answer'}
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('rubric')}
              className={`px-3 py-1 text-sm font-bold rounded-lg transition-all cursor-pointer ${
                criteriaMode === 'rubric'
                  ? 'bg-[var(--app-primary)] text-white shadow-2xs'
                  : 'text-[var(--app-text-secondary)] hover:text-[var(--app-title)]'
              }`}
            >
              {lang === 'vi' ? 'Tiêu chí chấm' : 'Grading rubric'}
            </button>
            <button
              type="button"
              onClick={() => setCriteriaMode('both')}
              className={`px-3 py-1 text-sm font-bold rounded-lg transition-all cursor-pointer ${
                criteriaMode === 'both'
                  ? 'bg-[var(--app-primary)] text-white shadow-2xs'
                  : 'text-[var(--app-text-secondary)] hover:text-[var(--app-title)]'
              }`}
            >
              {lang === 'vi' ? 'Cả hai' : 'Both'}
            </button>
          </div>
        </div>

        {/* 1. Sample Answer Editor */}
        {(criteriaMode === 'sample' || criteriaMode === 'both') && (
          <div className="space-y-1.5 animate-fadeIn">
            <label className="block text-sm font-bold text-[var(--app-title)]">
              {lang === 'vi' ? 'Đáp án mẫu:' : 'Sample answer:'}
            </label>
            <Md3RichTextEditor
              content={content.sampleAnswer || ''}
              onChange={(val) => setContent({ ...content, sampleAnswer: val })}
              placeholder={
                lang === 'vi'
                  ? 'Nhập câu trả lời hoặc bài viết mẫu để AI đối chiếu chấm điểm...'
                  : 'Enter reference or sample answer for AI grading...'
              }
              minHeight="100px"
              compact
            />
          </div>
        )}

        {/* 2. Grading Rubric Editor */}
        {(criteriaMode === 'rubric' || criteriaMode === 'both') && (
          <div className="space-y-1.5 animate-fadeIn">
            <label className="block text-sm font-bold text-[var(--app-title)]">
              {lang === 'vi' ? 'Tiêu chí chấm:' : 'Grading rubric:'}
            </label>
            <Md3RichTextEditor
              content={content.rubric || ''}
              onChange={(val) => setContent({ ...content, rubric: val })}
              placeholder={
                lang === 'vi'
                  ? 'Nhập thang điểm, tiêu chí cụ thể hoặc các ý bắt buộc cần có...'
                  : 'Enter grading rubric, criteria or required key points...'
              }
              minHeight="100px"
              compact
            />
          </div>
        )}
      </div>
    </div>
  );
}

// ----------------------------------------------------
// Main Type Editor Dispatcher
// ----------------------------------------------------
export function renderTypeEditor(
  qtype: QuestionType,
  content: any,
  setContent: (c: any) => void,
  lang: string,
  showSnackbar: (msg: string, type?: 'success' | 'error' | 'info') => void,
  title: string = ''
) {
  switch (qtype) {
    case 'multiple_choice':
    case 'multi_select':
      return (
        <MultipleChoiceEditor
          content={content}
          setContent={setContent}
          lang={lang}
          showSnackbar={showSnackbar}
        />
      );

    case 'true_false':
      return (
        <TrueFalseEditor
          content={content}
          setContent={setContent}
          lang={lang}
        />
      );

    case 'fill_in_blanks':
      return (
        <FillInBlanksEditor
          title={title}
          content={content}
          setContent={setContent}
          lang={lang}
          showSnackbar={showSnackbar}
        />
      );

    case 'passage':
      return (
        <PassageEditor
          content={content}
          setContent={setContent}
          lang={lang}
          showSnackbar={showSnackbar}
        />
      );

    case 'drag_and_drop':
      return (
        <DragAndDropEditor
          title={title}
          content={content}
          setContent={setContent}
          lang={lang}
          isDropdown={false}
        />
      );

    case 'dropdown':
      return (
        <DragAndDropEditor
          title={title}
          content={content}
          setContent={setContent}
          lang={lang}
          isDropdown={true}
        />
      );

    case 'categorize':
      return (
        <CategorizeEditor
          content={content}
          setContent={setContent}
          lang={lang}
          showSnackbar={showSnackbar}
        />
      );

    case 'reorder':
      return (
        <ReorderEditor
          content={content}
          setContent={setContent}
          lang={lang}
        />
      );

    case 'match':
      return (
        <MatchEditor
          content={content}
          setContent={setContent}
          lang={lang}
        />
      );

    case 'hot_text':
      return (
        <HotTextEditor
          title={title}
          content={content}
          setContent={setContent}
          lang={lang}
        />
      );

    case 'match_table_grid':
      return (
        <MatchTableGridEditor
          content={content}
          setContent={setContent}
          lang={lang}
        />
      );

    case 'labeling':
      return (
        <LabelingEditor
          content={content}
          setContent={setContent}
          lang={lang}
        />
      );

    case 'hotspot':
      return (
        <HotspotEditor
          content={content}
          setContent={setContent}
          lang={lang}
        />
      );

    case 'open_ended':
      return (
        <OpenEndedEditor
          content={content}
          setContent={setContent}
          lang={lang}
        />
      );

    default:
      return (
        <div className="space-y-2">
          <MdFilledTextField
            type="textarea"
            rows={4}
            label={lang === 'vi' ? 'Cấu hình chi tiết (JSON):' : 'Detailed configuration (JSON):'}
            value={typeof content === 'object' ? JSON.stringify(content, null, 2) : content}
            onInput={(e: any) => {
              try {
                setContent(JSON.parse(e.target.value));
              } catch {
                // Keep raw
              }
            }}
            placeholder="{}"
            style={{ width: '100%' }}
          />
        </div>
      );
  }
}
