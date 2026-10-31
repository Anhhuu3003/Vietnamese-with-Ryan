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

  async function handleDeleteQuestion(id: string) {
    if (!confirm(lang === 'vi' ? 'Bạn có chắc chắn muốn xóa câu hỏi này?' : 'Are you sure you want to delete this question?')) return;
    try {
      const res = await fetch(`/api/quiz/questions/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showSnackbar(lang === 'vi' ? 'Đã xóa câu hỏi thành công!' : 'Question deleted successfully!', 'success');
        loadData();
      }
    } catch (err: any) {
      showSnackbar(`${lang === 'vi' ? 'Lỗi xóa câu hỏi: ' : 'Error deleting question: '}${err.message}`, 'error');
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

  async function handleDeleteCategory(catId: string) {
    if (
      !confirm(
        lang === 'vi'
          ? 'Xóa danh mục này? Tất cả câu hỏi thuộc danh mục sẽ không bị mất mà trở về danh mục chung.'
          : 'Delete this category? All questions in this category will not be lost and will be moved to uncategorized.'
      )
    )
      return;
    try {
      const res = await fetch(`/api/quiz/categories?id=${catId}`, { method: 'DELETE' });
      if (res.ok) {
        if (selectedCategoryId === catId) setSelectedCategoryId('');
        showSnackbar(lang === 'vi' ? 'Đã xóa danh mục thành công!' : 'Category deleted successfully!', 'success');
        loadData();
      }
    } catch (err: any) {
      showSnackbar(`${lang === 'vi' ? 'Lỗi xóa danh mục: ' : 'Error deleting category: '}${err.message}`, 'error');
    }
  }

  // Seed sample questions helper for initial testing
  async function handleSeedSampleQuestions() {
    if (
      !confirm(
        lang === 'vi'
          ? 'Thêm các câu hỏi mẫu và các dạng câu hỏi phong phú vào Ngân hàng câu hỏi?'
          : 'Seed sample questions with diverse question types into the Question Bank?'
      )
    )
      return;
    try {
      setLoading(true);
      const samples: Array<Partial<QuizQuestion>> = [
        {
          title: 'Từ nào sau đây dùng để chào một người bạn khi gặp mặt?',
          level: 'A1',
          qtype: 'multiple_choice',
          content: {
            layout: 'vertical',
            shuffle_options: true,
            marks: 1.0,
            options: [
              { id: '1', text: 'Xin chào' },
              { id: '2', text: 'Ăn cơm' },
              { id: '3', text: 'Đi ngủ' },
              { id: '4', text: 'Cảm ơn' },
            ],
            correctAnswer: '1',
          },
          cat_a: 1.0,
          cat_b: -2.0,
          cat_c: 0.25,
          explanation: '"Xin chào" là từ chào hỏi cơ bản nhất trong tiếng Việt.',
        },
        {
          title: 'Chọn lời chào phù hợp nhất vào buổi sáng:',
          level: 'A1',
          qtype: 'multiple_choice',
          content: {
            options: [
              { id: '1', text: 'Chào buổi sáng' },
              { id: '2', text: 'Chúc ngủ ngon' },
              { id: '3', text: 'Tạm biệt' },
              { id: '4', text: 'Hẹn gặp lại' },
            ],
            correctAnswer: '1',
          },
          cat_a: 1.0,
          cat_b: -2.0,
          cat_c: 0.25,
          explanation: '"Chào buổi sáng" được dùng để chào hỏi vào đầu ngày.',
        },
        {
          title: 'Những từ nào sau đây là danh từ chỉ phương tiện giao thông?',
          level: 'A2',
          qtype: 'multiple_choice',
          content: {
            multiple_answers: true,
            allow_partial_grading: true,
            layout: 'vertical',
            shuffle_options: true,
            marks: 1.0,
            options: [
              { id: '1', text: 'Xe máy' },
              { id: '2', text: 'Xe buýt' },
              { id: '3', text: 'Đi bộ' },
              { id: '4', text: 'Máy bay' },
            ],
            correctAnswers: ['1', '2', '4'],
          },
          cat_a: 1.2,
          cat_b: -1.0,
          cat_c: 0.1,
          explanation: 'Xe máy, xe buýt, máy bay là các danh từ chỉ phương tiện giao thông. "Đi bộ" là động từ.',
        },
        {
          title: 'Điền từ thích hợp vào chỗ trống trong câu sau:',
          level: 'B1',
          qtype: 'fill_in_blanks',
          content: {
            text: 'Thủ đô của nước Việt Nam là {{Hà Nội | Ha Noi}}, nổi tiếng với {{Hồ Gươm | Ho Guom}} và 36 phố phường.',
            blanks: [['hà nội', 'ha noi'], ['hồ gươm', 'ho guom']],
          },
          cat_a: 1.4,
          cat_b: 0.0,
          cat_c: 0.0,
          explanation: 'Hà Nội là thủ đô của Việt Nam và Hồ Gươm (Hồ Hoàn Kiếm) là biểu tượng lịch sử.',
        },
        {
          title: 'Tết Nguyên Đán là dịp lễ truyền thống quan trọng nhất của người Việt Nam.',
          level: 'A1',
          qtype: 'true_false',
          content: {
            correctAnswer: true,
          },
          cat_a: 1.1,
          cat_b: -1.8,
          cat_c: 0.5,
          explanation: 'Tết Nguyên Đán là lễ hội cổ truyền lớn nhất trong văn hóa Việt Nam.',
        },
        {
          title: 'Hãy viết một đoạn văn ngắn (20-50 từ) giới thiệu về món ăn Việt Nam mà bạn yêu thích nhất.',
          level: 'B2',
          qtype: 'open_ended',
          content: {
            prompt: 'Nêu tên món ăn, hương vị và lý do bạn yêu thích món ăn đó.',
            minWords: 15,
            maxWords: 70,
            sampleAnswer: 'Tôi rất thích món phở bò Hà Nội. Nước dùng đậm đà hương vị hoa hồi, quế, sợi phở mềm và thịt bò thơm ngon.',
            rubric: 'Đầy đủ ý, ngữ pháp chính xác, dùng từ ngữ tự nhiên.',
          },
          cat_a: 1.6,
          cat_b: 1.0,
          cat_c: 0.0,
          explanation: 'Đánh giá khả năng diễn đạt tự nhiên và vốn từ vựng ẩm thực.',
        },
        {
          title: 'Nối các thành ngữ/tục ngữ với ý nghĩa tương ứng:',
          level: 'C1',
          qtype: 'match',
          content: {
            pairs: [
              { left: 'Uống nước nhớ nguồn', right: 'Biết ơn người đi trước' },
              { left: 'Học đi đôi với hành', right: 'Lý thuyết gắn liền thực tiễn' },
              { left: 'Có công mài sắt có ngày nên kim', right: 'Kiên trì ắt thành công' },
            ],
          },
          cat_a: 1.8,
          cat_b: 2.0,
          cat_c: 0.0,
          explanation: 'Các câu tục ngữ truyền thống phản ánh đạo lý và kinh nghiệm sống sâu sắc của dân tộc.',
        },
        {
          title: 'Sắp xếp lại các từ sau để tạo thành câu hoàn chỉnh:',
          level: 'A2',
          qtype: 'reorder',
          content: {
            items: ['Hôm nay', 'chúng tôi', 'đi ăn phở', 'cùng nhau'],
            correctOrder: ['Hôm nay', 'chúng tôi', 'đi ăn phở', 'cùng nhau'],
          },
          cat_a: 1.2,
          cat_b: -0.8,
          cat_c: 0.0,
          explanation: 'Cấu trúc câu: Trạng ngữ thời gian + Chủ ngữ + Vị ngữ.',
        },
        {
          title: 'Phân tích sự khác biệt về sắc thái biểu cảm giữa "khiêm tốn" và "tự ti" trong văn cảnh giao tiếp công sở hiện đại.',
          level: 'C2',
          qtype: 'open_ended',
          content: {
            prompt: 'Viết từ 30 đến 80 từ giải thích sự khác biệt giữa hai khái niệm.',
            minWords: 30,
            maxWords: 100,
            sampleAnswer: 'Khiêm tốn là thái độ đúng mực biết mình biết người, trong khi tự ti là sự thiếu tự tin và đánh giá thấp năng lực của bản thân.',
          },
          cat_a: 2.0,
          cat_b: 2.8,
          cat_c: 0.0,
          explanation: 'Đòi hỏi sự phân biệt tinh tế về ngữ nghĩa học và năng lực diễn đạt học thuật cấp cao.',
        },
        {
          title: 'Phân loại các từ vựng sau vào đúng nhóm Thực phẩm hoặc Đồ uống:',
          level: 'A1',
          qtype: 'categorize',
          content: {
            categories: ['Thực phẩm', 'Đồ uống'],
            items: [
              { id: 'cat_item_1', text: 'Bánh mì', correctCategory: 'Thực phẩm' },
              { id: 'cat_item_2', text: 'Phở bò', correctCategory: 'Thực phẩm' },
              { id: 'cat_item_3', text: 'Cà phê', correctCategory: 'Đồ uống' },
              { id: 'cat_item_4', text: 'Trà đá', correctCategory: 'Đồ uống' },
            ],
          },
          cat_a: 1.1,
          cat_b: -1.5,
          cat_c: 0.0,
          explanation: '"Bánh mì" và "Phở bò" là món ăn (thực phẩm); "Cà phê" và "Trà đá" là thức uống.',
        },
      ];

      for (const s of samples) {
        await fetch('/api/quiz/questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(s),
        });
      }

      await loadData();
      showSnackbar('Đã khởi tạo câu hỏi mẫu thành công!', 'success');
    } catch (err: any) {
      showSnackbar(`Lỗi seed dữ liệu: ${err.message}`, 'error');
    } finally {
      setLoading(false);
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

        {questions.length === 0 && (
          <div className="flex items-center space-x-3">
            <MdOutlinedButton onClick={handleSeedSampleQuestions}>
              {lang === 'vi' ? '+ Tạo câu hỏi mẫu' : '+ Generate sample questions'}
            </MdOutlinedButton>
          </div>
        )}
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
                      handleDeleteCategory(cat.id);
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
                    ? 'Hãy nhấn nút bên dưới hoặc ở thanh công cụ để tạo câu hỏi mới hoặc tạo bộ câu hỏi mẫu.'
                    : 'Click the button below or in the toolbar to create a new question or generate sample questions.'}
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
                <MdOutlinedButton onClick={handleSeedSampleQuestions}>
                  {lang === 'vi' ? '+ Tạo câu hỏi mẫu' : '+ Generate sample questions'}
                </MdOutlinedButton>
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
                      onClick={() => handleDeleteQuestion(q.id)}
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
    </div>
  );
}
