'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import {
  QuizCategory,
  QuizQuestion,
  QuestionType,
  CEFRLevel,
} from '@/lib/quiz-db';
import QuestionEditorModal from '@/components/quiz/QuestionEditorModal';
import QuestionPreviewModal from '@/components/quiz/QuestionPreviewModal';
import FullPageLoader from '@/components/FullPageLoader';

export default function QuestionBankPage() {
  const { authStatus, loadingAuth, t } = useApp();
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
      throw new Error(err.error || 'Failed to save question');
    }
    loadData();
  }

  async function handleDeleteQuestion(id: string) {
    if (!confirm('Bạn có chắc chắn muốn xóa câu hỏi này?')) return;
    try {
      const res = await fetch(`/api/quiz/questions/${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadData();
      }
    } catch (err: any) {
      alert(`Lỗi xóa câu hỏi: ${err.message}`);
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      const res = await fetch('/api/quiz/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCatName.trim(),
          parent_id: newCatParentId || null,
        }),
      });
      if (res.ok) {
        setNewCatName('');
        setNewCatParentId('');
        setIsCategoryModalOpen(false);
        loadData();
      }
    } catch (err: any) {
      alert(`Lỗi tạo danh mục: ${err.message}`);
    }
  }

  async function handleDeleteCategory(catId: string) {
    if (!confirm('Xóa danh mục này? Tất cả câu hỏi thuộc danh mục sẽ không bị mất mà trở về danh mục chung.')) return;
    try {
      const res = await fetch(`/api/quiz/categories?id=${catId}`, { method: 'DELETE' });
      if (res.ok) {
        if (selectedCategoryId === catId) setSelectedCategoryId('');
        loadData();
      }
    } catch (err: any) {
      alert(`Lỗi xóa danh mục: ${err.message}`);
    }
  }

  // Seed sample questions helper for initial testing
  async function handleSeedSampleQuestions() {
    if (!confirm('Thêm các câu hỏi mẫu chuẩn CEFR (A1-C2) và các dạng câu hỏi phong phú vào Ngân hàng câu hỏi?')) return;
    try {
      setLoading(true);
      const samples: Array<Partial<QuizQuestion>> = [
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
          qtype: 'multi_select',
          content: {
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
      ];

      for (const s of samples) {
        await fetch('/api/quiz/questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(s),
        });
      }

      await loadData();
    } catch (err: any) {
      alert(`Lỗi seed dữ liệu: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  if (loadingAuth) {
    return <FullPageLoader label="Đang tải..." />;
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
          <p className="text-xs sm:text-sm text-[var(--app-text-secondary)] mt-1 font-medium">
            Kho lưu trữ câu hỏi phân cấp vô hạn, hỗ trợ 15 định dạng và chuẩn hóa thông số EduCAT IRT
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {questions.length === 0 && (
            <button
              onClick={handleSeedSampleQuestions}
              className="px-4 py-2 rounded-full border border-[var(--app-primary)] text-[var(--app-primary)] text-xs font-bold hover:bg-[var(--md-sys-color-primary-container)] cursor-pointer transition-all"
            >
              + Tạo câu hỏi mẫu (A1-C2)
            </button>
          )}

          <button
            onClick={() => {
              setEditingQuestion(null);
              setIsEditorOpen(true);
            }}
            className="px-5 py-2.5 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer flex items-center space-x-1.5 transition-all"
          >
            <span className="material-symbols-outlined text-base">add</span>
            <span>Thêm câu hỏi mới</span>
          </button>
        </div>
      </div>

      {/* Main Layout: Categories Sidebar (Infinite tree) + Questions Content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1">
        {/* Categories Panel */}
        <div className="lg:col-span-1 bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-2xl p-4 flex flex-col space-y-3 h-fit">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--app-border)]">
            <h3 className="font-bold text-sm text-[var(--app-title)] flex items-center space-x-1.5">
              <span className="material-symbols-outlined text-base text-[var(--app-primary)]">
                account_tree
              </span>
              <span>Danh mục câu hỏi</span>
            </h3>
            <button
              onClick={() => setIsCategoryModalOpen(true)}
              className="p-1 rounded-md text-[var(--app-primary)] hover:bg-[var(--md-sys-color-surface-container)] cursor-pointer"
              title="Thêm danh mục"
            >
              <span className="material-symbols-outlined text-lg">add</span>
            </button>
          </div>

          <div className="space-y-1 max-h-[60vh] overflow-y-auto">
            <button
              onClick={() => setSelectedCategoryId('')}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-between ${
                selectedCategoryId === ''
                  ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)]'
                  : 'text-[var(--app-text-primary)] hover:bg-[var(--md-sys-color-surface-container)]'
              }`}
            >
              <span>Tất cả danh mục</span>
              <span className="text-[10px] opacity-70">({questions.length})</span>
            </button>

            {categories.map((cat) => (
              <div
                key={cat.id}
                className={`group flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  selectedCategoryId === cat.id
                    ? 'bg-[var(--md-sys-color-primary-container)] text-[var(--app-primary)] font-bold'
                    : 'text-[var(--app-text-primary)] hover:bg-[var(--md-sys-color-surface-container)]'
                }`}
                onClick={() => setSelectedCategoryId(cat.id)}
              >
                <div className="flex items-center space-x-2 truncate">
                  <span className="material-symbols-outlined text-xs">
                    {cat.parent_id ? 'subdirectory_arrow_right' : 'folder'}
                  </span>
                  <span className="truncate">{cat.name}</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteCategory(cat.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 p-0.5 rounded transition-opacity"
                  title="Xóa danh mục"
                >
                  <span className="material-symbols-outlined text-sm">delete</span>
                </button>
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
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm nội dung câu hỏi..."
                className="w-full px-3.5 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-xs font-medium outline-none focus:border-[var(--app-primary)]"
              />
            </div>

            {/* Level filter */}
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-bold"
            >
              <option value="ALL">Mọi cấp độ (A1-C2)</option>
              {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>

            {/* QType filter */}
            <select
              value={selectedQtype}
              onChange={(e) => setSelectedQtype(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-bold"
            >
              <option value="ALL">Mọi loại câu hỏi (15 loại)</option>
              <option value="multiple_choice">Trắc nghiệm (1 đáp án)</option>
              <option value="multi_select">Nhiều đáp án đúng</option>
              <option value="true_false">Đúng / Sai</option>
              <option value="fill_in_blanks">Điền chỗ trống</option>
              <option value="open_ended">Tự luận (AI chấm)</option>
              <option value="passage">Bài đọc hiểu</option>
              <option value="drag_and_drop">Kéo thả chữ</option>
              <option value="dropdown">Dropdown</option>
              <option value="categorize">Phân loại nhóm</option>
              <option value="reorder">Sắp xếp thứ tự</option>
              <option value="match">Nối cột</option>
              <option value="hot_text">Hot text</option>
              <option value="match_table_grid">Ma trận tích chọn</option>
              <option value="labeling">Gắn nhãn ảnh</option>
              <option value="hotspot">Điểm nóng ảnh</option>
            </select>

            {/* Quick Add Question Button in Toolbar */}
            <button
              onClick={() => {
                setEditingQuestion(null);
                setIsEditorOpen(true);
              }}
              className="px-4 py-2 rounded-xl bg-[var(--app-primary)] text-white dark:text-black text-xs font-bold shadow-xs hover:opacity-95 cursor-pointer flex items-center space-x-1.5 transition-all shrink-0 ml-auto"
              title="Thêm câu hỏi mới vào ngân hàng"
            >
              <span className="material-symbols-outlined text-base">add</span>
              <span>Thêm câu hỏi</span>
            </button>
          </div>

          {/* Question Cards Grid */}
          {questions.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] space-y-4">
              <span className="material-symbols-outlined text-5xl text-[var(--app-primary)]">
                quiz
              </span>
              <div>
                <p className="text-sm font-bold text-[var(--app-text-primary)]">
                  Chưa có câu hỏi nào phù hợp với bộ lọc.
                </p>
                <p className="text-xs text-[var(--app-text-secondary)] mt-1">
                  Hãy nhấn nút bên dưới hoặc ở thanh công cụ để tạo câu hỏi mới hoặc tạo bộ câu hỏi mẫu.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => {
                    setEditingQuestion(null);
                    setIsEditorOpen(true);
                  }}
                  className="px-5 py-2.5 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer flex items-center space-x-1.5 transition-all"
                >
                  <span className="material-symbols-outlined text-base">add</span>
                  <span>Thêm câu hỏi mới</span>
                </button>
                <button
                  onClick={handleSeedSampleQuestions}
                  className="px-4 py-2.5 rounded-full border border-[var(--app-primary)] text-[var(--app-primary)] text-xs font-bold hover:bg-[var(--md-sys-color-primary-container)] cursor-pointer transition-all"
                >
                  + Tạo câu hỏi mẫu (A1-C2)
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="p-5 rounded-2xl border border-[var(--app-border)] bg-[var(--app-card-bg)] hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-[11px] font-bold">
                        {q.level}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] text-[11px] font-semibold border border-[var(--app-border)]">
                        {q.qtype}
                      </span>
                      {q.audio_url && (
                        <span className="text-[11px] text-[var(--app-primary)] flex items-center space-x-0.5 font-bold">
                          <span className="material-symbols-outlined text-xs">volume_up</span>
                          <span>Audio</span>
                        </span>
                      )}
                      {q.image_url && (
                        <span className="text-[11px] text-[var(--app-primary)] flex items-center space-x-0.5 font-bold">
                          <span className="material-symbols-outlined text-xs">image</span>
                          <span>Hình</span>
                        </span>
                      )}
                    </div>

                    <h4 className="font-bold text-sm sm:text-base text-[var(--app-title)] leading-snug">
                      {q.title}
                    </h4>

                    {/* CAT Statistics Badge */}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--app-text-secondary)] font-medium pt-1">
                      <span>
                        Độ phân biệt (a): <strong>{Number(q.cat_a).toFixed(2)}</strong>
                      </span>
                      <span>•</span>
                      <span>
                        Độ khó (b): <strong>{Number(q.cat_b).toFixed(2)}</strong>
                      </span>
                      <span>•</span>
                      <span>
                        Đã làm: <strong>{q.times_answered} lần</strong> (Đúng:{' '}
                        {q.times_answered > 0
                          ? `${Math.round((q.times_correct / q.times_answered) * 100)}%`
                          : '0%'}
                        )
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-2 self-end sm:self-start">
                    <button
                      type="button"
                      onClick={() => setPreviewQuestion(q)}
                      className="p-2 rounded-xl border border-[var(--app-border)] hover:bg-[var(--md-sys-color-surface-container)] text-[var(--app-primary)] cursor-pointer"
                      title="Xem trước câu hỏi"
                    >
                      <span className="material-symbols-outlined text-base">visibility</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingQuestion(q);
                        setIsEditorOpen(true);
                      }}
                      className="p-2 rounded-xl border border-[var(--app-border)] hover:bg-[var(--md-sys-color-surface-container)] text-[var(--app-primary)] cursor-pointer"
                      title="Chỉnh sửa"
                    >
                      <span className="material-symbols-outlined text-base">edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q.id)}
                      className="p-2 rounded-xl border border-[var(--app-border)] hover:bg-[var(--md-sys-color-surface-container)] text-red-600 cursor-pointer"
                      title="Xóa câu hỏi"
                    >
                      <span className="material-symbols-outlined text-base">delete</span>
                    </button>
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

      {/* Category Creation Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="font-bold text-base text-[var(--app-title)] mb-4">
              Thêm danh mục câu hỏi mới
            </h3>
            <form onSubmit={handleAddCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[var(--app-text-primary)] mb-1">
                  Tên danh mục *
                </label>
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Ví dụ: Từ vựng Du lịch, Ngữ pháp Thì..."
                  className="w-full p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-xs font-semibold outline-none focus:border-[var(--app-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--app-text-primary)] mb-1">
                  Danh mục cha (Hỗ trợ phân cấp vô hạn)
                </label>
                <select
                  value={newCatParentId}
                  onChange={(e) => setNewCatParentId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-[var(--app-border)] bg-[var(--app-card-bg)] text-xs font-semibold"
                >
                  <option value="">-- Là danh mục gốc (Top Level) --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-[var(--app-border)]">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-[var(--app-border)] text-xs font-bold hover:bg-[var(--md-sys-color-surface-container)] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[var(--app-primary)] text-white dark:text-black text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
                >
                  Tạo danh mục
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
