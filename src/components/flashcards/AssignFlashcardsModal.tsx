'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdIconButton,
  MdSwitch,
  MdFilledSelect,
  MdSelectOption,
  MdFilledTextField,
  MdCheckbox,
} from '@/components/md3';
import {
  FlashcardTopic,
  FlashcardWord,
  FLASHCARD_LEVELS,
} from '@/types/flashcards';

interface AssignFlashcardsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCourseId?: string;
  initialTopicId?: string;
  initialWordIds?: string[];
  initialWordTerms?: string[];
  activityId?: string;
  onSuccess?: () => void;
}

export default function AssignFlashcardsModal({
  isOpen,
  onClose,
  initialCourseId,
  initialTopicId,
  initialWordIds = [],
  initialWordTerms = [],
  activityId,
  onSuccess,
}: AssignFlashcardsModalProps) {
  const { showSnackbar, lang } = useApp();

  const [topics, setTopics] = useState<FlashcardTopic[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId || '');

  // Dictionary words & filters
  const [allDictionaryWords, setAllDictionaryWords] = useState<FlashcardWord[]>([]);
  const [loadingWords, setLoadingWords] = useState(false);
  const [filterTopicId, setFilterTopicId] = useState<string>(initialTopicId || 'ALL');
  const [filterLevel, setFilterLevel] = useState<string>('ALL');
  const [wordSearchQuery, setWordSearchQuery] = useState('');
  const [showOnlySelected, setShowOnlySelected] = useState(false);

  // Individual selected words
  const [selectedWordIds, setSelectedWordIds] = useState<Set<string>>(new Set(initialWordIds));

  // Students state
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudentEmails, setSelectedStudentEmails] = useState<Set<string>>(new Set());
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialTopicId) {
      setFilterTopicId(initialTopicId);
    }
  }, [initialTopicId]);

  useEffect(() => {
    if (initialCourseId) {
      setSelectedCourseId(initialCourseId);
    }
  }, [initialCourseId]);

  useEffect(() => {
    if (initialWordIds.length > 0) {
      setSelectedWordIds(new Set(initialWordIds));
    }
  }, [initialWordIds]);

  useEffect(() => {
    if (!isOpen) return;
    fetchTopics();
    fetchCourses();
    fetchWords();
  }, [isOpen]);

  useEffect(() => {
    if (!selectedCourseId) {
      setStudents([]);
      setSelectedStudentEmails(new Set());
      return;
    }
    fetchStudents(selectedCourseId);
  }, [selectedCourseId]);

  async function fetchTopics() {
    try {
      const res = await fetch('/api/flashcards/topics');
      const data = await res.json();
      if (data.topics) {
        setTopics(data.topics);
      }
    } catch (err) {
      console.warn('Failed to fetch topics:', err);
    }
  }

  async function fetchWords() {
    setLoadingWords(true);
    try {
      const res = await fetch('/api/flashcards/words');
      const data = await res.json();
      if (data.words) {
        setAllDictionaryWords(data.words);
      }
    } catch (err) {
      console.warn('Failed to fetch words:', err);
    } finally {
      setLoadingWords(false);
    }
  }

  async function fetchCourses() {
    try {
      const res = await fetch('/api/classroom/courses');
      const data = await res.json();
      const list = data.courses || [];
      setCourses(list);
      if (list.length > 0 && !selectedCourseId && !initialCourseId) {
        setSelectedCourseId(list[0].id);
      }
    } catch (err) {
      console.warn('Failed to fetch courses:', err);
    }
  }

  async function fetchStudents(courseId: string) {
    setLoadingStudents(true);
    try {
      const res = await fetch(`/api/classroom/courses/${courseId}/students`);
      const data = await res.json();
      const list = data.students || [];
      setStudents(list);

      // Mặc định tất cả học sinh trong lớp là BẬT
      const allKeys = new Set<string>();
      list.forEach((s: any, idx: number) => {
        const key = s.profile?.emailAddress || s.email || s.userId || `std_${idx}`;
        if (key) allKeys.add(key);
      });
      setSelectedStudentEmails(allKeys);
    } catch (err) {
      console.warn('Failed to fetch students:', err);
    } finally {
      setLoadingStudents(false);
    }
  }

  function handleToggleStudent(studentKey: string) {
    setSelectedStudentEmails((prev) => {
      const next = new Set(prev);
      if (next.has(studentKey)) {
        next.delete(studentKey);
      } else {
        next.add(studentKey);
      }
      return next;
    });
  }

  function handleToggleAllStudents(selectAll: boolean) {
    if (selectAll) {
      const allKeys = new Set<string>();
      students.forEach((s, idx) => {
        const key = s.profile?.emailAddress || s.email || s.userId || `std_${idx}`;
        if (key) allKeys.add(key);
      });
      setSelectedStudentEmails(allKeys);
    } else {
      setSelectedStudentEmails(new Set());
    }
  }

  // Toggle single individual word
  function handleToggleWord(wordId: string) {
    setSelectedWordIds((prev) => {
      const next = new Set(prev);
      if (next.has(wordId)) {
        next.delete(wordId);
      } else {
        next.add(wordId);
      }
      return next;
    });
  }

  // Helper to collect all child topic IDs recursively
  function getDescendantTopicIds(targetTopicId: string): string[] {
    const ids = [targetTopicId];
    function collect(pid: string) {
      const children = topics.filter((t) => t.parent_id === pid);
      for (const c of children) {
        ids.push(c.id);
        collect(c.id);
      }
    }
    collect(targetTopicId);
    return ids;
  }

  // Filtered words based on Topic, Level, Search Query, and "Show Only Selected"
  const filteredWords = useMemo(() => {
    let list = allDictionaryWords;

    if (showOnlySelected) {
      return list.filter((w) => selectedWordIds.has(w.id));
    }

    if (filterTopicId !== 'ALL') {
      const descendantIds = getDescendantTopicIds(filterTopicId);
      list = list.filter((w) => descendantIds.includes(w.topic_id));
    }

    if (filterLevel !== 'ALL') {
      list = list.filter((w) => w.level === filterLevel);
    }

    if (wordSearchQuery.trim()) {
      const q = wordSearchQuery.toLowerCase();
      list = list.filter(
        (w) =>
          w.term.toLowerCase().includes(q) ||
          w.meaning.toLowerCase().includes(q) ||
          (w.example && w.example.toLowerCase().includes(q))
      );
    }

    return list;
  }, [allDictionaryWords, filterTopicId, filterLevel, wordSearchQuery, showOnlySelected, selectedWordIds, topics]);

  // Select all words currently shown in filtered list
  function handleSelectAllFilteredWords() {
    setSelectedWordIds((prev) => {
      const next = new Set(prev);
      filteredWords.forEach((w) => next.add(w.id));
      return next;
    });
  }

  // Deselect all words currently shown in filtered list
  function handleDeselectFilteredWords() {
    setSelectedWordIds((prev) => {
      const next = new Set(prev);
      filteredWords.forEach((w) => next.delete(w.id));
      return next;
    });
  }

  // Clear all selected words
  function handleClearAllSelectedWords() {
    setSelectedWordIds(new Set());
  }

  async function handleAssign() {
    if (selectedWordIds.size === 0) {
      showSnackbar(
        lang === 'vi' ? 'Vui lòng chọn ít nhất 1 từ vựng lẻ để giao' : 'Please select at least 1 word to assign',
        'error'
      );
      return;
    }

    if (!selectedCourseId) {
      showSnackbar(
        lang === 'vi' ? 'Vui lòng chọn lớp học' : 'Please select class',
        'error'
      );
      return;
    }

    if (selectedStudentEmails.size === 0) {
      showSnackbar(
        lang === 'vi' ? 'Vui lòng chọn ít nhất 1 học sinh nhận từ vựng' : 'Please select at least 1 student',
        'error'
      );
      return;
    }

    const targetStudents = students
      .filter((s, idx) => {
        const key = s.profile?.emailAddress || s.email || s.userId || `std_${idx}`;
        return selectedStudentEmails.has(key);
      })
      .map((s, idx) => {
        const email = s.profile?.emailAddress || s.email || '';
        const name = s.profile?.name?.fullName || s.name || email || `Học sinh ${idx + 1}`;
        return {
          id: s.userId || s.profile?.id || email || `std_${idx}`,
          name,
          email,
        };
      });

    setSubmitting(true);
    onClose();

    try {
      const res = await fetch('/api/flashcards/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wordIds: Array.from(selectedWordIds),
          classId: selectedCourseId,
          activityId: activityId || undefined,
          students: targetStudents,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        showSnackbar(data.error || 'Giao bài thất bại', 'error');
      } else {
        showSnackbar(
          data.message ||
            (lang === 'vi'
              ? `Đã giao thành công ${selectedWordIds.size} từ vựng cho ${targetStudents.length} học sinh!`
              : `Assigned ${selectedWordIds.size} words successfully!`),
          'success'
        );
        if (onSuccess) onSuccess();
      }
    } catch (err: any) {
      showSnackbar(err.message || 'Lỗi khi giao từ vựng', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 border-b border-[var(--app-border)] flex items-center justify-between">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">style</span>
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-lg text-[var(--app-title)] truncate">
                {lang === 'vi' ? 'Giao từ vựng Flashcards' : 'Assign Flashcards'}
              </h3>
              <p className="text-xs font-bold text-[var(--app-text-primary)]">
                {lang === 'vi' ? `Đã chọn ${selectedWordIds.size} từ vựng lẻ` : `Selected ${selectedWordIds.size} words`}
              </p>
            </div>
          </div>
          <MdIconButton onClick={onClose}>
            <span className="material-symbols-outlined text-xl">close</span>
          </MdIconButton>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 space-y-5 overflow-y-auto flex-1">
          {/* 1. Class Selector (Hidden or disabled if initialCourseId is set) */}
          {!initialCourseId && (
            <MdFilledSelect
              label={lang === 'vi' ? 'Lớp học' : 'Class'}
              value={selectedCourseId}
              onChange={(e: any) => setSelectedCourseId(e.target.value)}
              style={{ width: '100%' }}
            >
              {courses.map((c) => (
                <MdSelectOption key={c.id} value={c.id}>
                  <div slot="headline">
                    {c.name} {c.section ? `(${c.section})` : ''}
                  </div>
                </MdSelectOption>
              ))}
            </MdFilledSelect>
          )}

          {/* 2. Unified Filter Bar for Picking Individual Words */}
          <div className="space-y-3 p-4 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <MdFilledSelect
                label={lang === 'vi' ? 'Lọc theo chủ đề' : 'Filter by topic'}
                value={filterTopicId}
                onChange={(e: any) => setFilterTopicId(e.target.value)}
                style={{ width: '100%' }}
              >
                <MdSelectOption value="ALL">
                  <div slot="headline">-- {lang === 'vi' ? 'Tất cả chủ đề' : 'All Topics'} --</div>
                </MdSelectOption>
                {topics.map((t) => (
                  <MdSelectOption key={t.id} value={t.id}>
                    <div slot="headline">{t.name}</div>
                  </MdSelectOption>
                ))}
              </MdFilledSelect>

              <MdFilledSelect
                label={lang === 'vi' ? 'Cấp độ' : 'Level'}
                value={filterLevel}
                onChange={(e: any) => setFilterLevel(e.target.value)}
                style={{ width: '100%' }}
              >
                <MdSelectOption value="ALL">
                  <div slot="headline">-- {lang === 'vi' ? 'Tất cả cấp độ' : 'All Levels'} --</div>
                </MdSelectOption>
                {FLASHCARD_LEVELS.map((lvl) => (
                  <MdSelectOption key={lvl} value={lvl}>
                    <div slot="headline">Level {lvl}</div>
                  </MdSelectOption>
                ))}
              </MdFilledSelect>
            </div>

            <MdFilledTextField
              label={lang === 'vi' ? 'Tìm từ vựng hoặc nghĩa tiếng Việt / Anh...' : 'Search word or meaning...'}
              value={wordSearchQuery}
              onInput={(e: any) => setWordSearchQuery(e.target.value)}
              style={{ width: '100%' }}
            >
              <span className="material-symbols-outlined" slot="leading-icon">
                search
              </span>
            </MdFilledTextField>
          </div>

          {/* 3. Word List Header & Batch Actions */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-[var(--app-text-primary)]">
                  {lang === 'vi' ? 'Chọn từ vựng lẻ' : 'Pick Words'}:{' '}
                  <span className="text-[var(--app-title)]">{selectedWordIds.size}</span> / {allDictionaryWords.length}{' '}
                  {lang === 'vi' ? 'từ đã chọn' : 'selected'}
                </span>

                {selectedWordIds.size > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowOnlySelected((prev) => !prev)}
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border transition-colors ${
                      showOnlySelected
                        ? 'bg-[var(--app-title)] text-[var(--md-sys-color-on-primary)] border-[var(--app-title)]'
                        : 'bg-[var(--app-card-bg)] text-[var(--app-text-primary)] border-[var(--app-border)] hover:border-[var(--app-title)]'
                    }`}
                  >
                    {showOnlySelected
                      ? lang === 'vi' ? 'Hiện tất cả' : 'Show all'
                      : lang === 'vi' ? 'Chỉ xem đã chọn' : 'Show selected'}
                  </button>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <MdOutlinedButton onClick={handleSelectAllFilteredWords} style={{ height: '30px' }}>
                  <span>
                    {lang === 'vi'
                      ? `Chọn tất cả (${filteredWords.length})`
                      : `Select all (${filteredWords.length})`}
                  </span>
                </MdOutlinedButton>
                {selectedWordIds.size > 0 && (
                  <MdOutlinedButton onClick={handleClearAllSelectedWords} style={{ height: '30px' }}>
                    <span>{lang === 'vi' ? 'Bỏ chọn' : 'Clear'}</span>
                  </MdOutlinedButton>
                )}
              </div>
            </div>

            {/* Word Items Grid / Scrollable List */}
            {loadingWords ? (
              <div className="py-8 text-center text-xs font-bold text-[var(--app-text-primary)]">
                {lang === 'vi' ? 'Đang tải danh sách từ vựng...' : 'Loading words...'}
              </div>
            ) : filteredWords.length === 0 ? (
              <div className="py-8 text-center text-xs font-bold text-[var(--app-text-primary)] border border-dashed border-[var(--app-border)] rounded-2xl p-4">
                {lang === 'vi'
                  ? 'Không tìm thấy từ vựng nào phù hợp với bộ lọc.'
                  : 'No vocabulary words match the current filter.'}
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {filteredWords.map((word) => {
                  const isChecked = selectedWordIds.has(word.id);
                  return (
                    <div
                      key={word.id}
                      role="checkbox"
                      aria-checked={isChecked}
                      onClick={() => handleToggleWord(word.id)}
                      className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer select-none transition-all ${
                        isChecked
                          ? 'bg-[var(--md-sys-color-surface-container)] border-[var(--app-title)] ring-2 ring-[var(--app-title)]/20 shadow-xs'
                          : 'bg-[var(--app-card-bg)] border-[var(--app-border)] hover:border-[var(--app-title)]/60'
                      }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0 flex-1 mr-3">
                        {/* High-visibility MD3 Checkbox indicator with instant visual tick */}
                        <div
                          className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${
                            isChecked
                              ? 'bg-[var(--app-title)] border-[var(--app-title)] text-[var(--md-sys-color-on-primary)] shadow-xs scale-105'
                              : 'bg-[var(--app-card-bg)] border-[var(--app-border)] hover:border-[var(--app-title)]'
                          }`}
                        >
                          {isChecked && (
                            <span className="material-symbols-outlined text-sm font-black leading-none text-[var(--md-sys-color-on-primary)] select-none">
                              check
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-sm text-[var(--app-title)] truncate">
                              {word.term}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)]">
                              {word.level}
                            </span>
                            {word.topic_name && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-primary)] truncate max-w-[130px]">
                                {word.topic_name}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-[var(--app-text-primary)] truncate mt-0.5">
                            {word.meaning}
                          </p>
                          {word.example && (
                            <p className="text-[11px] font-semibold text-[var(--app-text-primary)] italic truncate mt-0.5">
                              &ldquo;{word.example}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 4. Student List with Switches - Mặc định bật tất cả, có thể tắt */}
          <div className="pt-3 border-t border-[var(--app-border)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--app-text-primary)]">
                {lang === 'vi' ? 'Học sinh nhận bài' : 'Assigned Students'} (
                <span className="text-[var(--app-title)]">{selectedStudentEmails.size}</span>/{students.length})
              </span>
              <div className="flex items-center space-x-2">
                <MdOutlinedButton onClick={() => handleToggleAllStudents(true)} style={{ height: '28px' }}>
                  <span>{lang === 'vi' ? 'Chọn tất cả' : 'Select All'}</span>
                </MdOutlinedButton>
                <MdOutlinedButton onClick={() => handleToggleAllStudents(false)} style={{ height: '28px' }}>
                  <span>{lang === 'vi' ? 'Bỏ chọn' : 'Deselect All'}</span>
                </MdOutlinedButton>
              </div>
            </div>

            {loadingStudents ? (
              <div className="py-6 text-center text-xs font-bold text-[var(--app-text-primary)]">
                {lang === 'vi' ? 'Đang tải danh sách học sinh...' : 'Loading students...'}
              </div>
            ) : students.length === 0 ? (
              <div className="py-6 text-center text-xs font-bold text-[var(--app-text-primary)]">
                {lang === 'vi' ? 'Không có học sinh trong lớp này' : 'No students in this class'}
              </div>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {students.map((student, idx) => {
                  const email = student.profile?.emailAddress || student.email || '';
                  const name =
                    student.profile?.name?.fullName ||
                    student.name ||
                    email ||
                    (student.userId ? `Học sinh (${student.userId.slice(-4)})` : `Học sinh ${idx + 1}`);
                  const picture = student.profile?.photoUrl || student.picture;
                  const studentKey = email || student.userId || `std_${idx}`;
                  const isSelected = selectedStudentEmails.has(studentKey);
                  const initialChar = (name ? name.charAt(0) : 'H').toUpperCase();

                  return (
                    <div
                      key={student.userId || email || `std-${idx}`}
                      className={`flex items-center justify-between p-2.5 rounded-2xl border transition-all ${
                        isSelected
                          ? 'bg-[var(--md-sys-color-surface-container)] border-[var(--app-border)]'
                          : 'bg-transparent border-[var(--app-border)]/50 opacity-60'
                      }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0 flex-1 mr-3">
                        {picture ? (
                          <img
                            src={picture}
                            alt={name}
                            className="w-8 h-8 rounded-full object-cover shrink-0"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)] flex items-center justify-center font-bold text-xs shrink-0">
                            {initialChar}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[var(--app-text-primary)] truncate">
                            {name}
                          </p>
                          {email ? (
                            <p className="text-[11px] font-semibold text-[var(--app-text-primary)] truncate">
                              {email}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      {/* MD3 Switch: Mặc định bật, có thể tắt nếu muốn */}
                      <MdSwitch
                        selected={isSelected}
                        onChange={() => handleToggleStudent(studentKey)}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] flex items-center justify-between">
          <span className="text-xs font-bold text-[var(--app-text-primary)]">
            {lang === 'vi'
              ? `Giao ${selectedWordIds.size} từ cho ${selectedStudentEmails.size} học sinh`
              : `Assign ${selectedWordIds.size} words to ${selectedStudentEmails.size} students`}
          </span>

          <div className="flex items-center space-x-3">
            <MdOutlinedButton onClick={onClose}>
              {lang === 'vi' ? 'Hủy' : 'Cancel'}
            </MdOutlinedButton>
            <MdFilledButton
              onClick={handleAssign}
              disabled={submitting || selectedStudentEmails.size === 0 || selectedWordIds.size === 0}
            >
              <span className="material-symbols-outlined text-base" slot="icon">
                send
              </span>
              <span>
                {submitting
                  ? lang === 'vi' ? 'Đang giao...' : 'Assigning...'
                  : lang === 'vi' ? 'Xác nhận giao' : 'Confirm Assign'}
              </span>
            </MdFilledButton>
          </div>
        </div>
      </div>
    </div>
  );
}
