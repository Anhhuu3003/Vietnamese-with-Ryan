'use client';

import React, { useState } from 'react';
import {
  QuizQuestion,
  QuizCategory,
  QuestionType,
} from '@/lib/quiz-db';
import { CEFR_DIFFICULTY_MAP, CEFRLevel } from '@/lib/cat-engine';
import { useApp } from '@/context/AppContext';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdIconButton,
  MdFilledTextField,
  MdFilledSelect,
  MdSelectOption,
  MdRadio,
  MdCheckbox,
  MdSwitch,
} from '@/components/md3';
import { Md3RichTextEditor } from '@/components/tiptap';

function getYouTubeEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : null;
}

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
  const [title, setTitle] = useState(initialQuestion?.title || '');
  const [level, setLevel] = useState<CEFRLevel>(initialQuestion?.level || 'A1');
  const [qtype, setQtype] = useState<QuestionType>(
    initialQuestion?.qtype === 'multi_select'
      ? 'multiple_choice'
      : (initialQuestion?.qtype || 'multiple_choice')
  );
  const [categoryId, setCategoryId] = useState(initialQuestion?.category_id || '');
  const [explanation, setExplanation] = useState(initialQuestion?.explanation || '');
  const [audioUrl, setAudioUrl] = useState(initialQuestion?.audio_url || '');
  const [imageUrl, setImageUrl] = useState(initialQuestion?.image_url || '');
  const [videoUrl, setVideoUrl] = useState(
    initialQuestion?.video_url || initialQuestion?.content?.video_url || ''
  );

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
      raw.options && raw.options.length >= 2
        ? raw.options
        : [
            { id: 'opt_1', text: '' },
            { id: 'opt_2', text: '' },
            { id: 'opt_3', text: '' },
            { id: 'opt_4', text: '' },
          ];

    // Normalize options: if option had legacy image_url or audio_url, embed into text
    const normalizedOptions = rawOptions.map((opt: any) => {
      let txt = opt.text || '';
      if (opt.image_url && !txt.includes(opt.image_url)) {
        txt = `${txt ? `<p>${txt}</p>` : ''}<img src="${opt.image_url}" alt="${opt.caption || ''}" />`;
      }
      if (opt.audio_url && !txt.includes(opt.audio_url)) {
        txt = `${txt ? `<p>${txt}</p>` : ''}<audio controls src="${opt.audio_url}"></audio>`;
      }
      return {
        id: opt.id,
        text: txt,
      };
    });

    return {
      correctAnswer: raw.correctAnswer || (Array.isArray(raw.correctAnswers) ? raw.correctAnswers[0] : ''),
      correctAnswers: Array.isArray(raw.correctAnswers)
        ? raw.correctAnswers
        : (raw.correctAnswer ? [raw.correctAnswer] : []),
      ...raw,
      options: normalizedOptions,
      multiple_answers: isMulti,
      layout: raw.layout || 'vertical',
      shuffle_options: raw.shuffle_options ?? true,
      allow_partial_grading: raw.allow_partial_grading ?? true,
      marks: raw.marks ?? 1.0,
    };
  });

  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const plainTitle = title.replace(/<[^>]*>/g, '').trim();
    if (!plainTitle && !title.includes('<img') && !title.includes('<audio') && !title.includes('<video') && !title.includes('youtube')) {
      showSnackbar(
        lang === 'vi' ? 'Vui lòng nhập nội dung câu hỏi' : 'Please enter question content',
        'error'
      );
      return;
    }

    if (qtype === 'multiple_choice') {
      const isMulti = Boolean(content.multiple_answers);
      if (isMulti) {
        if (!content.correctAnswers || content.correctAnswers.length === 0) {
          showSnackbar(
            lang === 'vi'
              ? 'Vui lòng chọn ít nhất 1 đáp án đúng cho câu hỏi trắc nghiệm'
              : 'Please select at least 1 correct answer for multiple choice question',
            'error'
          );
          return;
        }
      } else {
        if (!content.correctAnswer) {
          showSnackbar(
            lang === 'vi'
              ? 'Vui lòng chọn 1 đáp án đúng cho câu hỏi trắc nghiệm'
              : 'Please select a correct answer for multiple choice question',
            'error'
          );
          return;
        }
      }
    }

    try {
      setSaving(true);
      await onSave({
        id: initialQuestion?.id,
        title: title.trim(),
        level,
        qtype,
        category_id: categoryId || null,
        explanation: explanation.trim() || null,
        audio_url: audioUrl.trim() || null,
        image_url: imageUrl.trim() || null,
        video_url: videoUrl.trim() || null,
        cat_a: Number(catA) || 1.0,
        cat_b: Number(catB) || 0.0,
        cat_c: Number(catC) || 0.0,
        content: {
          ...content,
          video_url: videoUrl.trim() || null,
        },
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl my-8 transition-all">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[var(--app-border)] mb-5">
          <h3 className="font-bold text-lg text-[var(--app-title)] flex items-center space-x-2">
            <span className="material-symbols-outlined text-2xl text-[var(--app-primary)]">
              {initialQuestion ? 'edit_note' : 'add_circle'}
            </span>
            <span>
              {initialQuestion
                ? lang === 'vi'
                  ? 'Chỉnh sửa câu hỏi'
                  : 'Edit Question'
                : lang === 'vi'
                ? 'Thêm câu hỏi mới'
                : 'Add New Question'}
            </span>
          </h3>
          <MdIconButton onClick={onClose}>
            <span className="material-symbols-outlined text-xl">close</span>
          </MdIconButton>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 max-h-[75vh] overflow-y-auto pr-1">
          {/* Question Stem / Content */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[var(--app-title)] flex items-center space-x-1.5">
              <span className="material-symbols-outlined text-sm text-[var(--app-primary)]">help_outline</span>
              <span>{lang === 'vi' ? 'Nội dung câu hỏi *' : 'Question Content *'}</span>
            </label>
            <Md3RichTextEditor
              content={title}
              onChange={(val) => setTitle(val)}
              placeholder={
                lang === 'vi'
                  ? 'Nhập nội dung câu hỏi (hỗ trợ định dạng, ảnh, âm thanh, video)...'
                  : 'Enter question text (supports formatting, images, audio, video)...'
              }
              minHeight="140px"
            />
          </div>

          {/* Level, QType & Category grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <MdFilledSelect
              label={lang === 'vi' ? 'Cấp độ (CEFR)' : 'Level (CEFR)'}
              value={level}
              onChange={(e: any) => {
                const newLvl = e.target.value as CEFRLevel;
                setLevel(newLvl);
                setCatB(CEFR_DIFFICULTY_MAP[newLvl] ?? 0.0);
              }}
              style={{ width: '100%' }}
            >
              {(['Pre A1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CEFRLevel[]).map((lvl) => (
                <MdSelectOption key={lvl} value={lvl}>
                  <div slot="headline">{lvl}</div>
                </MdSelectOption>
              ))}
            </MdFilledSelect>

            <MdFilledSelect
              label={lang === 'vi' ? 'Loại câu hỏi' : 'Question Type'}
              value={qtype}
              onChange={(e: any) => setQtype(e.target.value as QuestionType)}
              style={{ width: '100%' }}
            >
              <MdSelectOption value="multiple_choice">
                <div slot="headline">
                  {lang === 'vi' ? '1. Trắc nghiệm' : '1. Multiple Choice'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="true_false">
                <div slot="headline">
                  {lang === 'vi' ? '2. Đúng / Sai' : '2. True / False'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="fill_in_blanks">
                <div slot="headline">
                  {lang === 'vi' ? '3. Điền chỗ trống' : '3. Fill in blanks'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="open_ended">
                <div slot="headline">
                  {lang === 'vi' ? '4. Tự luận' : '4. Open Ended'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="passage">
                <div slot="headline">
                  {lang === 'vi' ? '5. Đọc hiểu' : '5. Passage'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="drag_and_drop">
                <div slot="headline">
                  {lang === 'vi' ? '6. Kéo thả chữ' : '6. Drag and Drop'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="dropdown">
                <div slot="headline">
                  {lang === 'vi' ? '7. Menu thả xuống' : '7. Dropdown'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="categorize">
                <div slot="headline">
                  {lang === 'vi' ? '8. Phân loại nhóm' : '8. Categorize'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="reorder">
                <div slot="headline">
                  {lang === 'vi' ? '9. Sắp xếp thứ tự' : '9. Reorder'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="match">
                <div slot="headline">
                  {lang === 'vi' ? '10. Nối cột' : '10. Match'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="hot_text">
                <div slot="headline">
                  {lang === 'vi' ? '11. Chọn từ văn bản' : '11. Hot text'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="match_table_grid">
                <div slot="headline">
                  {lang === 'vi' ? '12. Ma trận tích chọn' : '12. Match Table Grid'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="labeling">
                <div slot="headline">
                  {lang === 'vi' ? '13. Gắn nhãn ảnh' : '13. Labeling'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="hotspot">
                <div slot="headline">
                  {lang === 'vi' ? '14. Điểm nóng ảnh' : '14. Hotspot'}
                </div>
              </MdSelectOption>
            </MdFilledSelect>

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

          {/* Type-specific Options Builder */}
          <div className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] space-y-3">
            <h4 className="text-xs font-bold text-[var(--app-title)]">
              {lang === 'vi'
                ? 'Cấu hình đáp án & Nội dung chi tiết'
                : 'Configure Answers & Content Details'}
            </h4>
            {renderTypeEditor(qtype, content, setContent, lang, showSnackbar)}
          </div>

          {/* Explanation */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[var(--app-title)] flex items-center space-x-1.5">
              <span className="material-symbols-outlined text-sm text-[var(--app-primary)]">lightbulb</span>
              <span>
                {lang === 'vi'
                  ? 'Giải thích đáp án (Hiển thị sau khi nộp bài)'
                  : 'Answer Explanation (Shown after quiz completion)'}
              </span>
            </label>
            <Md3RichTextEditor
              content={explanation}
              onChange={(val) => setExplanation(val)}
              placeholder={
                lang === 'vi'
                  ? 'Nhập giải thích đáp án (hỗ trợ định dạng, ảnh, âm thanh, video)...'
                  : 'Enter answer explanation (supports formatting, images, audio, video)...'
              }
              minHeight="100px"
            />
          </div>

          {/* CAT Parameters Accordion / Fields */}
          <div className="pt-2 border-t border-[var(--app-border)]">
            <details className="text-xs text-[var(--app-text-secondary)] cursor-pointer">
              <summary className="font-bold text-[var(--app-text-primary)] mb-2">
                {lang === 'vi'
                  ? 'Thông số EduCAT IRT (Tự động thích ứng)'
                  : 'EduCAT IRT Parameters (Adaptive Testing)'}
              </summary>
              <div className="grid grid-cols-3 gap-3 p-3 bg-[var(--md-sys-color-surface-container-low)] rounded-xl border border-[var(--app-border)]">
                <MdFilledTextField
                  type="number"
                  step="0.1"
                  label={lang === 'vi' ? 'Độ phân biệt (a)' : 'Discrimination (a)'}
                  value={String(catA)}
                  onInput={(e: any) => setCatA(parseFloat(e.target.value) || 1.0)}
                  style={{ width: '100%' }}
                />
                <MdFilledTextField
                  type="number"
                  step="0.1"
                  label={lang === 'vi' ? 'Độ khó (b)' : 'Difficulty (b)'}
                  value={String(catB)}
                  onInput={(e: any) => setCatB(parseFloat(e.target.value) || 0.0)}
                  style={{ width: '100%' }}
                />
                <MdFilledTextField
                  type="number"
                  step="0.05"
                  label={lang === 'vi' ? 'Đoán mò (c)' : 'Guessing (c)'}
                  value={String(catC)}
                  onInput={(e: any) => setCatC(parseFloat(e.target.value) || 0.0)}
                  style={{ width: '100%' }}
                />
              </div>
            </details>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[var(--app-border)]">
            <MdOutlinedButton
              type="button"
              disabled={saving}
              onClick={onClose}
            >
              {lang === 'vi' ? 'Hủy' : 'Cancel'}
            </MdOutlinedButton>
            <MdFilledButton
              type="submit"
              disabled={saving}
            >
              {saving
                ? lang === 'vi'
                  ? 'Đang lưu...'
                  : 'Saving...'
                : initialQuestion
                ? lang === 'vi'
                  ? 'Cập nhật'
                  : 'Update'
                : lang === 'vi'
                ? 'Thêm mới'
                : 'Create'}
            </MdFilledButton>
          </div>
        </form>
      </div>
    </div>
  );
}

interface MultipleChoiceEditorProps {
  content: any;
  setContent: (c: any) => void;
  lang: string;
  showSnackbar: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

function MultipleChoiceEditor({
  content,
  setContent,
  lang,
  showSnackbar,
}: MultipleChoiceEditorProps) {
  const [uploadingOptIdx, setUploadingOptIdx] = useState<number | null>(null);

  const options: any[] = React.useMemo(() => {
    if (Array.isArray(content.options) && content.options.length >= 2) {
      return content.options.slice(0, 10);
    }
    return [
      { id: 'opt_1', type: 'text', text: '' },
      { id: 'opt_2', type: 'text', text: '' },
      { id: 'opt_3', type: 'text', text: '' },
      { id: 'opt_4', type: 'text', text: '' },
    ];
  }, [content.options]);

  const isMulti = Boolean(content.multiple_answers);
  const allowPartial = content.allow_partial_grading !== false;
  const shuffle = content.shuffle_options !== false;
  const layout = content.layout || 'vertical';
  const marks = content.marks ?? 1.0;

  const handleToggleMultiple = (selected: boolean) => {
    if (selected) {
      const currArr = content.correctAnswers || (content.correctAnswer ? [content.correctAnswer] : []);
      setContent({
        ...content,
        multiple_answers: true,
        correctAnswers: currArr,
        allow_partial_grading: content.allow_partial_grading ?? true,
      });
    } else {
      const single = content.correctAnswers?.[0] || content.correctAnswer || '';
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
    const newOptions = [...options, { id: nextId, text: '' }];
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
    const newCorrectAnswer = content.correctAnswer === targetId ? '' : content.correctAnswer;
    setContent({
      ...content,
      options: newOptions,
      correctAnswers: newCorrectAnswers,
      correctAnswer: newCorrectAnswer,
    });
  };

  const handleOptionTextChange = (index: number, val: string) => {
    const newOptions = [...options];
    newOptions[index] = { ...newOptions[index], text: val };
    setContent({ ...content, options: newOptions });
  };

  const handleSelectSingleCorrect = (optId: string) => {
    setContent({ ...content, correctAnswer: optId });
  };

  const handleToggleMultiCorrect = (optId: string) => {
    const curr: string[] = content.correctAnswers || [];
    const next = curr.includes(optId)
      ? curr.filter((x) => x !== optId)
      : [...curr, optId];
    setContent({ ...content, correctAnswers: next });
  };

  return (
    <div className="space-y-4">
      {/* Settings Grid: Marks & Layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <MdFilledTextField
          type="number"
          step="0.25"
          min="0"
          label={lang === 'vi' ? 'Điểm (Marks) *' : 'Marks *'}
          value={String(marks)}
          onInput={(e: any) =>
            setContent({ ...content, marks: parseFloat(e.target.value) || 1.0 })
          }
          style={{ width: '100%' }}
        />
        <MdFilledSelect
          label={lang === 'vi' ? 'Bố cục phương án (Layout)' : 'Options Layout'}
          value={layout}
          onChange={(e: any) =>
            setContent({ ...content, layout: e.target.value })
          }
          style={{ width: '100%' }}
        >
          <MdSelectOption value="vertical">
            <div slot="headline">{lang === 'vi' ? 'Dọc (Vertical)' : 'Vertical'}</div>
          </MdSelectOption>
          <MdSelectOption value="horizontal">
            <div slot="headline">{lang === 'vi' ? 'Ngang (Horizontal)' : 'Horizontal'}</div>
          </MdSelectOption>
        </MdFilledSelect>
      </div>

      {/* Switches Panel */}
      <div className="p-3 bg-[var(--app-card-bg)] rounded-2xl border border-[var(--app-border)] space-y-2.5">
        {/* Switch 1: Multiple correct answers */}
        <div className="flex items-center justify-between p-2 rounded-xl hover:bg-[var(--md-sys-color-surface-container-low)] transition-colors">
          <div>
            <span className="block text-xs font-bold text-[var(--app-title)]">
              {lang === 'vi' ? 'Nhiều đáp án đúng (Multiple correct answers)' : 'Multiple correct answers'}
            </span>
            <span className="block text-[11px] text-[var(--app-text-secondary)]">
              {lang === 'vi'
                ? 'Cho phép học viên chọn nhiều hơn 1 đáp án'
                : 'Allow students to select more than one choice'}
            </span>
          </div>
          <MdSwitch
            selected={isMulti}
            onChange={(e: any) => handleToggleMultiple(e.target.selected)}
          />
        </div>

        {/* Switch 2: Allow partial grading (Only visible when isMulti is true) */}
        {isMulti && (
          <div className="flex items-center justify-between p-2 rounded-xl hover:bg-[var(--md-sys-color-surface-container-low)] transition-colors border-t border-[var(--app-border)] pt-2.5">
            <div>
              <span className="block text-xs font-bold text-[var(--app-title)]">
                {lang === 'vi' ? 'Cho phép chấm điểm từng phần (Allow partial grading)' : 'Allow partial grading'}
              </span>
              <span className="block text-[11px] text-[var(--app-text-secondary)]">
                {lang === 'vi'
                  ? 'Tính điểm theo tỷ lệ các phương án đúng chọn được'
                  : 'Award partial marks proportionally based on selections'}
              </span>
            </div>
            <MdSwitch
              selected={allowPartial}
              onChange={(e: any) =>
                setContent({ ...content, allow_partial_grading: e.target.selected })
              }
            />
          </div>
        )}

        {/* Switch 3: Shuffle options */}
        <div className="flex items-center justify-between p-2 rounded-xl hover:bg-[var(--md-sys-color-surface-container-low)] transition-colors border-t border-[var(--app-border)] pt-2.5">
          <div>
            <span className="block text-xs font-bold text-[var(--app-title)]">
              {lang === 'vi' ? 'Trộn các phương án (Shuffle options)' : 'Shuffle options'}
            </span>
            <span className="block text-[11px] text-[var(--app-text-secondary)]">
              {lang === 'vi'
                ? 'Đảo ngẫu nhiên vị trí các phương án khi làm bài kiểm tra'
                : 'Randomize choice positions when testing'}
            </span>
          </div>
          <MdSwitch
            selected={shuffle}
            onChange={(e: any) =>
              setContent({ ...content, shuffle_options: e.target.selected })
            }
          />
        </div>
      </div>

      {/* Options List Header */}
      <div className="flex items-center justify-between pt-2">
        <span className="text-xs font-bold text-[var(--app-title)] flex items-center space-x-1.5">
          <span className="material-symbols-outlined text-sm text-[var(--app-primary)]">
            list_alt
          </span>
          <span>
            {lang === 'vi'
              ? `Các phương án lựa chọn (${options.length}/10):`
              : `Answer Choices (${options.length}/10):`}
          </span>
        </span>
        {options.length < 10 && (
          <MdOutlinedButton
            type="button"
            onClick={handleAddOption}
          >
            <span className="material-symbols-outlined text-sm" slot="icon">
              add
            </span>
            {lang === 'vi' ? 'Thêm phương án' : 'Add Option'}
          </MdOutlinedButton>
        )}
      </div>

      {/* Options Cards */}
      <div className="space-y-3">
        {options.map((opt, idx) => {
          const isCorrect = isMulti
            ? (content.correctAnswers || []).includes(opt.id)
            : content.correctAnswer === opt.id;
          const letter = String.fromCharCode(65 + idx);

          return (
            <div
              key={opt.id}
              className={`p-3.5 rounded-2xl border transition-all ${
                isCorrect
                  ? 'border-green-600 dark:border-green-500 bg-green-50/20 dark:bg-green-950/20 shadow-xs ring-1 ring-green-500/30'
                  : 'border-[var(--app-border)] bg-[var(--app-card-bg)]'
              }`}
            >
              {/* Option Top Bar */}
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--app-border)] mb-2.5">
                <div className="flex items-center space-x-2">
                  {isMulti ? (
                    <MdCheckbox
                      checked={isCorrect}
                      onChange={() => handleToggleMultiCorrect(opt.id)}
                      title={lang === 'vi' ? 'Tích chọn làm đáp án đúng' : 'Mark as correct'}
                    />
                  ) : (
                    <MdRadio
                      name="correct_choice"
                      checked={isCorrect}
                      onChange={() => handleSelectSingleCorrect(opt.id)}
                      title={lang === 'vi' ? 'Chọn làm đáp án đúng' : 'Mark as correct'}
                    />
                  )}
                  <span className="font-bold text-xs text-[var(--app-title)]">
                    {lang === 'vi' ? `Phương án ${letter}` : `Choice ${letter}`}
                  </span>
                  {isCorrect && (
                    <span className="text-[10px] font-bold text-green-700 dark:text-green-300 bg-green-500/10 px-2 py-0.5 rounded-md">
                      ✓ {lang === 'vi' ? 'Đáp án đúng' : 'Correct'}
                    </span>
                  )}
                </div>

                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveOption(idx)}
                    className="p-1 rounded-lg hover:bg-red-500/10 text-red-500 hover:text-red-700 transition-colors cursor-pointer"
                    title={lang === 'vi' ? 'Xóa phương án' : 'Delete option'}
                  >
                    <span className="material-symbols-outlined text-base">delete</span>
                  </button>
                )}
              </div>

              {/* Option Rich Text Editor (supports text, images, audio, video) */}
              <Md3RichTextEditor
                content={opt.text || ''}
                onChange={(val) => handleOptionTextChange(idx, val)}
                minHeight="85px"
                compact
                placeholder={
                  lang === 'vi'
                    ? `Nhập nội dung phương án ${letter} (hỗ trợ định dạng, ảnh, âm thanh, video)...`
                    : `Enter choice ${letter} (supports formatting, images, audio, video)...`
                }
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function renderTypeEditor(
  qtype: QuestionType,
  content: any,
  setContent: (c: any) => void,
  lang: string,
  showSnackbar: (msg: string, type?: 'success' | 'error' | 'info') => void
) {
  switch (qtype) {
    case 'multiple_choice':
    case 'multi_select': {
      return (
        <MultipleChoiceEditor
          content={content}
          setContent={setContent}
          lang={lang}
          showSnackbar={showSnackbar}
        />
      );
    }

    case 'true_false': {
      return (
        <div className="flex items-center space-x-4">
          <span className="text-xs font-semibold">
            {lang === 'vi' ? 'Đáp án đúng:' : 'Correct answer:'}
          </span>
          <label className="flex items-center space-x-1.5 text-xs font-bold cursor-pointer">
            <MdRadio
              name="tf_correct"
              checked={content.correctAnswer === true}
              onChange={() => setContent({ ...content, correctAnswer: true })}
            />
            <span>{lang === 'vi' ? 'Đúng (True)' : 'True'}</span>
          </label>
          <label className="flex items-center space-x-1.5 text-xs font-bold cursor-pointer">
            <MdRadio
              name="tf_correct"
              checked={content.correctAnswer === false}
              onChange={() => setContent({ ...content, correctAnswer: false })}
            />
            <span>{lang === 'vi' ? 'Sai (False)' : 'False'}</span>
          </label>
        </div>
      );
    }

    case 'fill_in_blanks': {
      return (
        <div className="space-y-2">
          <MdFilledTextField
            type="textarea"
            rows={3}
            label={
              lang === 'vi'
                ? 'Nội dung câu có chỗ trống (Đánh dấu bằng {{đáp án đúng | đáp án đúng 2}}):'
                : 'Sentence with blanks (Mark with {{correct answer | alternative}}):'
            }
            value={content.text || ''}
            onInput={(e: any) => {
              const text = e.target.value;
              const regex = /\{\{([^}]+)\}\}/g;
              const blanks: string[][] = [];
              let match;
              while ((match = regex.exec(text)) !== null) {
                blanks.push(match[1].split('|').map((s) => s.trim()));
              }
              setContent({ ...content, text, blanks });
            }}
            placeholder={
              lang === 'vi'
                ? 'Ví dụ: Thủ đô của Việt Nam là {{Hà Nội | Ha Noi}}, có diện tích lớn.'
                : 'e.g. The capital of Vietnam is {{Hà Nội | Hanoi}}.'
            }
            style={{ width: '100%' }}
          />
        </div>
      );
    }

    case 'passage': {
      return (
        <div className="space-y-2">
          <label className="block text-xs font-bold text-[var(--app-title)]">
            {lang === 'vi' ? 'Đoạn văn đọc hiểu (Passage Content):' : 'Reading Passage Content:'}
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
      );
    }

    case 'open_ended': {
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <MdFilledTextField
              type="number"
              label={lang === 'vi' ? 'Số từ tối thiểu' : 'Min words'}
              value={String(content.minWords || 10)}
              onInput={(e: any) =>
                setContent({ ...content, minWords: parseInt(e.target.value) || 5 })
              }
              style={{ width: '100%' }}
            />
            <MdFilledTextField
              type="number"
              label={lang === 'vi' ? 'Số từ tối đa' : 'Max words'}
              value={String(content.maxWords || 150)}
              onInput={(e: any) =>
                setContent({ ...content, maxWords: parseInt(e.target.value) || 200 })
              }
              style={{ width: '100%' }}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[var(--app-title)]">
              {lang === 'vi'
                ? 'Đáp án mẫu / Tiêu chí AI Gemini chấm:'
                : 'Sample Answer / AI Gemini Grading Rubric:'}
            </label>
            <Md3RichTextEditor
              content={content.sampleAnswer || ''}
              onChange={(val) => setContent({ ...content, sampleAnswer: val })}
              placeholder={
                lang === 'vi'
                  ? 'Nhập dàn ý hoặc các ý chính để AI chấm điểm...'
                  : 'Enter key points or rubric criteria for Gemini AI evaluation...'
              }
              minHeight="100px"
              compact
            />
          </div>
        </div>
      );
    }

    default:
      return (
        <div className="space-y-2">
          <MdFilledTextField
            type="textarea"
            rows={4}
            label={lang === 'vi' ? 'Cấu hình JSON chi tiết:' : 'Detailed JSON Configuration:'}
            value={typeof content === 'object' ? JSON.stringify(content, null, 2) : content}
            onInput={(e: any) => {
              try {
                setContent(JSON.parse(e.target.value));
              } catch {
                // Keep raw if invalid JSON
              }
            }}
            placeholder="{}"
            style={{ width: '100%' }}
          />
        </div>
      );
  }
}
