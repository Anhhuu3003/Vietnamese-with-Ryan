'use client';

import React, { useState, useEffect } from 'react';
import {
  QuizQuestion,
  QuizCategory,
  QuestionType,
  getQuestionTypeLabel,
  BlankItem,
  normalizeBlanks,
  extractBlanksFromQuestionText,
} from '@/lib/quiz-db';
import { CEFR_DIFFICULTY_MAP, CEFRLevel } from '@/lib/cat-engine';
import { useApp } from '@/context/AppContext';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdTextButton,
  MdIconButton,
  MdFilledTextField,
  MdFilledSelect,
  MdSelectOption,
  MdSwitch,
  MdDialog,
  MdRadio,
  MdCheckbox,
} from '@/components/md3';
import { Md3RichTextEditor } from '@/components/tiptap';
import { renderTypeEditor, FillInBlanksEditor } from './QuestionTypeEditors';
import QuestionPreviewModal from './QuestionPreviewModal';

const QUESTION_TYPES: { type: QuestionType; icon: string; vi: string; en: string }[] = [
  { type: 'multiple_choice', icon: 'check_box', vi: 'Trắc nghiệm', en: 'Multiple Choice' },
  { type: 'true_false', icon: 'rule', vi: 'Đúng / Sai', en: 'True / False' },
  { type: 'fill_in_blanks', icon: 'space_bar', vi: 'Điền chỗ trống', en: 'Fill in blanks' },
  { type: 'open_ended', icon: 'edit_note', vi: 'Tự luận', en: 'Open Ended' },
  { type: 'passage', icon: 'menu_book', vi: 'Đọc hiểu', en: 'Passage' },
  { type: 'drag_and_drop', icon: 'drag_indicator', vi: 'Kéo thả chữ', en: 'Drag and Drop' },
  { type: 'dropdown', icon: 'arrow_drop_down_circle', vi: 'Menu thả xuống', en: 'Dropdown' },
  { type: 'categorize', icon: 'category', vi: 'Phân loại nhóm', en: 'Categorize' },
  { type: 'reorder', icon: 'low_priority', vi: 'Sắp xếp thứ tự', en: 'Reorder' },
  { type: 'match', icon: 'cable', vi: 'Nối cột', en: 'Match' },
  { type: 'hot_text', icon: 'highlight', vi: 'Chọn từ văn bản', en: 'Hot text' },
  { type: 'match_table_grid', icon: 'grid_on', vi: 'Ma trận tích chọn', en: 'Match Table' },
  { type: 'labeling', icon: 'label', vi: 'Gắn nhãn ảnh', en: 'Labeling' },
  { type: 'hotspot', icon: 'adjust', vi: 'Điểm nóng ảnh', en: 'Hotspot' },
];

const TIME_LIMIT_OPTIONS = [
  { seconds: 10, vi: '10 giây', en: '10 seconds' },
  { seconds: 20, vi: '20 giây', en: '20 seconds' },
  { seconds: 30, vi: '30 giây', en: '30 seconds' },
  { seconds: 45, vi: '45 giây', en: '45 seconds' },
  { seconds: 60, vi: '1 phút', en: '1 minute' },
  { seconds: 90, vi: '90 giây', en: '90 seconds' },
  { seconds: 120, vi: '2 phút', en: '2 minutes' },
  { seconds: 180, vi: '3 phút', en: '3 minutes' },
  { seconds: 300, vi: '5 phút', en: '5 minutes' },
  { seconds: 0, vi: 'Không giới hạn', en: 'Unlimited' },
];

const STANDARD_POINT_VALUES = [0.5, 1, 2, 3, 4, 5, 10];

interface QuestionEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (question: Partial<QuizQuestion>) => Promise<void>;
  initialQuestion?: QuizQuestion | null;
  categories: QuizCategory[];
}

export default function QuestionEditorModal({
  isOpen,
  onClose,
  onSave,
  initialQuestion,
  categories,
}: QuestionEditorModalProps) {
  const { showSnackbar, lang } = useApp();

  // Core Question State
  const [title, setTitle] = useState(initialQuestion?.title || '');
  const [level, setLevel] = useState<CEFRLevel>(initialQuestion?.level || 'A1');
  const [qtype, setQtype] = useState<QuestionType>(
    initialQuestion?.qtype === 'multi_select'
      ? 'multiple_choice'
      : (initialQuestion?.qtype || 'multiple_choice')
  );
  const [categoryId, setCategoryId] = useState(initialQuestion?.category_id || '');
  const [explanation, setExplanation] = useState(
    initialQuestion?.content?.explanation || initialQuestion?.explanation || ''
  );
  const [hint, setHint] = useState<string>(
    initialQuestion?.content?.hint || initialQuestion?.hint || ''
  );
  const [showHintModal, setShowHintModal] = useState(false);

  useEffect(() => {
    if (initialQuestion) {
      setTitle(initialQuestion.title || '');
      setLevel(initialQuestion.level || 'A1');
      setQtype(
        initialQuestion.qtype === 'multi_select'
          ? 'multiple_choice'
          : (initialQuestion.qtype || 'multiple_choice')
      );
      setCategoryId(initialQuestion.category_id || '');
      setExplanation(initialQuestion.content?.explanation || initialQuestion.explanation || '');
      setHint(initialQuestion.content?.hint || initialQuestion.hint || '');
      setMarks(Number(initialQuestion.content?.marks) || 1.0);
      setTimeLimit(
        initialQuestion.content?.time_limit_seconds !== undefined
          ? Number(initialQuestion.content.time_limit_seconds)
          : 30
      );
      setCatA(initialQuestion.cat_a ?? 1.0);
      setCatB(initialQuestion.cat_b ?? 0.0);
      setCatC(initialQuestion.cat_c ?? 0.0);
      setContent(initialQuestion.content || {});
    } else {
      setTitle('');
      setLevel('A1');
      setQtype('multiple_choice');
      setCategoryId('');
      setExplanation('');
      setHint('');
      setMarks(1.0);
      setTimeLimit(30);
      setCatA(1.0);
      setCatB(-2.0);
      setCatC(0.0);
      setContent({
        correctAnswer: 'opt_1',
        correctAnswers: ['opt_1'],
        options: [
          { id: 'opt_1', text: '' },
          { id: 'opt_2', text: '' },
          { id: 'opt_3', text: '' },
          { id: 'opt_4', text: '' },
        ],
        multiple_answers: false,
        layout: 'horizontal',
        shuffle_options: true,
        allow_partial_grading: true,
        marks: 1.0,
        time_limit_seconds: 30,
      });
    }
  }, [initialQuestion]);

  // Time & Points State
  const [marks, setMarks] = useState<number>(Number(initialQuestion?.content?.marks) || 1.0);
  const [timeLimit, setTimeLimit] = useState<number>(
    initialQuestion?.content?.time_limit_seconds !== undefined
      ? Number(initialQuestion.content.time_limit_seconds)
      : 30
  );

  // Custom Points & Custom Time Dialog States
  const [showCustomMarksModal, setShowCustomMarksModal] = useState(false);
  const [customMarksInput, setCustomMarksInput] = useState(String(marks));
  const [showCustomTimeModal, setShowCustomTimeModal] = useState(false);
  const [customTimeInput, setCustomTimeInput] = useState(String(timeLimit));

  // CAT Parameters
  const [catA, setCatA] = useState(initialQuestion?.cat_a ?? 1.0);
  const [catB, setCatB] = useState(
    initialQuestion?.cat_b ?? CEFR_DIFFICULTY_MAP[initialQuestion?.level || 'A1'] ?? -2.0
  );
  const [catC, setCatC] = useState(initialQuestion?.cat_c ?? 0.0);

  // Content JSON
  const [content, setContent] = useState<any>(() => {
    const raw = initialQuestion?.content || {};
    const isMulti = initialQuestion?.qtype === 'multi_select' || Boolean(raw.multiple_answers);
    const rawOptions =
      Array.isArray(raw.options) && raw.options.length >= 2
        ? raw.options
        : [
            { id: 'opt_1', text: '' },
            { id: 'opt_2', text: '' },
            { id: 'opt_3', text: '' },
            { id: 'opt_4', text: '' },
          ];

    return {
      correctAnswer: raw.correctAnswer || (Array.isArray(raw.correctAnswers) ? raw.correctAnswers[0] : 'opt_1'),
      correctAnswers: Array.isArray(raw.correctAnswers)
        ? raw.correctAnswers
        : (raw.correctAnswer ? [raw.correctAnswer] : ['opt_1']),
      ...raw,
      options: rawOptions.map((opt: any) => ({
        id: opt.id,
        text: opt.text || '',
        image_url: opt.image_url || null,
      })),
      multiple_answers: isMulti,
      layout: raw.layout || 'horizontal',
      shuffle_options: raw.shuffle_options ?? true,
      allow_partial_grading: raw.allow_partial_grading ?? true,
      marks: raw.marks ?? 1.0,
      time_limit_seconds: raw.time_limit_seconds ?? 30,
    };
  });

  const [saving, setSaving] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showExplanationModal, setShowExplanationModal] = useState(false);
  const [showAdvancedSettingsModal, setShowAdvancedSettingsModal] = useState(false);

  if (!isOpen) return null;

  // Options helpers for Multiple Choice
  const options: any[] = content.options || [];
  const isMulti = Boolean(content.multiple_answers);

  const handleToggleMultipleAnswers = (selected: boolean) => {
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

  // Handlers for Points
  const handlePointsChange = (val: string) => {
    if (val === 'custom') {
      setCustomMarksInput(String(marks));
      setShowCustomMarksModal(true);
      return;
    }
    const num = parseFloat(val);
    if (!isNaN(num) && num >= 0) {
      setMarks(num);
      setContent({ ...content, marks: num });
    }
  };

  const handleApplyCustomMarks = () => {
    const num = parseFloat(customMarksInput);
    if (isNaN(num) || num < 0) {
      showSnackbar(lang === 'vi' ? 'Vui lòng nhập số điểm hợp lệ' : 'Please enter valid points', 'error');
      return;
    }
    setMarks(num);
    setContent({ ...content, marks: num });
    setShowCustomMarksModal(false);
  };

  // Handlers for Time Limit
  const handleTimeChange = (val: string) => {
    if (val === 'custom') {
      setCustomTimeInput(String(timeLimit));
      setShowCustomTimeModal(true);
      return;
    }
    const num = parseInt(val, 10);
    if (!isNaN(num) && num >= 0) {
      setTimeLimit(num);
      setContent({ ...content, time_limit_seconds: num });
    }
  };

  const handleApplyCustomTime = () => {
    const num = parseInt(customTimeInput, 10);
    if (isNaN(num) || num < 0) {
      showSnackbar(lang === 'vi' ? 'Vui lòng nhập số giây hợp lệ' : 'Please enter valid seconds', 'error');
      return;
    }
    setTimeLimit(num);
    setContent({ ...content, time_limit_seconds: num });
    setShowCustomTimeModal(false);
  };

  // Submit and Save
  async function handleSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();

    const plainTitle = title.replace(/<[^>]*>/g, '').trim();
    if (!plainTitle && !title.includes('<img') && !title.includes('<audio') && !title.includes('<video')) {
      showSnackbar(
        lang === 'vi' ? 'Vui lòng nhập nội dung câu hỏi' : 'Please enter question content',
        'error'
      );
      return;
    }

    if (qtype === 'multiple_choice') {
      const isMultiChoice = Boolean(content.multiple_answers);
      if (isMultiChoice) {
        if (!content.correctAnswers || content.correctAnswers.length === 0) {
          showSnackbar(
            lang === 'vi'
              ? 'Vui lòng chọn ít nhất 1 đáp án đúng cho câu hỏi'
              : 'Please select at least 1 correct answer',
            'error'
          );
          return;
        }
      } else {
        if (!content.correctAnswer) {
          showSnackbar(
            lang === 'vi'
              ? 'Vui lòng chọn 1 đáp án đúng cho câu hỏi'
              : 'Please select a correct answer',
            'error'
          );
          return;
        }
      }
    }

    if (qtype === 'true_false') {
      if (content.correctAnswer === undefined || content.correctAnswer === null) {
        content.correctAnswer = true;
      }
    }

    let finalBlanksForSave: BlankItem[] = [];
    if (qtype === 'fill_in_blanks') {
      const extracted = extractBlanksFromQuestionText(title);
      if (extracted.length === 0) {
        showSnackbar(
          lang === 'vi'
            ? 'Vui lòng chèn ít nhất 1 chỗ trống {{đáp án}} trong nội dung câu hỏi'
            : 'Please insert at least one blank {{answer}} in question content',
          'error'
        );
        return;
      }
      const curr = normalizeBlanks(content.blanks);
      finalBlanksForSave = extracted.map((ext, idx) => {
        const existing = curr[idx];
        const separate_boxes = existing ? Boolean(existing.separate_boxes) : false;
        return {
          id: existing?.id || `blank_${idx + 1}`,
          answer: ext.answer,
          alternatives: separate_boxes ? [] : ext.alternatives,
          separate_boxes,
        };
      });
    }

    try {
      setSaving(true);
      const finalContent = {
        ...content,
        allow_partial_grading: content.allow_partial_grading !== false,
        hint: hint.trim() || null,
        marks: Number(marks) || 1.0,
        time_limit_seconds: Number(timeLimit) || 30,
      };

      if (qtype === 'fill_in_blanks') {
        finalContent.text = title;
        finalContent.blanks = finalBlanksForSave;
        finalContent.ignore_accent_marks = content.ignore_accent_marks !== false;
        finalContent.allow_partial_grading = content.allow_partial_grading !== false;
      } else if (qtype === 'open_ended') {
        finalContent.minWords = content.minWords !== undefined ? Number(content.minWords) : 5;
        finalContent.maxWords = content.maxWords !== undefined ? Number(content.maxWords) : 100;
        finalContent.sampleAnswer = content.sampleAnswer || null;
        finalContent.rubric = content.rubric || null;
      } else if (
        qtype === 'drag_and_drop' ||
        qtype === 'dropdown' ||
        qtype === 'hot_text'
      ) {
        finalContent.text = title;
      } else if (qtype === 'categorize') {
        const cleanCats = Array.isArray(content.categories)
          ? content.categories
              .map((c: any) => (typeof c === 'string' ? c.trim() : ''))
              .filter(Boolean)
          : [];
        const cleanItems = (Array.isArray(content.items) ? content.items : [])
          .filter(
            (i: any) =>
              i &&
              typeof i === 'object' &&
              !Array.isArray(i) &&
              typeof i.text === 'string' &&
              i.text.trim()
          )
          .map((i: any, idx: number) => ({
            id: String(i.id || `cat_item_${idx + 1}`),
            text: String(i.text).trim(),
            correctCategory: String(i.correctCategory || '').trim(),
          }))
          .filter((i: any) => cleanCats.includes(i.correctCategory));

        finalContent.categories = cleanCats;
        finalContent.items = cleanItems;
        delete finalContent.options;
        delete finalContent.correctAnswer;
        delete finalContent.correctAnswers;
        delete finalContent.slots;
        delete finalContent.dropdowns;
        delete finalContent.distractors;
        delete finalContent.correctOrder;
        delete finalContent.pairs;
        delete finalContent.blanks;
      }

      await onSave({
        id: initialQuestion?.id,
        title: title.trim(),
        level,
        qtype,
        category_id: categoryId || null,
        hint: hint.trim() || null,
        explanation: explanation.trim() || null,
        cat_a: Number(catA) || 1.0,
        cat_b: Number(catB) || 0.0,
        cat_c: Number(catC) || 0.0,
        content: finalContent,
      });

      showSnackbar(
        lang === 'vi' ? 'Đã lưu câu hỏi thành công!' : 'Question saved successfully!',
        'success'
      );
      onClose();
    } catch (err: any) {
      showSnackbar(
        `${lang === 'vi' ? 'Lỗi lưu câu hỏi: ' : 'Error saving question: '}${err.message}`,
        'error'
      );
    } finally {
      setSaving(false);
    }
  }

  const handleQtypeChange = (newType: QuestionType) => {
    setQtype(newType);
    if (newType === 'categorize') {
      const cleanCats = Array.isArray(content.categories)
        ? content.categories
            .map((c: any) => (typeof c === 'string' ? c.trim() : ''))
            .filter(Boolean)
        : [];
      const cleanItems = (Array.isArray(content.items) ? content.items : [])
        .filter(
          (i: any) =>
            i &&
            typeof i === 'object' &&
            !Array.isArray(i) &&
            typeof i.text === 'string' &&
            i.text.trim()
        )
        .map((i: any, idx: number) => ({
          id: String(i.id || `cat_item_${idx + 1}`),
          text: String(i.text).trim(),
          correctCategory: String(i.correctCategory || '').trim(),
        }))
        .filter((i: any) => cleanCats.includes(i.correctCategory));

      setContent((prev: any) => {
        const next = { ...prev };
        delete next.options;
        delete next.correctAnswer;
        delete next.correctAnswers;
        delete next.slots;
        delete next.dropdowns;
        delete next.distractors;
        delete next.correctOrder;
        delete next.pairs;
        delete next.blanks;
        return {
          ...next,
          categories: cleanCats,
          items: cleanItems,
        };
      });
    }
  };

  // Question representation for preview
  const extractedBlanksForPreview = qtype === 'fill_in_blanks' ? extractBlanksFromQuestionText(title) : [];
  const currBlanksForPreview = normalizeBlanks(content.blanks);
  const syncedBlanksForPreview = qtype === 'fill_in_blanks'
    ? extractedBlanksForPreview.map((ext, idx) => {
        const existing = currBlanksForPreview[idx];
        const separate_boxes = existing ? Boolean(existing.separate_boxes) : false;
        return {
          id: existing?.id || `blank_${idx + 1}`,
          answer: ext.answer,
          alternatives: separate_boxes ? [] : ext.alternatives,
          separate_boxes,
        };
      })
    : content.blanks;

  const previewContent = {
    ...content,
    minWords: qtype === 'open_ended' ? (content.minWords !== undefined ? Number(content.minWords) : 5) : content.minWords,
    maxWords: qtype === 'open_ended' ? (content.maxWords !== undefined ? Number(content.maxWords) : 100) : content.maxWords,
    sampleAnswer: content.sampleAnswer || null,
    rubric: content.rubric || null,
    text: title.trim(),
    blanks: syncedBlanksForPreview,
    ignore_accent_marks: content.ignore_accent_marks !== false,
    allow_partial_grading: content.allow_partial_grading !== false,
    hint: hint.trim() || null,
    explanation: explanation.trim() || null,
    marks: Number(marks) || 1.0,
    time_limit_seconds: Number(timeLimit) || 30,
  };

  if (qtype === 'categorize') {
    const cleanCats = Array.isArray(content.categories)
      ? content.categories
          .map((c: any) => (typeof c === 'string' ? c.trim() : ''))
          .filter(Boolean)
      : [];
    const cleanItems = (Array.isArray(content.items) ? content.items : [])
      .filter(
        (i: any) =>
          i &&
          typeof i === 'object' &&
          !Array.isArray(i) &&
          typeof i.text === 'string' &&
          i.text.trim()
      )
      .map((i: any, idx: number) => ({
        id: String(i.id || `cat_item_${idx + 1}`),
        text: String(i.text).trim(),
        correctCategory: String(i.correctCategory || '').trim(),
      }))
      .filter((i: any) => cleanCats.includes(i.correctCategory));

    previewContent.categories = cleanCats;
    previewContent.items = cleanItems;
    delete previewContent.options;
    delete previewContent.correctAnswer;
    delete previewContent.correctAnswers;
    delete previewContent.slots;
    delete previewContent.dropdowns;
    delete previewContent.distractors;
    delete previewContent.correctOrder;
    delete previewContent.pairs;
    delete previewContent.blanks;
  }

  const previewQuestionObj: QuizQuestion = {
    id: initialQuestion?.id || 'temp_preview_id',
    category_id: categoryId || null,
    level,
    qtype,
    title: title.trim() || (lang === 'vi' ? 'Nội dung câu hỏi' : 'Question content'),
    content: previewContent,
    hint: hint.trim() || null,
    explanation: explanation.trim() || null,
    cat_a: Number(catA) || 1.0,
    cat_b: Number(catB) || 0.0,
    cat_c: Number(catC) || 0.0,
    times_answered: 0,
    times_correct: 0,
  };

  const isCustomPoint = !STANDARD_POINT_VALUES.includes(marks);
  const isCustomTime = !TIME_LIMIT_OPTIONS.some((t) => t.seconds === timeLimit);

  return (
    <div className="fixed inset-0 z-50 bg-[var(--app-bg)] flex flex-col overflow-y-auto animate-fadeIn select-none">
      {/* =========================================================================
          1. TOP NAVIGATION & CONTROLS BAR (All Standard MD3 Select Dropdowns)
          ========================================================================= */}
      <header className="sticky top-0 z-40 bg-[var(--app-card-bg)] border-b border-[var(--app-border)] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        {/* Left: Back button & Question Type Dropdown (MdFilledSelect) */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          <MdIconButton onClick={onClose} title={lang === 'vi' ? 'Quay lại' : 'Back'}>
            <span className="material-symbols-outlined text-xl">arrow_back</span>
          </MdIconButton>

          <div className="min-w-[170px] sm:min-w-[190px]">
            <MdFilledSelect
              label={lang === 'vi' ? 'Loại câu hỏi' : 'Question type'}
              value={qtype}
              onChange={(e: any) => handleQtypeChange(e.target.value as QuestionType)}
              style={{ width: '100%' }}
            >
              {QUESTION_TYPES.map((qt) => (
                <MdSelectOption key={qt.type} value={qt.type}>
                  <div slot="headline">{lang === 'vi' ? qt.vi : qt.en}</div>
                </MdSelectOption>
              ))}
            </MdFilledSelect>
          </div>
        </div>

        {/* Right: Trình độ, Điểm số, Thời gian, Danh mục (MD3 Dropdowns) & Actions */}
        <div className="flex items-center space-x-2 sm:space-x-2.5 overflow-x-auto flex-wrap sm:flex-nowrap gap-y-2">
          {/* CEFR Level MD3 Select */}
          <div className="min-w-[105px]">
            <MdFilledSelect
              label={lang === 'vi' ? 'Trình độ' : 'Level'}
              value={level}
              onChange={(e: any) => {
                const newLvl = e.target.value as CEFRLevel;
                setLevel(newLvl);
                setCatB(CEFR_DIFFICULTY_MAP[newLvl] ?? 0.0);
              }}
              style={{ width: '100%' }}
            >
              {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CEFRLevel[]).map((lvl) => (
                <MdSelectOption key={lvl} value={lvl}>
                  <div slot="headline">{lvl}</div>
                </MdSelectOption>
              ))}
            </MdFilledSelect>
          </div>

          {/* Points MD3 Select with Custom Points option */}
          <div className="min-w-[125px]">
            <MdFilledSelect
              label={lang === 'vi' ? 'Điểm số' : 'Points'}
              value={isCustomPoint ? 'custom' : String(marks)}
              onChange={(e: any) => handlePointsChange(e.target.value)}
              style={{ width: '100%' }}
            >
              {isCustomPoint && (
                <MdSelectOption value="custom">
                  <div slot="headline">{marks} {lang === 'vi' ? 'điểm' : marks === 1 ? 'pt' : 'pts'}</div>
                </MdSelectOption>
              )}
              {STANDARD_POINT_VALUES.map((pt) => (
                <MdSelectOption key={pt} value={String(pt)}>
                  <div slot="headline">{pt} {lang === 'vi' ? 'điểm' : pt === 1 ? 'pt' : 'pts'}</div>
                </MdSelectOption>
              ))}
              <MdSelectOption value="custom">
                <div slot="headline">{lang === 'vi' ? 'Tùy chỉnh...' : 'Custom...'}</div>
              </MdSelectOption>
            </MdFilledSelect>
          </div>

          {/* Time Limit MD3 Select with Custom Time option */}
          <div className="min-w-[140px]">
            <MdFilledSelect
              label={lang === 'vi' ? 'Thời gian' : 'Time limit'}
              value={isCustomTime ? 'custom' : String(timeLimit)}
              onChange={(e: any) => handleTimeChange(e.target.value)}
              style={{ width: '100%' }}
            >
              {isCustomTime && (
                <MdSelectOption value="custom">
                  <div slot="headline">{timeLimit} {lang === 'vi' ? 'giây' : 'seconds'}</div>
                </MdSelectOption>
              )}
              {TIME_LIMIT_OPTIONS.map((t) => (
                <MdSelectOption key={t.seconds} value={String(t.seconds)}>
                  <div slot="headline">{lang === 'vi' ? t.vi : t.en}</div>
                </MdSelectOption>
              ))}
              <MdSelectOption value="custom">
                <div slot="headline">{lang === 'vi' ? 'Tùy chỉnh...' : 'Custom...'}</div>
              </MdSelectOption>
            </MdFilledSelect>
          </div>

          {/* Category / Tag Topics MD3 Select */}
          <div className="min-w-[160px] max-w-[200px]">
            <MdFilledSelect
              label={lang === 'vi' ? 'Danh mục' : 'Category'}
              value={categoryId}
              onChange={(e: any) => setCategoryId(e.target.value)}
              style={{ width: '100%' }}
            >
              <MdSelectOption value="">
                <div slot="headline">{lang === 'vi' ? '-- Không phân loại --' : '-- Uncategorized --'}</div>
              </MdSelectOption>
              {categories.map((cat) => (
                <MdSelectOption key={cat.id} value={cat.id}>
                  <div slot="headline">{cat.name}</div>
                </MdSelectOption>
              ))}
            </MdFilledSelect>
          </div>

          {/* Action Buttons: Preview, Explanation, EduCAT Settings, Save */}
          <div className="flex items-center space-x-1.5 shrink-0 pl-1">
            <MdIconButton
              onClick={() => setShowPreviewModal(true)}
              title={lang === 'vi' ? 'Xem trước câu hỏi' : 'Preview question'}
            >
              <span className="material-symbols-outlined text-xl">visibility</span>
            </MdIconButton>

            <MdIconButton
              onClick={() => setShowExplanationModal(true)}
              title={lang === 'vi' ? 'Giải thích đáp án' : 'Answer explanation'}
            >
              <span className={`material-symbols-outlined text-xl ${explanation.trim() ? 'text-[var(--app-primary)]' : ''}`}>
                lightbulb
              </span>
            </MdIconButton>

            {/* Hint Button */}
            <div className="relative">
              <MdIconButton
                onClick={() => setShowHintModal(true)}
                title={lang === 'vi' ? 'Gợi ý làm bài (Hint)' : 'Question Hint'}
              >
                <span className={`material-symbols-outlined text-xl ${hint.trim() ? 'text-amber-500 font-bold' : ''}`}>
                  tips_and_updates
                </span>
              </MdIconButton>
              {hint.trim() && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 pointer-events-none" />
              )}
            </div>

            <MdIconButton
              onClick={() => setShowAdvancedSettingsModal(true)}
              title={lang === 'vi' ? 'Cài đặt EduCAT' : 'EduCAT settings'}
            >
              <span className="material-symbols-outlined text-xl">tune</span>
            </MdIconButton>

            <MdFilledButton
              type="button"
              disabled={saving}
              onClick={() => handleSubmit()}
            >
              <span className="material-symbols-outlined" slot="icon">save</span>
              <span>
                {saving
                  ? lang === 'vi'
                    ? 'Đang lưu...'
                    : 'Saving...'
                  : initialQuestion
                  ? lang === 'vi'
                    ? 'Cập nhật'
                    : 'Update'
                  : lang === 'vi'
                  ? 'Lưu câu hỏi'
                  : 'Save question'}
              </span>
            </MdFilledButton>
          </div>
        </div>
      </header>

      {/* =========================================================================
          2. MAIN CENTRAL QUESTION CANVAS (Clean Studio without nested border box)
         ========================================================================= */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-6 sm:py-8 flex flex-col justify-center">
        <div className="w-full bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl shadow-md p-5 sm:p-8 space-y-6 transition-all">

          {/* QUESTION PROMPT: DIRECT MD3 RICH TEXT EDITOR */}
          <div className="w-full">
            <Md3RichTextEditor
              content={title}
              onChange={(val) => setTitle(val)}
              placeholder={
                qtype === 'fill_in_blanks'
                  ? (lang === 'vi'
                    ? 'Nhập nội dung câu hỏi, đặt từ cần điền vào trong {{...}} (Ví dụ: Chào {{bạn|anh}}, thủ đô của Việt Nam là {{Hà Nội}})...'
                    : 'Type question, place target words inside {{...}} (e.g. Hello {{friend|pal}}, capital of Vietnam is {{Hanoi}})...')
                  : (lang === 'vi'
                    ? 'Nhập nội dung câu hỏi (hỗ trợ định dạng văn bản, hình ảnh, âm thanh, video)...'
                    : 'Type question here (supports rich formatting, images, audio, video)...')
              }
              minHeight="140px"
              disableStickyToolbar={true}
            />
          </div>

          {/* LOWER CONTAINER: ANSWER CHOICES (Multiple Choice Studio) */}
          {qtype === 'multiple_choice' ? (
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
                              name="mc_editor_correct"
                              checked={isCorrect}
                              onChange={() => handleToggleOptionCorrect(opt.id)}
                            />
                          )}
                        </div>

                        {/* Delete this option button */}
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
                              : 'Enter choice text...'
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
                    onChange={(e: any) => handleToggleMultipleAnswers(e.target.selected)}
                  />
                </div>
              </div>
            </div>
          ) : qtype === 'true_false' ? (
            <div className="space-y-4">
              {/* True / False Cards Grid - Responsive MD3 Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
                {[
                  { val: true, label: lang === 'vi' ? 'Đúng' : 'True', icon: 'check_circle' },
                  { val: false, label: lang === 'vi' ? 'Sai' : 'False', icon: 'cancel' },
                ].map((item) => {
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
                              name="tf_editor_correct"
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
          ) : qtype === 'fill_in_blanks' ? (
            <FillInBlanksEditor
              title={title}
              content={content}
              setContent={setContent}
              lang={lang}
              showSnackbar={showSnackbar}
            />
          ) : (
            /* Other Question Types Canvas */
            <div className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] space-y-3">
              {renderTypeEditor(qtype, content, setContent, lang, showSnackbar, title)}
            </div>
          )}
        </div>
      </main>

      {/* =========================================================================
          3. DIALOGS & MODALS (Custom Points, Custom Time, Explanation, EduCAT, Live Preview)
         ========================================================================= */}

      {/* Dialog: Custom Points */}
      {showCustomMarksModal && (
        <MdDialog
          open={showCustomMarksModal}
          onClose={() => setShowCustomMarksModal(false)}
        >
          <div slot="headline" className="flex items-center space-x-2">
            <span className="material-symbols-outlined text-xl text-[var(--app-primary)]">check</span>
            <span>{lang === 'vi' ? 'Tùy chỉnh số điểm' : 'Custom Points'}</span>
          </div>

          <div slot="content" className="py-2">
            <MdFilledTextField
              type="number"
              step="0.25"
              min="0"
              label={lang === 'vi' ? 'Số điểm' : 'Points'}
              value={customMarksInput}
              onInput={(e: any) => setCustomMarksInput(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          <div slot="actions" className="flex items-center space-x-2">
            <MdTextButton onClick={() => setShowCustomMarksModal(false)}>
              {lang === 'vi' ? 'Hủy' : 'Cancel'}
            </MdTextButton>
            <MdFilledButton onClick={handleApplyCustomMarks}>
              {lang === 'vi' ? 'Áp dụng' : 'Apply'}
            </MdFilledButton>
          </div>
        </MdDialog>
      )}

      {/* Dialog: Custom Time Limit */}
      {showCustomTimeModal && (
        <MdDialog
          open={showCustomTimeModal}
          onClose={() => setShowCustomTimeModal(false)}
        >
          <div slot="headline" className="flex items-center space-x-2">
            <span className="material-symbols-outlined text-xl text-[var(--app-primary)]">timer</span>
            <span>{lang === 'vi' ? 'Tùy chỉnh thời gian làm bài' : 'Custom Time Limit'}</span>
          </div>

          <div slot="content" className="py-2">
            <MdFilledTextField
              type="number"
              step="1"
              min="0"
              label={lang === 'vi' ? 'Số giây (0 = không giới hạn)' : 'Seconds (0 = unlimited)'}
              value={customTimeInput}
              onInput={(e: any) => setCustomTimeInput(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          <div slot="actions" className="flex items-center space-x-2">
            <MdTextButton onClick={() => setShowCustomTimeModal(false)}>
              {lang === 'vi' ? 'Hủy' : 'Cancel'}
            </MdTextButton>
            <MdFilledButton onClick={handleApplyCustomTime}>
              {lang === 'vi' ? 'Áp dụng' : 'Apply'}
            </MdFilledButton>
          </div>
        </MdDialog>
      )}

      {/* Dialog: Answer Explanation Editor */}
      {showExplanationModal && (
        <MdDialog
          open={showExplanationModal}
          onClose={() => setShowExplanationModal(false)}
        >
          <div slot="headline" className="flex items-center space-x-2">
            <span className="material-symbols-outlined text-xl text-[var(--app-primary)]">lightbulb</span>
            <span>{lang === 'vi' ? 'Giải thích đáp án' : 'Answer Explanation'}</span>
          </div>

          <div slot="content" className="space-y-3 py-2 min-w-[320px] sm:min-w-[500px]">
            <Md3RichTextEditor
              content={explanation}
              onChange={(val) => setExplanation(val)}
              placeholder={
                lang === 'vi'
                  ? 'Nhập nội dung giải thích vì sao đáp án đúng...'
                  : 'Enter detailed explanation for why this answer is correct...'
              }
              minHeight="140px"
            />
          </div>

          <div slot="actions" className="flex items-center space-x-2">
            <MdFilledButton onClick={() => setShowExplanationModal(false)}>
              {lang === 'vi' ? 'Xong' : 'Done'}
            </MdFilledButton>
          </div>
        </MdDialog>
      )}

      {/* Dialog: Question Hint Editor */}
      {showHintModal && (
        <MdDialog
          open={showHintModal}
          onClose={() => setShowHintModal(false)}
        >
          <div slot="headline" className="flex items-center space-x-2">
            <span className="material-symbols-outlined text-xl text-amber-500">tips_and_updates</span>
            <span>{lang === 'vi' ? 'Gợi ý câu hỏi (Hint)' : 'Question Hint'}</span>
          </div>

          <div slot="content" className="space-y-3 py-2 min-w-[320px] sm:min-w-[500px]">
            <Md3RichTextEditor
              content={hint}
              onChange={(val) => setHint(val)}
              placeholder={
                lang === 'vi'
                  ? 'Nhập nội dung gợi ý giúp học sinh làm bài...'
                  : 'Enter a hint to guide students...'
              }
              minHeight="140px"
            />
          </div>

          <div slot="actions" className="flex items-center space-x-2">
            <MdFilledButton onClick={() => setShowHintModal(false)}>
              {lang === 'vi' ? 'Xong' : 'Done'}
            </MdFilledButton>
          </div>
        </MdDialog>
      )}

      {/* Dialog: Advanced EduCAT Parameters & Shuffle / Partial Grading */}
      {showAdvancedSettingsModal && (
        <MdDialog
          open={showAdvancedSettingsModal}
          onClose={() => setShowAdvancedSettingsModal(false)}
        >
          <div slot="headline" className="flex items-center space-x-2">
            <span className="material-symbols-outlined text-xl text-[var(--app-primary)]">tune</span>
            <span>{lang === 'vi' ? 'Cài đặt nâng cao & Thông số EduCAT' : 'Advanced & EduCAT Settings'}</span>
          </div>

          <div slot="content" className="space-y-4 py-2 min-w-[300px] sm:min-w-[480px]">
            {/* EduCAT Adaptive Parameters */}
            <div className="space-y-2">
              <span className="text-sm font-bold text-[var(--app-title)] block">
                {lang === 'vi' ? 'Thông số mô hình EduCAT (IRT 3PL):' : 'EduCAT Adaptive Parameters (IRT 3PL):'}
              </span>
              <div className="grid grid-cols-3 gap-3">
                <MdFilledTextField
                  type="number"
                  step="0.1"
                  label={lang === 'vi' ? 'Độ phân biệt a' : 'Discrimination a'}
                  value={String(catA)}
                  onInput={(e: any) => setCatA(parseFloat(e.target.value) || 1.0)}
                  style={{ width: '100%' }}
                />
                <MdFilledTextField
                  type="number"
                  step="0.1"
                  label={lang === 'vi' ? 'Độ khó b' : 'Difficulty b'}
                  value={String(catB)}
                  onInput={(e: any) => setCatB(parseFloat(e.target.value) || 0.0)}
                  style={{ width: '100%' }}
                />
                <MdFilledTextField
                  type="number"
                  step="0.05"
                  label={lang === 'vi' ? 'Độ đoán mò c' : 'Guessing c'}
                  value={String(catC)}
                  onInput={(e: any) => setCatC(parseFloat(e.target.value) || 0.0)}
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            {/* Switches */}
            <div className="p-3 bg-[var(--md-sys-color-surface-container-low)] rounded-2xl border border-[var(--app-border)] space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-bold text-[var(--app-title)] block">
                    {lang === 'vi' ? 'Trộn các phương án' : 'Shuffle options'}
                  </span>
                  <span className="text-xs sm:text-sm text-[var(--app-text-secondary)] block">
                    {lang === 'vi' ? 'Đảo ngẫu nhiên vị trí các lựa chọn khi thi' : 'Randomize option order when testing'}
                  </span>
                </div>
                <MdSwitch
                  selected={content.shuffle_options !== false}
                  onChange={(e: any) => setContent({ ...content, shuffle_options: e.target.selected })}
                />
              </div>

              {isMulti && (
                <div className="flex items-center justify-between border-t border-[var(--app-border)] pt-3">
                  <div>
                    <span className="text-sm font-bold text-[var(--app-title)] block">
                      {lang === 'vi' ? 'Chấm điểm từng phần' : 'Partial grading'}
                    </span>
                    <span className="text-xs sm:text-sm text-[var(--app-text-secondary)] block">
                      {lang === 'vi' ? 'Tính điểm theo tỷ lệ các lựa chọn đúng' : 'Award partial marks proportionally'}
                    </span>
                  </div>
                  <MdSwitch
                    selected={content.allow_partial_grading !== false}
                    onChange={(e: any) => setContent({ ...content, allow_partial_grading: e.target.selected })}
                  />
                </div>
              )}
            </div>
          </div>

          <div slot="actions">
            <MdFilledButton onClick={() => setShowAdvancedSettingsModal(false)}>
              {lang === 'vi' ? 'Hoàn tất' : 'Done'}
            </MdFilledButton>
          </div>
        </MdDialog>
      )}

      {/* Live Interactive Question Preview Modal */}
      {showPreviewModal && (
        <QuestionPreviewModal
          isOpen={showPreviewModal}
          onClose={() => setShowPreviewModal(false)}
          question={previewQuestionObj}
        />
      )}
    </div>
  );
}
