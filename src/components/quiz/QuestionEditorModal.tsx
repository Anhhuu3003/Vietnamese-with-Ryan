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
import { renderTypeEditor } from './QuestionTypeEditors';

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
      const finalContent = { ...content };
      if (
        qtype === 'fill_in_blanks' ||
        qtype === 'drag_and_drop' ||
        qtype === 'dropdown' ||
        qtype === 'hot_text'
      ) {
        finalContent.text = title;
      }
      if (finalContent.image_url && !imageUrl) {
        setImageUrl(finalContent.image_url);
      }
      await onSave({
        id: initialQuestion?.id,
        title: title.trim(),
        level,
        qtype,
        category_id: categoryId || null,
        explanation: explanation.trim() || null,
        audio_url: audioUrl.trim() || null,
        image_url: finalContent.image_url || imageUrl.trim() || null,
        video_url: videoUrl.trim() || null,
        cat_a: Number(catA) || 1.0,
        cat_b: Number(catB) || 0.0,
        cat_c: Number(catC) || 0.0,
        content: {
          ...finalContent,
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
              label={lang === 'vi' ? 'Trình độ' : 'Level'}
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
                  {lang === 'vi' ? 'Trắc nghiệm' : 'Multiple Choice'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="true_false">
                <div slot="headline">
                  {lang === 'vi' ? 'Đúng / Sai' : 'True / False'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="fill_in_blanks">
                <div slot="headline">
                  {lang === 'vi' ? 'Điền chỗ trống' : 'Fill in blanks'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="open_ended">
                <div slot="headline">
                  {lang === 'vi' ? 'Tự luận' : 'Open Ended'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="passage">
                <div slot="headline">
                  {lang === 'vi' ? 'Đọc hiểu' : 'Passage'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="drag_and_drop">
                <div slot="headline">
                  {lang === 'vi' ? 'Kéo thả chữ' : 'Drag and Drop'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="dropdown">
                <div slot="headline">
                  {lang === 'vi' ? 'Menu thả xuống' : 'Dropdown'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="categorize">
                <div slot="headline">
                  {lang === 'vi' ? 'Phân loại nhóm' : 'Categorize'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="reorder">
                <div slot="headline">
                  {lang === 'vi' ? 'Sắp xếp thứ tự' : 'Reorder'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="match">
                <div slot="headline">
                  {lang === 'vi' ? 'Nối cột' : 'Match'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="hot_text">
                <div slot="headline">
                  {lang === 'vi' ? 'Chọn từ văn bản' : 'Hot text'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="match_table_grid">
                <div slot="headline">
                  {lang === 'vi' ? 'Ma trận tích chọn' : 'Match Table Grid'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="labeling">
                <div slot="headline">
                  {lang === 'vi' ? 'Gắn nhãn ảnh' : 'Labeling'}
                </div>
              </MdSelectOption>
              <MdSelectOption value="hotspot">
                <div slot="headline">
                  {lang === 'vi' ? 'Điểm nóng ảnh' : 'Hotspot'}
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
            {renderTypeEditor(qtype, content, setContent, lang, showSnackbar, title)}
          </div>

          {/* Explanation */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[var(--app-title)] flex items-center space-x-1.5">
              <span className="material-symbols-outlined text-sm text-[var(--app-primary)]">lightbulb</span>
              <span>
                {lang === 'vi'
                  ? 'Giải thích đáp án'
                  : 'Answer explanation'}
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
                  ? 'Thông số thích ứng EduCAT'
                  : 'Adaptive EduCAT parameters'}
              </summary>
              <div className="grid grid-cols-3 gap-3 p-3 bg-[var(--md-sys-color-surface-container-low)] rounded-xl border border-[var(--app-border)]">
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
