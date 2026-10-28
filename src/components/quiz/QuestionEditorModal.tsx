'use client';

import React, { useState } from 'react';
import {
  QuizQuestion,
  QuizCategory,
  QuestionType,
} from '@/lib/quiz-db';
import { CEFR_DIFFICULTY_MAP, CEFRLevel } from '@/lib/cat-engine';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdFilledTextField,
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
    } catch (err: any) {
      alert(`Lỗi tải file lên R2: ${err.message}`);
    } finally {
      setUploadingMedia(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      alert('Vui lòng nhập tiêu đề hoặc câu hỏi');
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
      onClose();
    } catch (err: any) {
      alert(`Lỗi lưu câu hỏi: ${err.message}`);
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
            <span>{initialQuestion ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi mới'}</span>
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-secondary)]"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          {/* Title / Question text */}
          <div>
            <label className="block text-xs font-bold text-[var(--app-text-primary)] mb-1">
              Tiêu đề / Câu hỏi *
            </label>
            <textarea
              required
              rows={2}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nhập nội dung câu hỏi..."
              className="w-full p-3 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-sm font-medium outline-none focus:border-[var(--app-primary)]"
            />
          </div>

          {/* Level, QType & Category grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[var(--app-text-primary)] mb-1">
                Cấp độ (CEFR)
              </label>
              <select
                value={level}
                onChange={(e) => {
                  const newLvl = e.target.value as CEFRLevel;
                  setLevel(newLvl);
                  setCatB(CEFR_DIFFICULTY_MAP[newLvl] ?? 0.0);
                }}
                className="w-full p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-semibold"
              >
                {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CEFRLevel[]).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--app-text-primary)] mb-1">
                Loại câu hỏi
              </label>
              <select
                value={qtype}
                onChange={(e) => setQtype(e.target.value as QuestionType)}
                className="w-full p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-semibold"
              >
                <option value="multiple_choice">1. Multiple Choice (Trắc nghiệm 1 đáp án)</option>
                <option value="multi_select">2. Multi-Select (Nhiều đáp án đúng)</option>
                <option value="true_false">3. True / False (Đúng hoặc sai)</option>
                <option value="fill_in_blanks">4. Fill in the blanks (Điền chỗ trống)</option>
                <option value="open_ended">5. Open Ended (Tự luận - AI chấm)</option>
                <option value="passage">6. Passage (Đọc hiểu kèm câu hỏi)</option>
                <option value="drag_and_drop">7. Drag and Drop (Kéo thả chữ)</option>
                <option value="dropdown">8. Dropdown (Chọn từ danh sách)</option>
                <option value="categorize">9. Categorize (Phân loại nhóm)</option>
                <option value="reorder">10. Reorder (Sắp xếp thứ tự)</option>
                <option value="match">11. Match (Nối cột)</option>
                <option value="hot_text">12. Hot text (Tô sáng câu/từ)</option>
                <option value="match_table_grid">13. Match Table Grid (Bảng ma trận)</option>
                <option value="labeling">14. Labeling (Gắn nhãn hình ảnh)</option>
                <option value="hotspot">15. Hotspot (Điểm nóng hình ảnh)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--app-text-primary)] mb-1">
                Danh mục
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-semibold"
              >
                <option value="">-- Không phân loại --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* R2 Media Attachments */}
          <div className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] space-y-3">
            <span className="text-xs font-bold text-[var(--app-title)] flex items-center space-x-1.5">
              <span className="material-symbols-outlined text-sm">cloud_upload</span>
              <span>Đính kèm Media (Lưu Cloudflare R2)</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--app-text-secondary)] mb-1">
                  Hình ảnh (Image)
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
                    <span>Đã tải: {imageUrl.split('/').pop()}</span>
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="text-red-500 hover:underline"
                    >
                      Xóa
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--app-text-secondary)] mb-1">
                  Âm thanh (Audio)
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
                    <span>Đã tải: {audioUrl.split('/').pop()}</span>
                    <button
                      type="button"
                      onClick={() => setAudioUrl('')}
                      className="text-red-500 hover:underline"
                    >
                      Xóa
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Type-specific Options Builder */}
          <div className="p-4 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] space-y-3">
            <h4 className="text-xs font-bold text-[var(--app-title)]">
              Cấu hình đáp án & Nội dung chi tiết
            </h4>
            {renderTypeEditor(qtype, content, setContent)}
          </div>

          {/* Explanation */}
          <div>
            <label className="block text-xs font-bold text-[var(--app-text-primary)] mb-1">
              Giải thích đáp án (Hiển thị sau khi nộp bài)
            </label>
            <textarea
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Giải thích vì sao đáp án đúng..."
              className="w-full p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-xs font-medium outline-none focus:border-[var(--app-primary)]"
            />
          </div>

          {/* CAT Parameters Accordion / Fields */}
          <div className="pt-2 border-t border-[var(--app-border)]">
            <details className="text-xs text-[var(--app-text-secondary)] cursor-pointer">
              <summary className="font-bold text-[var(--app-text-primary)] mb-2">
                Thông số EduCAT IRT (Tự động thích ứng)
              </summary>
              <div className="grid grid-cols-3 gap-3 p-3 bg-[var(--md-sys-color-surface-container-low)] rounded-xl border border-[var(--app-border)]">
                <div>
                  <label className="block font-semibold mb-1">Độ phân biệt (a)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={catA}
                    onChange={(e) => setCatA(parseFloat(e.target.value))}
                    className="w-full p-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Độ khó (b)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={catB}
                    onChange={(e) => setCatB(parseFloat(e.target.value))}
                    className="w-full p-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Đoán mò (c)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={catC}
                    onChange={(e) => setCatC(parseFloat(e.target.value))}
                    className="w-full p-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-bold"
                  />
                </div>
              </div>
            </details>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[var(--app-border)]">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-[var(--app-border)] text-xs font-bold hover:bg-[var(--md-sys-color-surface-container)] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving || uploadingMedia}
              className="px-6 py-2.5 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-xs font-bold shadow-sm hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Đang lưu...' : initialQuestion ? 'Cập nhật' : 'Thêm mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function renderTypeEditor(qtype: QuestionType, content: any, setContent: (c: any) => void) {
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
          <label className="block text-xs font-semibold">Các phương án lựa chọn:</label>
          {options.map((opt, idx) => (
            <div key={opt.id} className="flex items-center space-x-2">
              <input
                type={qtype === 'multiple_choice' ? 'radio' : 'checkbox'}
                name="correct_choice"
                checked={
                  qtype === 'multiple_choice'
                    ? content.correctAnswer === opt.id
                    : (content.correctAnswers || []).includes(opt.id)
                }
                onChange={() => {
                  if (qtype === 'multiple_choice') {
                    setContent({ ...content, options, correctAnswer: opt.id });
                  } else {
                    const curr: string[] = content.correctAnswers || [];
                    const next = curr.includes(opt.id)
                      ? curr.filter((x) => x !== opt.id)
                      : [...curr, opt.id];
                    setContent({ ...content, options, correctAnswers: next });
                  }
                }}
              />
              <input
                type="text"
                placeholder={`Phương án ${idx + 1}`}
                value={opt.text}
                onChange={(e) => {
                  const newOpts = [...options];
                  newOpts[idx] = { ...opt, text: e.target.value };
                  setContent({ ...content, options: newOpts });
                }}
                className="flex-1 p-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-medium"
              />
            </div>
          ))}
        </div>
      );
    }

    case 'true_false': {
      return (
        <div className="flex items-center space-x-4">
          <span className="text-xs font-semibold">Đáp án đúng:</span>
          <label className="flex items-center space-x-1.5 text-xs font-bold cursor-pointer">
            <input
              type="radio"
              name="tf_correct"
              checked={content.correctAnswer === true}
              onChange={() => setContent({ ...content, correctAnswer: true })}
            />
            <span>Đúng (True)</span>
          </label>
          <label className="flex items-center space-x-1.5 text-xs font-bold cursor-pointer">
            <input
              type="radio"
              name="tf_correct"
              checked={content.correctAnswer === false}
              onChange={() => setContent({ ...content, correctAnswer: false })}
            />
            <span>Sai (False)</span>
          </label>
        </div>
      );
    }

    case 'fill_in_blanks': {
      return (
        <div className="space-y-2">
          <label className="block text-xs font-semibold">
            Nội dung câu có chỗ trống (Đánh dấu bằng {'{{đáp án đúng | đáp án đúng 2}}'}):
          </label>
          <textarea
            rows={3}
            value={content.text || ''}
            onChange={(e) => {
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
            placeholder="Ví dụ: Thủ đô của Việt Nam là {{Hà Nội | Ha Noi}}, có diện tích lớn."
            className="w-full p-2.5 rounded-lg border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-medium"
          />
        </div>
      );
    }

    case 'open_ended': {
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Số từ tối thiểu</label>
              <input
                type="number"
                value={content.minWords || 10}
                onChange={(e) => setContent({ ...content, minWords: parseInt(e.target.value) || 5 })}
                className="w-full p-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Số từ tối đa</label>
              <input
                type="number"
                value={content.maxWords || 150}
                onChange={(e) => setContent({ ...content, maxWords: parseInt(e.target.value) || 200 })}
                className="w-full p-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-bold"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Đáp án mẫu / Tiêu chí AI Gemini chấm</label>
            <textarea
              rows={2}
              value={content.sampleAnswer || ''}
              onChange={(e) => setContent({ ...content, sampleAnswer: e.target.value })}
              placeholder="Nhập dàn ý hoặc các ý chính để AI chấm điểm..."
              className="w-full p-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-medium"
            />
          </div>
        </div>
      );
    }

    default:
      return (
        <div className="space-y-2">
          <label className="block text-xs font-semibold">Cấu hình JSON chi tiết:</label>
          <textarea
            rows={4}
            value={typeof content === 'object' ? JSON.stringify(content, null, 2) : content}
            onChange={(e) => {
              try {
                setContent(JSON.parse(e.target.value));
              } catch {
                // Keep raw if invalid JSON
              }
            }}
            placeholder="{}"
            className="w-full p-2 font-mono text-xs rounded-lg border border-[var(--app-border)] bg-[var(--app-card-bg)]"
          />
        </div>
      );
  }
}
