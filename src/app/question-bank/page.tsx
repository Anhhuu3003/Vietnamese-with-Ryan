'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import {
  QuizCategory,
  QuizQuestion,
  QuestionType,
  CEFRLevel,
  getQuestionTypeLabel,
} from '@/lib/quiz-db';
import QuestionEditorModal from '@/components/quiz/QuestionEditorModal';
import QuestionPreviewModal from '@/components/quiz/QuestionPreviewModal';
import FullPageLoader from '@/components/FullPageLoader';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdIconButton,
  MdFilledTextField,
  MdFilledSelect,
  MdSelectOption,
  MdChipSet,
  MdAssistChip,
  MdDialog,
  MdTextButton,
} from '@/components/md3';

function stripHtml(html?: string | null): string {
  if (!html) return '';
  return html.replace(/<[^>]*>/g, '').trim();
}

export default function QuestionBankPage() {
  const { authStatus, loadingAuth, showSnackbar, t, lang } = useApp();
  const [categories, setCategories] = useState<QuizCategory[]>([]);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [selectedLevel, setSelectedLevel] = useState<string>('ALL');
  const [selectedQtype, setSelectedQtype] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuizQuestion | null>(null);
  const [previewQuestion, setPreviewQuestion] = useState<QuizQuestion | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<QuizCategory | null>(null);
  const [newCatName, setNewCatName] = useState('');
  const [newCatParentId, setNewCatParentId] = useState<string>('');

  // Delete & Confirmation Dialogs (MD3)
  const [deleteQuestionTarget, setDeleteQuestionTarget] = useState<QuizQuestion | null>(null);
  const [isDeletingQuestion, setIsDeletingQuestion] = useState(false);
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState<QuizCategory | null>(null);
  const [isDeletingCategory, setIsDeletingCategory] = useState(false);

  useEffect(() => {
    loadData();
  }, [selectedCategoryId, selectedLevel, selectedQtype, searchQuery]);

  async function loadData() {
    try {
      setLoading(true);
      // Load categories
      const catRes = await fetch('/api/quiz/categories');
      if (catRes.ok) {
        const catData = await catRes.json();
        setCategories(catData.categories || []);
      }

      // Load questions
      const params = new URLSearchParams();
      if (selectedCategoryId) params.set('category_id', selectedCategoryId);
      if (selectedLevel !== 'ALL') params.set('level', selectedLevel);
      if (selectedQtype !== 'ALL') params.set('qtype', selectedQtype);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const qRes = await fetch(`/api/quiz/questions?${params.toString()}`);
      if (qRes.ok) {
        const qData = await qRes.json();
        setQuestions(qData.questions || []);
      }
    } catch (err) {
      console.error('Error loading question bank data:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveQuestion(payload: Partial<QuizQuestion>) {
    const res = await fetch('/api/quiz/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || (lang === 'vi' ? 'Lưu câu hỏi thất bại' : 'Failed to save question'));
    }
    loadData();
  }

  async function handleConfirmDeleteQuestion() {
    if (!deleteQuestionTarget) return;
    const targetId = deleteQuestionTarget.id;
    setIsDeletingQuestion(true);
    try {
      const res = await fetch(`/api/quiz/questions/${targetId}`, { method: 'DELETE' });
      if (res.ok) {
        showSnackbar(
          lang === 'vi' ? 'Đã xóa câu hỏi thành công!' : 'Question deleted successfully!',
          'success'
        );
        // Optimistic UI update
        setQuestions((prev) => prev.filter((q) => q.id !== targetId));
        setDeleteQuestionTarget(null);
        loadData();
      } else {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to delete question');
      }
    } catch (err: any) {
      showSnackbar(
        `${lang === 'vi' ? 'Lỗi xóa câu hỏi: ' : 'Error deleting question: '}${err.message}`,
        'error'
      );
    } finally {
      setIsDeletingQuestion(false);
    }
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      const res = await fetch('/api/quiz/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingCategory?.id || undefined,
          name: newCatName.trim(),
          parent_id: newCatParentId || null,
        }),
      });
      if (res.ok) {
        setNewCatName('');
        setNewCatParentId('');
        const wasEditing = Boolean(editingCategory);
        setEditingCategory(null);
        setIsCategoryModalOpen(false);
        showSnackbar(
          wasEditing
            ? lang === 'vi'
              ? 'Đã cập nhật danh mục thành công!'
              : 'Category updated successfully!'
            : lang === 'vi'
            ? 'Đã tạo danh mục mới thành công!'
            : 'Category created successfully!',
          'success'
        );
        loadData();
      } else {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save category');
      }
    } catch (err: any) {
      showSnackbar(
        `${lang === 'vi' ? 'Lỗi lưu danh mục: ' : 'Error saving category: '}${err.message}`,
        'error'
      );
    }
  }

  async function handleConfirmDeleteCategory() {
    if (!deleteCategoryTarget) return;
    const catId = deleteCategoryTarget.id;
    setIsDeletingCategory(true);
    try {
      const res = await fetch(`/api/quiz/categories?id=${catId}`, { method: 'DELETE' });
      if (res.ok) {
        if (selectedCategoryId === catId) setSelectedCategoryId('');
        showSnackbar(
          lang === 'vi' ? 'Đã xóa danh mục thành công!' : 'Category deleted successfully!',
          'success'
        );
        setCategories((prev) => prev.filter((c) => c.id !== catId));
        setDeleteCategoryTarget(null);
        loadData();
      } else {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to delete category');
      }
    } catch (err: any) {
      showSnackbar(
        `${lang === 'vi' ? 'Lỗi xóa danh mục: ' : 'Error deleting category: '}${err.message}`,
        'error'
      );
    } finally {
      setIsDeletingCategory(false);
    }
  }

  if (loadingAuth || loading) {
    return (
      <FullPageLoader
        label={
          lang === 'vi'
            ? 'Đang tải dữ liệu Ngân hàng câu hỏi...'
            : 'Loading Question Bank data...'
        }
      />
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 flex flex-col">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--app-border)] mb-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[var(--app-title)] flex items-center space-x-2">
            <span className="material-symbols-outlined text-3xl text-[var(--app-primary)]">
              inventory_2
            </span>
            <span>{t.menuQuestionBank}</span>
          </h2>
        </div>
      </div>

      {/* Main Layout: Categories Sidebar (Infinite tree) + Questions Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1">
        {/* Categories Panel */}
        <div className="lg:col-span-1 bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-2xl p-4 flex flex-col space-y-3 h-fit">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--app-border)]">
            <h3 className="font-bold text-base text-[var(--app-title)] flex items-center space-x-1.5">
              <span className="material-symbols-outlined text-lg text-[var(--app-primary)]">
                account_tree
              </span>
              <span>{lang === 'vi' ? 'Danh mục câu hỏi' : 'Question Categories'}</span>
            </h3>
            <MdIconButton
              onClick={() => {
                setEditingCategory(null);
                setNewCatName('');
                setNewCatParentId('');
                setIsCategoryModalOpen(true);
              }}
              title={lang === 'vi' ? 'Thêm danh mục' : 'Add category'}
            >
              <span className="material-symbols-outlined text-lg">add</span>
            </MdIconButton>
          </div>

          <div className="space-y-1 max-h-[60vh] overflow-y-auto">
            <button
              onClick={() => setSelectedCategoryId('')}
              className={`w-full text-left px-3 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer flex items-center justify-between ${
                selectedCategoryId === ''
                  ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)]'
                  : 'text-[var(--app-text-primary)] hover:bg-[var(--md-sys-color-surface-container)]'
              }`}
            >
              <span>{lang === 'vi' ? 'Tất cả danh mục' : 'All Categories'}</span>
              <span className="text-xs font-semibold opacity-80">({questions.length})</span>
            </button>

            {categories.map((cat) => (
              <div
                key={cat.id}
                className={`group flex items-center justify-between px-3 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  selectedCategoryId === cat.id
                    ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] font-bold'
                    : 'text-[var(--app-text-primary)] hover:bg-[var(--md-sys-color-surface-container)]'
                }`}
                onClick={() => setSelectedCategoryId(cat.id)}
              >
                <div className="flex items-center space-x-2 truncate flex-1 min-w-0 pr-2">
                  <span className="material-symbols-outlined text-sm shrink-0">
                    {cat.parent_id ? 'subdirectory_arrow_right' : 'folder'}
                  </span>
                  <span className="truncate">{cat.name}</span>
                </div>
                <div className="flex items-center space-x-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingCategory(cat);
                      setNewCatName(cat.name);
                      setNewCatParentId(cat.parent_id || '');
                      setIsCategoryModalOpen(true);
                    }}
                    className="p-1 rounded-md hover:bg-[var(--md-sys-color-surface-container)] text-[var(--app-primary)] transition-colors cursor-pointer"
                    title={lang === 'vi' ? 'Sửa danh mục' : 'Edit category'}
                  >
                    <span className="material-symbols-outlined text-sm">edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteCategoryTarget(cat);
                    }}
                    className="p-1 rounded-md hover:bg-[var(--md-sys-color-surface-container)] text-red-500 hover:text-red-700 transition-colors cursor-pointer"
                    title={lang === 'vi' ? 'Xóa danh mục' : 'Delete category'}
                  >
                    <span className="material-symbols-outlined text-sm">delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Questions List & Filter Bar */}
        <div className="lg:col-span-3 flex flex-col space-y-4">
          {/* Filters Bar */}
          <div className="p-4 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="flex-1 min-w-[200px]">
              <MdFilledTextField
                label={lang === 'vi' ? 'Tìm kiếm nội dung câu hỏi...' : 'Search question content...'}
                value={searchQuery}
                onInput={(e: any) => setSearchQuery(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>

            {/* Level filter */}
            <div className="min-w-[150px]">
              <MdFilledSelect
                label={lang === 'vi' ? 'Cấp độ' : 'Level'}
                value={selectedLevel}
                onChange={(e: any) => setSelectedLevel(e.target.value)}
                style={{ width: '100%' }}
              >
                <MdSelectOption value="ALL">
                  <div slot="headline">{lang === 'vi' ? 'Tất cả cấp độ' : 'All levels'}</div>
                </MdSelectOption>
                {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
                  <MdSelectOption key={lvl} value={lvl}><div slot="headline">{lvl}</div></MdSelectOption>
                ))}
              </MdFilledSelect>
            </div>

            {/* QType filter */}
            <div className="min-w-[180px]">
              <MdFilledSelect
                label={lang === 'vi' ? 'Loại câu hỏi' : 'Question type'}
                value={selectedQtype}
                onChange={(e: any) => setSelectedQtype(e.target.value)}
                style={{ width: '100%' }}
              >
                <MdSelectOption value="ALL">
                  <div slot="headline">{lang === 'vi' ? 'Mọi loại câu hỏi' : 'All types'}</div>
                </MdSelectOption>
                <MdSelectOption value="multiple_choice">
                  <div slot="headline">{lang === 'vi' ? 'Trắc nghiệm' : 'Multiple Choice'}</div>
                </MdSelectOption>
                <MdSelectOption value="true_false">
                  <div slot="headline">{lang === 'vi' ? 'Đúng / Sai' : 'True / False'}</div>
                </MdSelectOption>
                <MdSelectOption value="fill_in_blanks">
                  <div slot="headline">{lang === 'vi' ? 'Điền chỗ trống' : 'Fill in the Blanks'}</div>
                </MdSelectOption>
                <MdSelectOption value="open_ended">
                  <div slot="headline">{lang === 'vi' ? 'Tự luận' : 'Open Ended'}</div>
                </MdSelectOption>
                <MdSelectOption value="passage">
                  <div slot="headline">{lang === 'vi' ? 'Bài đọc hiểu' : 'Reading Passage'}</div>
                </MdSelectOption>
                <MdSelectOption value="drag_and_drop">
                  <div slot="headline">{lang === 'vi' ? 'Kéo thả chữ' : 'Drag & Drop'}</div>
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
                  <div slot="headline">{lang === 'vi' ? 'Nối cột' : 'Matching'}</div>
                </MdSelectOption>
                <MdSelectOption value="hot_text">
                  <div slot="headline">{lang === 'vi' ? 'Chọn từ văn bản' : 'Hot Text'}</div>
                </MdSelectOption>
                <MdSelectOption value="match_table_grid">
                  <div slot="headline">{lang === 'vi' ? 'Ma trận tích chọn' : 'Match Table Grid'}</div>
                </MdSelectOption>
                <MdSelectOption value="labeling">
                  <div slot="headline">{lang === 'vi' ? 'Gắn nhãn ảnh' : 'Image Labeling'}</div>
                </MdSelectOption>
                <MdSelectOption value="hotspot">
                  <div slot="headline">{lang === 'vi' ? 'Điểm nóng ảnh' : 'Image Hotspot'}</div>
                </MdSelectOption>
              </MdFilledSelect>
            </div>

            {/* Quick Add Question Button in Toolbar */}
            <MdFilledButton
              onClick={() => {
                setEditingQuestion(null);
                setIsEditorOpen(true);
              }}
              title={lang === 'vi' ? 'Thêm câu hỏi mới vào ngân hàng' : 'Add new question to bank'}
            >
              <span className="material-symbols-outlined" slot="icon">add</span>
              {lang === 'vi' ? 'Thêm câu hỏi' : 'Add question'}
            </MdFilledButton>
          </div>

          {/* Question Cards Grid */}
          {questions.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] space-y-4">
              <span className="material-symbols-outlined text-5xl text-[var(--app-primary)]">
                quiz
              </span>
              <div>
                <p className="text-base font-bold text-[var(--app-text-primary)]">
                  {lang === 'vi'
                    ? 'Chưa có câu hỏi nào phù hợp với bộ lọc.'
                    : 'No questions match the current filters.'}
                </p>
                <p className="text-sm text-[var(--app-text-secondary)] mt-1">
                  {lang === 'vi'
                    ? 'Hãy nhấn nút bên dưới hoặc ở thanh công cụ để tạo câu hỏi mới.'
                    : 'Click the button below or in the toolbar to create a new question.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <MdFilledButton
                  onClick={() => {
                    setEditingQuestion(null);
                    setIsEditorOpen(true);
                  }}
                >
                  <span className="material-symbols-outlined" slot="icon">add</span>
                  {lang === 'vi' ? 'Thêm câu hỏi mới' : 'Add new question'}
                </MdFilledButton>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="group p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="space-y-2 flex-1">
                    <MdChipSet className="flex-wrap items-center">
                      <MdAssistChip
                        className="md-chip-level pointer-events-none cursor-default select-none"
                        label={q.level}
                      >
                        <span className="material-symbols-outlined" slot="icon">signal_cellular_alt</span>
                      </MdAssistChip>

                      <MdAssistChip
                        className="md-chip-qtype pointer-events-none cursor-default select-none"
                        label={getQuestionTypeLabel(q.qtype, lang)}
                      >
                        <span className="material-symbols-outlined" slot="icon">quiz</span>
                      </MdAssistChip>

                      {q.audio_url && (
                        <MdAssistChip className="md-chip-meta pointer-events-none cursor-default select-none" label={lang === 'vi' ? 'Âm thanh' : 'Audio'}>
                          <span className="material-symbols-outlined" slot="icon">volume_up</span>
                        </MdAssistChip>
                      )}

                      {q.image_url && (
                        <MdAssistChip className="md-chip-meta pointer-events-none cursor-default select-none" label={lang === 'vi' ? 'Hình ảnh' : 'Image'}>
                          <span className="material-symbols-outlined" slot="icon">image</span>
                        </MdAssistChip>
                      )}
                    </MdChipSet>

                    <h4 className="font-bold text-base sm:text-lg text-[var(--app-title)] leading-snug">
                      {stripHtml(q.title) || (lang === 'vi' ? '[Câu hỏi đa phương tiện]' : '[Multimedia question]')}
                    </h4>

                    {/* CAT Statistics Badge */}
                    <div className="flex flex-wrap items-center gap-3 text-sm text-[var(--app-text-secondary)] font-medium pt-1">
                      <span>
                        {lang === 'vi' ? 'Độ phân biệt a: ' : 'Discrimination a: '}
                        <strong>{Number(q.cat_a).toFixed(2)}</strong>
                      </span>
                      <span>•</span>
                      <span>
                        {lang === 'vi' ? 'Độ khó b: ' : 'Difficulty b: '}
                        <strong>{Number(q.cat_b).toFixed(2)}</strong>
                      </span>
                      <span>•</span>
                      <span>
                        {lang === 'vi' ? 'Đã làm: ' : 'Administered: '}
                        <strong>
                          {q.times_answered} {lang === 'vi' ? 'lần' : 'times'}
                        </strong>{' '}
                        ({lang === 'vi' ? 'Đúng: ' : 'Correct: '}
                        {q.times_answered > 0
                          ? `${Math.round((q.times_correct / q.times_answered) * 100)}%`
                          : '0%'}
                        )
                      </span>
                    </div>
                  </div>

                  {/* Actions (visible on hover) */}
                  <div className="flex items-center space-x-1 self-end sm:self-start opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <MdIconButton
                      onClick={() => setPreviewQuestion(q)}
                      title={lang === 'vi' ? 'Xem trước câu hỏi' : 'Preview question'}
                    >
                      <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
                        visibility
                      </span>
                    </MdIconButton>
                    <MdIconButton
                      onClick={() => {
                        setEditingQuestion(q);
                        setIsEditorOpen(true);
                      }}
                      title={lang === 'vi' ? 'Chỉnh sửa' : 'Edit'}
                    >
                      <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
                        edit
                      </span>
                    </MdIconButton>
                    <MdIconButton
                      onClick={() => setDeleteQuestionTarget(q)}
                      title={lang === 'vi' ? 'Xóa câu hỏi' : 'Delete question'}
                    >
                      <span className="material-symbols-outlined text-base text-red-600">
                        delete
                      </span>
                    </MdIconButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Question Editor Modal */}
      {isEditorOpen && (
        <QuestionEditorModal
          isOpen={isEditorOpen}
          onClose={() => {
            setIsEditorOpen(false);
            setEditingQuestion(null);
          }}
          onSave={handleSaveQuestion}
          initialQuestion={editingQuestion}
          categories={categories}
        />
      )}

      {/* Question Preview Modal */}
      {previewQuestion && (
        <QuestionPreviewModal
          isOpen={Boolean(previewQuestion)}
          onClose={() => setPreviewQuestion(null)}
          question={previewQuestion}
        />
      )}

      {/* Category Creation / Edit Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--app-border)]">
              <h3 className="font-bold text-base text-[var(--app-title)]">
                {editingCategory
                  ? lang === 'vi'
                    ? 'Chỉnh sửa danh mục'
                    : 'Edit Category'
                  : lang === 'vi'
                  ? 'Thêm danh mục câu hỏi mới'
                  : 'Add new question category'}
              </h3>
              <MdIconButton
                onClick={() => {
                  setIsCategoryModalOpen(false);
                  setEditingCategory(null);
                }}
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </MdIconButton>
            </div>
            <form onSubmit={handleSaveCategory} className="space-y-4">
              <MdFilledTextField
                label={lang === 'vi' ? 'Tên danh mục *' : 'Category name *'}
                required
                value={newCatName}
                onInput={(e: any) => setNewCatName(e.target.value)}
                placeholder={
                  lang === 'vi'
                    ? 'Ví dụ: Từ vựng Du lịch, Ngữ pháp Thì...'
                    : 'e.g. Travel Vocabulary, Verb Tenses...'
                }
                style={{ width: '100%' }}
              />

              <MdFilledSelect
                label={
                  lang === 'vi'
                    ? 'Danh mục cha'
                    : 'Parent category'
                }
                value={newCatParentId}
                onChange={(e: any) => setNewCatParentId(e.target.value)}
                style={{ width: '100%' }}
              >
                <MdSelectOption value="">
                  <div slot="headline">
                    {lang === 'vi'
                      ? '-- Danh mục gốc --'
                      : '-- Top-level category --'}
                  </div>
                </MdSelectOption>
                {categories
                  .filter((c) => !editingCategory || c.id !== editingCategory.id)
                  .map((c) => (
                    <MdSelectOption key={c.id} value={c.id}>
                      <div slot="headline">{c.name}</div>
                    </MdSelectOption>
                  ))}
              </MdFilledSelect>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-[var(--app-border)]">
                <MdOutlinedButton
                  type="button"
                  onClick={() => {
                    setIsCategoryModalOpen(false);
                    setEditingCategory(null);
                  }}
                >
                  {lang === 'vi' ? 'Hủy' : 'Cancel'}
                </MdOutlinedButton>
                <MdFilledButton type="submit">
                  {editingCategory
                    ? lang === 'vi'
                      ? 'Cập nhật'
                      : 'Update'
                    : lang === 'vi'
                    ? 'Tạo danh mục'
                    : 'Create Category'}
                </MdFilledButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Question Confirmation Dialog (Material Design 3) */}
      {deleteQuestionTarget && (
        <MdDialog
          open={Boolean(deleteQuestionTarget)}
          onClose={() => !isDeletingQuestion && setDeleteQuestionTarget(null)}
          maxWidth="max-w-md"
          zIndex={150}
        >
          <div slot="headline" className="flex items-center space-x-3 text-[var(--app-title)]">
            <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">delete_forever</span>
            </div>
            <span className="font-bold text-lg">
              {lang === 'vi' ? 'Xác nhận xóa câu hỏi' : 'Confirm Delete Question'}
            </span>
          </div>

          <div slot="content" className="py-2 space-y-3 text-[var(--app-text-primary)]">
            <p className="text-base leading-relaxed">
              {lang === 'vi'
                ? 'Bạn có chắc chắn muốn xóa vĩnh viễn câu hỏi này khỏi Ngân hàng câu hỏi?'
                : 'Are you sure you want to permanently delete this question from the Question Bank?'}
            </p>

            {/* Question Card Preview */}
            <div className="p-3.5 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)] space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300">
                  {deleteQuestionTarget.level}
                </span>
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-secondary)]">
                  {getQuestionTypeLabel(deleteQuestionTarget.qtype, lang)}
                </span>
              </div>
              <div className="text-sm font-medium line-clamp-3 text-[var(--app-text-primary)] leading-normal">
                {stripHtml(deleteQuestionTarget.title) || (lang === 'vi' ? '(Chưa có tiêu đề)' : '(Untitled question)')}
              </div>
            </div>

            <p className="text-sm text-[var(--app-text-secondary)] flex items-start space-x-2 pt-1 leading-relaxed">
              <span className="material-symbols-outlined text-base text-red-500 shrink-0 mt-0.5">info</span>
              <span>
                {lang === 'vi'
                  ? 'Toàn bộ dữ liệu câu hỏi và tệp hình ảnh, âm thanh liên kết trong Cloudflare R2 sẽ được dọn dẹp sạch sẽ.'
                  : 'All question data and associated media files in Cloudflare R2 will be cleaned up.'}
              </span>
            </p>
          </div>

          <div slot="actions" className="flex items-center space-x-2 pt-2">
            <MdTextButton
              onClick={() => setDeleteQuestionTarget(null)}
              disabled={isDeletingQuestion}
            >
              {lang === 'vi' ? 'Hủy' : 'Cancel'}
            </MdTextButton>
            <button
              type="button"
              onClick={handleConfirmDeleteQuestion}
              disabled={isDeletingQuestion}
              className="px-5 py-2.5 rounded-full font-bold text-sm bg-red-600 hover:bg-red-700 active:scale-95 text-white transition-all shadow-sm disabled:opacity-50 cursor-pointer flex items-center space-x-1.5"
            >
              {isDeletingQuestion ? (
                <>
                  <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>
                  <span>{lang === 'vi' ? 'Đang xóa...' : 'Deleting...'}</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-base">delete</span>
                  <span>{lang === 'vi' ? 'Xóa câu hỏi' : 'Delete Question'}</span>
                </>
              )}
            </button>
          </div>
        </MdDialog>
      )}

      {/* Delete Category Confirmation Dialog (Material Design 3) */}
      {deleteCategoryTarget && (
        <MdDialog
          open={Boolean(deleteCategoryTarget)}
          onClose={() => !isDeletingCategory && setDeleteCategoryTarget(null)}
          maxWidth="max-w-md"
          zIndex={150}
        >
          <div slot="headline" className="flex items-center space-x-3 text-[var(--app-title)]">
            <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">folder_delete</span>
            </div>
            <span className="font-bold text-lg">
              {lang === 'vi' ? 'Xác nhận xóa danh mục' : 'Confirm Delete Category'}
            </span>
          </div>

          <div slot="content" className="py-2 text-[var(--app-text-primary)] space-y-2">
            <p className="text-base leading-relaxed">
              {lang === 'vi' ? (
                <>
                  Bạn có chắc chắn muốn xóa danh mục <strong className="text-[var(--app-title)]">&ldquo;{deleteCategoryTarget.name}&rdquo;</strong>?
                </>
              ) : (
                <>
                  Are you sure you want to delete the category <strong className="text-[var(--app-title)]">&ldquo;{deleteCategoryTarget.name}&rdquo;</strong>?
                </>
              )}
            </p>
            <p className="text-sm text-[var(--app-text-secondary)]">
              {lang === 'vi'
                ? 'Tất cả câu hỏi trong danh mục này sẽ không bị xóa mà được chuyển về danh mục chung.'
                : 'All questions in this category will not be deleted and will be moved to uncategorized.'}
            </p>
          </div>

          <div slot="actions" className="flex items-center space-x-2 pt-2">
            <MdTextButton
              onClick={() => setDeleteCategoryTarget(null)}
              disabled={isDeletingCategory}
            >
              {lang === 'vi' ? 'Hủy' : 'Cancel'}
            </MdTextButton>
            <button
              type="button"
              onClick={handleConfirmDeleteCategory}
              disabled={isDeletingCategory}
              className="px-5 py-2.5 rounded-full font-bold text-sm bg-red-600 hover:bg-red-700 active:scale-95 text-white transition-all shadow-sm disabled:opacity-50 cursor-pointer flex items-center space-x-1.5"
            >
              {isDeletingCategory ? (
                <>
                  <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>
                  <span>{lang === 'vi' ? 'Đang xóa...' : 'Deleting...'}</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-base">delete</span>
                  <span>{lang === 'vi' ? 'Xóa danh mục' : 'Delete Category'}</span>
                </>
              )}
            </button>
          </div>
        </MdDialog>
      )}
    </div>
  );
}
