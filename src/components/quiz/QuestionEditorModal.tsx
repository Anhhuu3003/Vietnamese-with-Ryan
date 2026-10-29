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
} from '@/components/md3';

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
    initialQuestion?.qtype || 'multiple_choice'
  );
  const [categoryId, setCategoryId] = useState(initialQuestion?.category_id || '');
  const [explanation, setExplanation] = useState(initialQuestion?.explanation || '');
  const [audioUrl, setAudioUrl] = useState(initialQuestion?.audio_url || '');
  const [imageUrl, setImageUrl] = useState(initialQuestion?.image_url || '');

  // CAT Parameters
  const [catA, setCatA] = useState(initialQuestion?.cat_a ?? 1.0);
  const [catB, setCatB] = useState(
    initialQuestion?.cat_b ?? CEFR_DIFFICULTY_MAP[initialQuestion?.level || 'A1'] ?? -2.0
  );
  const [catC, setCatC] = useState(initialQuestion?.cat_c ?? 0.0);

  // Content JSON
  const [content, setContent] = useState<any>(initialQuestion?.content || {});

  // Media uploading state
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  async function handleFileUpload(file: File, type: 'audio' | 'image') {
    try {
      setUploadingMedia(true);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'quiz');

      const res = await fetch('/api/r2', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      if (type === 'audio') {
        setAudioUrl(data.url);
      } else {
        setImageUrl(data.url);
      }
      showSnackbar(
        lang === 'vi'
          ? 'Đã tải tệp lên Cloudflare R2 thành công!'
          : 'File uploaded to Cloudflare R2 successfully!',
        'success'
      );
    } catch (err: any) {
      showSnackbar(
        `${lang === 'vi' ? 'Lỗi tải file lên R2: ' : 'Error uploading to R2: '}${err.message}`,
        'error'
      );
    } finally {
      setUploadingMedia(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      showSnackbar(
        lang === 'vi' ? 'Vui lòng nhập tiêu đề hoặc câu hỏi' : 'Please enter question title or text',
        'error'
      );
      return;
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
        cat_a: Number(catA) || 1.0,
        cat_b: Number(catB) || 0.0,
        cat_c: Number(catC) || 0.0,
        content,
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
      <div className="bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl max-w-2xl w-full p-6 shadow-2xl my-8 transition-all">
        <div className="flex items-center justify-between pb-4 border-b border-[var(--app-border)] mb-5">
          <h3 className="font-bold text-lg text-[var(--app-title)] flex items-center space-x-2">
            <span className="material-symbols-outlined text-2xl">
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

        <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          {/* Title / Question text */}
          <MdFilledTextField
            type="textarea"
            rows={2}
            required
            label={lang === 'vi' ? 'Tiêu đề / Câu hỏi *' : 'Title / Question *'}
            value={title}
            onInput={(e: any) => setTitle(e.target.value)}
            style={{ width: '100%' }}
          />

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
              {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CEFRLevel[]).map((lvl) => (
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
                <div slot="headline">1. Multiple Choice</div>
              </MdSelectOption>
              <MdSelectOption value="multi_select">
                <div slot="headline">2. Multi-Select</div>
              </MdSelectOption>
              <MdSelectOption value="true_false">
                <div slot="headline">3. True / False</div>
              </MdSelectOption>
              <MdSelectOption value="fill_in_blanks">
                <div slot="headline">4. Fill in blanks</div>
              </MdSelectOption>
              <MdSelectOption value="open_ended">
                <div slot="headline">5. Open Ended</div>
              </MdSelectOption>
              <MdSelectOption value="passage">
                <div slot="headline">6. Passage</div>
              </MdSelectOption>
              <MdSelectOption value="drag_and_drop">
                <div slot="headline">7. Drag and Drop</div>
              </MdSelectOption>
              <MdSelectOption value="dropdown">
                <div slot="headline">8. Dropdown</div>
              </MdSelectOption>
              <MdSelectOption value="categorize">
                <div slot="headline">9. Categorize</div>
              </MdSelectOption>
              <MdSelectOption value="reorder">
                <div slot="headline">10. Reorder</div>
              </MdSelectOption>
              <MdSelectOption value="match">
                <div slot="headline">11. Match</div>
              </MdSelectOption>
              <MdSelectOption value="hot_text">
                <div slot="headline">12. Hot text</div>
              </MdSelectOption>
              <MdSelectOption value="match_table_grid">
                <div slot="headline">13. Match Table Grid</div>
              </MdSelectOption>
              <MdSelectOption value="labeling">
                <div slot="headline">14. Labeling</div>
              </MdSelectOption>
              <MdSelectOption value="hotspot">
                <div slot="headline">15. Hotspot</div>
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

          {/* R2 Media Attachments */}
          <div className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] space-y-3">
            <span className="text-xs font-bold text-[var(--app-title)] flex items-center space-x-1.5">
              <span className="material-symbols-outlined text-sm">cloud_upload</span>
              <span>
                {lang === 'vi'
                  ? 'Đính kèm Media (Lưu Cloudflare R2)'
                  : 'Media Attachments (Cloudflare R2)'}
              </span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--app-text-secondary)] mb-1">
                  {lang === 'vi' ? 'Hình ảnh (Image)' : 'Image'}
                </label>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingMedia}
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleFileUpload(e.target.files[0], 'image');
                  }}
                  className="text-xs w-full"
                />
                {imageUrl && (
                  <div className="mt-1 flex items-center space-x-2 text-xs text-green-600 font-semibold truncate">
                    <span>
                      {lang === 'vi' ? 'Đã tải: ' : 'Uploaded: '}
                      {imageUrl.split('/').pop()}
                    </span>
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="text-red-500 hover:underline"
                    >
                      {lang === 'vi' ? 'Xóa' : 'Remove'}
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--app-text-secondary)] mb-1">
                  {lang === 'vi' ? 'Âm thanh (Audio)' : 'Audio'}
                </label>
                <input
                  type="file"
                  accept="audio/*"
                  disabled={uploadingMedia}
                  onChange={(e) => {
                    if (e.target.files?.[0]) handleFileUpload(e.target.files[0], 'audio');
                  }}
                  className="text-xs w-full"
                />
                {audioUrl && (
                  <div className="mt-1 flex items-center space-x-2 text-xs text-green-600 font-semibold truncate">
                    <span>
                      {lang === 'vi' ? 'Đã tải: ' : 'Uploaded: '}
                      {audioUrl.split('/').pop()}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAudioUrl('')}
                      className="text-red-500 hover:underline"
                    >
                      {lang === 'vi' ? 'Xóa' : 'Remove'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Type-specific Options Builder */}
          <div className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] space-y-3">
            <h4 className="text-xs font-bold text-[var(--app-title)]">
              {lang === 'vi'
                ? 'Cấu hình đáp án & Nội dung chi tiết'
                : 'Configure Answers & Content Details'}
            </h4>
            {renderTypeEditor(qtype, content, setContent, lang)}
          </div>

          {/* Explanation */}
          <MdFilledTextField
            type="textarea"
            rows={2}
            label={
              lang === 'vi'
                ? 'Giải thích đáp án (Hiển thị sau khi nộp bài)'
                : 'Answer Explanation (Shown after quiz completion)'
            }
            value={explanation}
            onInput={(e: any) => setExplanation(e.target.value)}
            style={{ width: '100%' }}
          />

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
              disabled={saving || uploadingMedia}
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

function renderTypeEditor(
  qtype: QuestionType,
  content: any,
  setContent: (c: any) => void,
  lang: string
) {
  switch (qtype) {
    case 'multiple_choice':
    case 'multi_select': {
      const options: Array<{ id: string; text: string }> = content.options || [
        { id: 'opt_1', text: '' },
        { id: 'opt_2', text: '' },
        { id: 'opt_3', text: '' },
        { id: 'opt_4', text: '' },
      ];

      return (
        <div className="space-y-2">
          <label className="block text-xs font-semibold">
            {lang === 'vi' ? 'Các phương án lựa chọn:' : 'Answer Choices:'}
          </label>
          {options.map((opt, idx) => (
            <div key={opt.id} className="flex items-center space-x-2">
              {qtype === 'multiple_choice' ? (
                <MdRadio
                  name="correct_choice"
                  checked={content.correctAnswer === opt.id}
                  onChange={() => {
                    setContent({ ...content, options, correctAnswer: opt.id });
                  }}
                />
              ) : (
                <MdCheckbox
                  checked={(content.correctAnswers || []).includes(opt.id)}
                  onChange={() => {
                    const curr: string[] = content.correctAnswers || [];
                    const next = curr.includes(opt.id)
                      ? curr.filter((x) => x !== opt.id)
                      : [...curr, opt.id];
                    setContent({ ...content, options, correctAnswers: next });
                  }}
                />
              )}
              <MdFilledTextField
                placeholder={lang === 'vi' ? `Phương án ${idx + 1}` : `Choice ${idx + 1}`}
                value={opt.text}
                onInput={(e: any) => {
                  const newOpts = [...options];
                  newOpts[idx] = { ...opt, text: e.target.value };
                  setContent({ ...content, options: newOpts });
                }}
                style={{ flex: 1 }}
              />
            </div>
          ))}
        </div>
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
              // Extract blanks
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

    case 'open_ended': {
      return (
        <div className="space-y-2">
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
          <div>
            <MdFilledTextField
              type="textarea"
              rows={2}
              label={
                lang === 'vi'
                  ? 'Đáp án mẫu / Tiêu chí AI Gemini chấm'
                  : 'Sample Answer / AI Gemini Grading Rubric'
              }
              value={content.sampleAnswer || ''}
              onInput={(e: any) => setContent({ ...content, sampleAnswer: e.target.value })}
              placeholder={
                lang === 'vi'
                  ? 'Nhập dàn ý hoặc các ý chính để AI chấm điểm...'
                  : 'Enter key points or rubric criteria for Gemini AI evaluation...'
              }
              style={{ width: '100%' }}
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
