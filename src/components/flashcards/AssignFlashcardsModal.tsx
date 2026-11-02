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
} from '@/components/md3';
import {
  FlashcardTopic,
  FlashcardWord,
  FLASHCARD_LEVELS,
} from '@/types/flashcards';

function stripHtml(html?: string | null): string {
  if (!html) return '';
  return html.replace(/<[^>]*>?/gm, '').replace(/&nbsp;/g, ' ').trim();
}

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

  // Mode: 'topic' (Giao theo chủ đề) or 'individual' (Giao từ vựng lẻ)
  const [assignMode, setAssignMode] = useState<'topic' | 'individual'>(
    initialWordIds.length > 0 ? 'individual' : 'topic'
  );

  const [topics, setTopics] = useState<FlashcardTopic[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId || '');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(initialTopicId || '');

  // Dictionary words & filters (for Individual mode)
  const [allDictionaryWords, setAllDictionaryWords] = useState<FlashcardWord[]>([]);
  const [loadingWords, setLoadingWords] = useState(false);
  const [filterTopicId, setFilterTopicId] = useState<string>('ALL');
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
      setSelectedTopicId(initialTopicId);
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
      setAssignMode('individual');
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
        if (!selectedTopicId && data.topics.length > 0 && !initialTopicId) {
          setSelectedTopicId(data.topics[0].id);
        }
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

  // Words that belong to the currently selected topic in "Topic Mode"
  const topicWords = useMemo(() => {
    if (!selectedTopicId) return [];
    const descendantIds = getDescendantTopicIds(selectedTopicId);
    return allDictionaryWords.filter((w) => descendantIds.includes(w.topic_id));
  }, [allDictionaryWords, selectedTopicId, topics]);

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

  // Filtered words based on Topic, Level, Search Query, and "Show Only Selected" (Individual Mode)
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
          stripHtml(w.term).toLowerCase().includes(q) ||
          stripHtml(w.meaning).toLowerCase().includes(q) ||
          (w.example && stripHtml(w.example).toLowerCase().includes(q))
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

  // Clear all selected words
  function handleClearAllSelectedWords() {
    setSelectedWordIds(new Set());
  }

  async function handleAssign() {
    if (!selectedCourseId) {
      showSnackbar(lang === 'vi' ? 'Vui lòng chọn lớp học' : 'Please select class', 'error');
      return;
    }

    if (selectedStudentEmails.size === 0) {
      showSnackbar(lang === 'vi' ? 'Vui lòng chọn ít nhất 1 học sinh nhận từ vựng' : 'Please select at least 1 student', 'error');
      return;
    }

    // Determine target words based on active mode
    let targetWordIds: string[] = [];
    let targetTopicId: string | undefined = undefined;

    if (assignMode === 'topic') {
      if (!selectedTopicId) {
        showSnackbar(lang === 'vi' ? 'Vui lòng chọn một chủ đề' : 'Please select a topic', 'error');
        return;
      }
      if (topicWords.length === 0) {
        showSnackbar(lang === 'vi' ? 'Chủ đề này chưa có từ vựng nào trong từ điển' : 'This topic has no words in dictionary', 'error');
        return;
      }
      targetTopicId = selectedTopicId;
      targetWordIds = topicWords.map((w) => w.id);
    } else {
      if (selectedWordIds.size === 0) {
        showSnackbar(lang === 'vi' ? 'Vui lòng tick chọn ít nhất 1 từ vựng lẻ để giao' : 'Please select at least 1 word', 'error');
        return;
      }
      targetWordIds = Array.from(selectedWordIds);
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
          topicId: targetTopicId,
          wordIds: targetWordIds,
          classId: selectedCourseId,
          activityId: activityId || undefined,
          students: targetStudents,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        showSnackbar(data.error || 'Giao bài thất bại', 'error');
      } else {
        const successMsg =
          assignMode === 'topic'
            ? lang === 'vi'
              ? `Đã giao thành công chủ đề (${targetWordIds.length} từ vựng) cho ${targetStudents.length} học sinh!`
              : `Assigned topic (${targetWordIds.length} words) to ${targetStudents.length} students!`
            : lang === 'vi'
            ? `Đã giao thành công ${targetWordIds.length} từ vựng lẻ cho ${targetStudents.length} học sinh!`
            : `Assigned ${targetWordIds.length} individual words to ${targetStudents.length} students!`;

        showSnackbar(data.message || successMsg, 'success');
        if (onSuccess) onSuccess();
      }
    } catch (err: any) {
      showSnackbar(err.message || 'Lỗi khi giao từ vựng', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (!isOpen) return null;

  const currentTopicName = topics.find((t) => t.id === selectedTopicId)?.name || 'Chủ đề';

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
                {assignMode === 'topic'
                  ? lang === 'vi'
                    ? `Chế độ: Giao theo chủ đề (${topicWords.length} từ vựng)`
                    : `Mode: Assign by Topic (${topicWords.length} words)`
                  : lang === 'vi'
                  ? `Chế độ: Giao từ lẻ (${selectedWordIds.size} từ đã chọn)`
                  : `Mode: Pick Words (${selectedWordIds.size} selected)`}
              </p>
            </div>
          </div>

          <MdIconButton onClick={onClose}>
            <span className="material-symbols-outlined">close</span>
          </MdIconButton>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {/* Mode Switcher: Giao theo chủ đề vs Giao từ lẻ */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
            <button
              type="button"
              onClick={() => setAssignMode('topic')}
              className={`flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl transition-all text-xs font-bold ${
                assignMode === 'topic'
                  ? 'bg-[var(--app-card-bg)] text-[var(--app-title)] shadow-xs border border-[var(--app-border)]'
                  : 'text-[var(--app-text-secondary)] hover:text-[var(--app-text-primary)]'
              }`}
            >
              <span className="material-symbols-outlined text-base">folder_open</span>
              <span>{lang === 'vi' ? 'Giao theo chủ đề' : 'Assign by Topic'}</span>
            </button>

            <button
              type="button"
              onClick={() => setAssignMode('individual')}
              className={`flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl transition-all text-xs font-bold ${
                assignMode === 'individual'
                  ? 'bg-[var(--app-card-bg)] text-[var(--app-title)] shadow-xs border border-[var(--app-border)]'
                  : 'text-[var(--app-text-secondary)] hover:text-[var(--app-text-primary)]'
              }`}
            >
              <span className="material-symbols-outlined text-base">checklist</span>
              <span>{lang === 'vi' ? 'Giao từ vựng lẻ' : 'Pick Words'}</span>
              {selectedWordIds.size > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--app-primary)] text-white dark:text-black">
                  {selectedWordIds.size}
                </span>
              )}
            </button>
          </div>

          {/* 1. Select Target Class (Course) */}
          {!initialCourseId && (
            <MdFilledSelect
              label={lang === 'vi' ? 'Lớp học nhận từ vựng' : 'Target Class'}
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

          {/* MODE 1: GIAO THEO CHỦ ĐỀ (TOPIC MODE) */}
          {assignMode === 'topic' && (
            <div className="space-y-3 p-4 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] border border-[var(--app-border)]">
              <MdFilledSelect
                label={lang === 'vi' ? 'Chọn chủ đề từ vựng cần giao' : 'Select Vocabulary Topic'}
                value={selectedTopicId}
                onChange={(e: any) => setSelectedTopicId(e.target.value)}
                style={{ width: '100%' }}
              >
                {topics.map((t) => (
                  <MdSelectOption key={t.id} value={t.id}>
                    <div slot="headline">{t.name}</div>
                  </MdSelectOption>
                ))}
              </MdFilledSelect>

              {/* Topic Preview & Summary */}
              <div className="pt-2 flex items-center justify-between text-xs font-bold text-[var(--app-text-primary)]">
                <span>
                  {lang === 'vi' ? 'Từ vựng trong chủ đề này' : 'Words in this topic'}:{' '}
                  <span className="text-[var(--app-title)]">{topicWords.length}</span>{' '}
                  {lang === 'vi' ? 'từ (gồm cả chủ đề con)' : 'words'}
                </span>
              </div>

              {/* Scrollable list of words in this topic */}
              {topicWords.length === 0 ? (
                <div className="py-6 text-center text-xs font-bold text-[var(--app-text-primary)] border border-dashed border-[var(--app-border)] rounded-2xl p-4">
                  {lang === 'vi' ? 'Chủ đề này hiện chưa có từ vựng nào trong từ điển.' : 'No vocabulary words in this topic.'}
                </div>
              ) : (
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {topicWords.map((word) => (
                    <div
                      key={word.id}
                      className="p-3 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] flex items-center justify-between"
                    >
                      <div className="min-w-0 flex-1 mr-2">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-sm text-[var(--app-title)] truncate">
                            {stripHtml(word.term)}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)]">
                            {word.level}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-[var(--app-text-primary)] truncate mt-0.5">
                          {stripHtml(word.meaning)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MODE 2: GIAO TỪ VỰNG LẺ (INDIVIDUAL PICKER MODE) */}
          {assignMode === 'individual' && (
            <div className="space-y-3">
              {/* Filter Bar */}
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

              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold text-[var(--app-text-primary)]">
                    {lang === 'vi' ? 'Từ vựng lẻ đã chọn' : 'Selected'}:{' '}
                    <span className="text-[var(--app-title)]">{selectedWordIds.size}</span> / {allDictionaryWords.length}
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

              {/* Word List with Checkboxes */}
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
                                {stripHtml(word.term)}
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
                              {stripHtml(word.meaning)}
                            </p>
                            {word.example && (
                              <p className="text-[11px] font-semibold text-[var(--app-text-primary)] italic truncate mt-0.5">
                                &ldquo;{stripHtml(word.example)}&rdquo;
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
          )}

          {/* Student List with Switches - Mặc định bật tất cả, có thể tắt */}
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
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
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
                            <p className="text-[11px] font-medium text-[var(--app-text-primary)] truncate">
                              {email}
                            </p>
                          ) : null}
                        </div>
                      </div>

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
        <div className="p-4 border-t border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] flex items-center justify-end space-x-3">
          <MdOutlinedButton onClick={onClose}>
            {lang === 'vi' ? 'Hủy' : 'Cancel'}
          </MdOutlinedButton>
          <MdFilledButton
            onClick={handleAssign}
            disabled={
              submitting ||
              selectedStudentEmails.size === 0 ||
              (assignMode === 'topic' && (!selectedTopicId || topicWords.length === 0)) ||
              (assignMode === 'individual' && selectedWordIds.size === 0)
            }
          >
            <span className="material-symbols-outlined text-base" slot="icon">
              send
            </span>
            <span>
              {assignMode === 'topic'
                ? lang === 'vi'
                  ? `Giao cả chủ đề (${topicWords.length} từ)`
                  : `Assign Topic (${topicWords.length} words)`
                : lang === 'vi'
                ? `Giao ${selectedWordIds.size} từ lẻ`
                : `Assign ${selectedWordIds.size} words`}
            </span>
          </MdFilledButton>
        </div>
      </div>
    </div>
  );
}
