'use client';

import React, { useState, useEffect } from 'react';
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
  MdTabs,
  MdPrimaryTab,
} from '@/components/md3';
import { FlashcardTopic, FlashcardWord } from '@/types/flashcards';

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
  const [selectedTopicId, setSelectedTopicId] = useState<string>(initialTopicId || '');

  // Words picking state
  const [assignMode, setAssignMode] = useState<'topic' | 'search'>(
    initialWordIds.length > 0 ? 'search' : 'topic'
  );
  const [allDictionaryWords, setAllDictionaryWords] = useState<FlashcardWord[]>([]);
  const [wordSearchQuery, setWordSearchQuery] = useState('');
  const [selectedWordIds, setSelectedWordIds] = useState<Set<string>>(new Set(initialWordIds));
  const [selectedWordTermsMap, setSelectedWordTermsMap] = useState<Map<string, string>>(new Map());

  // Students state
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudentEmails, setSelectedStudentEmails] = useState<Set<string>>(new Set());
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialTopicId) {
      setSelectedTopicId(initialTopicId);
      setAssignMode('topic');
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
      setAssignMode('search');
      const map = new Map<string, string>();
      initialWordIds.forEach((id, idx) => {
        map.set(id, initialWordTerms[idx] || id);
      });
      setSelectedWordTermsMap(map);
    }
  }, [initialWordIds, initialWordTerms]);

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
    try {
      const res = await fetch('/api/flashcards/words');
      const data = await res.json();
      if (data.words) {
        setAllDictionaryWords(data.words);
        const map = new Map<string, string>();
        data.words.forEach((w: FlashcardWord) => {
          map.set(w.id, w.term);
        });
        setSelectedWordTermsMap(map);
      }
    } catch (err) {
      console.warn('Failed to fetch words:', err);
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

  function handleToggleWordSelection(wordId: string) {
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

  // Filtered words for search mode
  const filteredWords = allDictionaryWords.filter((w) => {
    if (!wordSearchQuery.trim()) return true;
    const q = wordSearchQuery.toLowerCase();
    return (
      w.term.toLowerCase().includes(q) ||
      w.meaning.toLowerCase().includes(q) ||
      (w.example && w.example.toLowerCase().includes(q))
    );
  });

  async function handleAssign() {
    const isTopicMode = assignMode === 'topic';

    if (isTopicMode && !selectedTopicId) {
      showSnackbar(
        lang === 'vi' ? 'Vui lòng chọn một chủ đề để giao' : 'Please select a topic to assign',
        'error'
      );
      return;
    }

    if (!isTopicMode && selectedWordIds.size === 0) {
      showSnackbar(
        lang === 'vi' ? 'Vui lòng chọn ít nhất 1 từ vựng để giao' : 'Please select at least 1 word',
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
        lang === 'vi' ? 'Vui lòng chọn ít nhất 1 học sinh' : 'Please select at least 1 student',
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
          topicId: isTopicMode ? selectedTopicId : undefined,
          wordIds: !isTopicMode ? Array.from(selectedWordIds) : undefined,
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
          data.message || (lang === 'vi' ? 'Giao từ vựng thành công!' : 'Assigned flashcards successfully!'),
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-xl bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 border-b border-[var(--app-border)] flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)] flex items-center justify-center">
              <span className="material-symbols-outlined text-2xl">send</span>
            </div>
            <div>
              <h3 className="font-bold text-lg text-[var(--app-title)]">
                {lang === 'vi' ? 'Giao từ vựng Flashcards' : 'Assign Flashcards'}
              </h3>
            </div>
          </div>
          <MdIconButton onClick={onClose}>
            <span className="material-symbols-outlined text-xl">close</span>
          </MdIconButton>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Class Selector (MD3 MdFilledSelect) */}
          <MdFilledSelect
            label={lang === 'vi' ? 'Lớp học' : 'Class'}
            value={selectedCourseId}
            onChange={(e: any) => setSelectedCourseId(e.target.value)}
            disabled={Boolean(initialCourseId)}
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

          {/* Mode Tabs: Giao theo chủ đề HOẶC Tìm kiếm từ vựng */}
          <div className="border-b border-[var(--app-border)]">
            <MdTabs
              activeTabIndex={assignMode === 'topic' ? 0 : 1}
              onChange={(e: any) => {
                if (e.target.activeTabIndex === 0) setAssignMode('topic');
                else setAssignMode('search');
              }}
            >
              <MdPrimaryTab onClick={() => setAssignMode('topic')}>
                <span className="material-symbols-outlined" slot="icon">
                  folder
                </span>
                {lang === 'vi' ? 'Theo chủ đề' : 'By Topic'}
              </MdPrimaryTab>
              <MdPrimaryTab onClick={() => setAssignMode('search')}>
                <span className="material-symbols-outlined" slot="icon">
                  search
                </span>
                {lang === 'vi' ? 'Tìm từ vựng' : 'Search Words'} ({selectedWordIds.size})
              </MdPrimaryTab>
            </MdTabs>
          </div>

          {/* TAB 0: THEO CHỦ ĐỀ */}
          {assignMode === 'topic' && (
            <div className="space-y-2">
              <MdFilledSelect
                label={lang === 'vi' ? 'Chọn chủ đề bài học *' : 'Lesson Topic *'}
                value={selectedTopicId}
                onChange={(e: any) => setSelectedTopicId(e.target.value)}
                style={{ width: '100%' }}
              >
                <MdSelectOption value="">
                  <div slot="headline">-- {lang === 'vi' ? 'Chọn chủ đề' : 'Select Topic'} --</div>
                </MdSelectOption>
                {topics.map((t) => (
                  <MdSelectOption key={t.id} value={t.id}>
                    <div slot="headline">{t.name}</div>
                  </MdSelectOption>
                ))}
              </MdFilledSelect>
            </div>
          )}

          {/* TAB 1: TÌM KIẾM TỪ VỰNG */}
          {assignMode === 'search' && (
            <div className="space-y-3">
              <MdFilledTextField
                label={lang === 'vi' ? 'Tìm kiếm từ vựng hoặc nghĩa...' : 'Search word or meaning...'}
                value={wordSearchQuery}
                onInput={(e: any) => setWordSearchQuery(e.target.value)}
                style={{ width: '100%' }}
              />

              <div className="flex items-center justify-between text-xs font-bold text-[var(--app-text-primary)]">
                <span>
                  {lang === 'vi' ? 'Đã chọn' : 'Selected'}: {selectedWordIds.size} {lang === 'vi' ? 'từ' : 'words'}
                </span>
                {selectedWordIds.size > 0 && (
                  <MdOutlinedButton onClick={() => setSelectedWordIds(new Set())} style={{ height: '28px' }}>
                    <span>{lang === 'vi' ? 'Bỏ chọn tất cả' : 'Clear all'}</span>
                  </MdOutlinedButton>
                )}
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {filteredWords.length === 0 ? (
                  <div className="py-6 text-center text-xs font-bold text-[var(--app-text-primary)]">
                    {lang === 'vi' ? 'Không tìm thấy từ vựng nào' : 'No words found'}
                  </div>
                ) : (
                  filteredWords.map((word) => {
                    const isChecked = selectedWordIds.has(word.id);
                    return (
                      <div
                        key={word.id}
                        onClick={() => handleToggleWordSelection(word.id)}
                        className={`flex items-center justify-between p-2.5 rounded-2xl border cursor-pointer transition-all ${
                          isChecked
                            ? 'bg-[var(--md-sys-color-surface-container)] border-[var(--app-border)]'
                            : 'bg-transparent border-[var(--app-border)]/50'
                        }`}
                      >
                        <div className="flex items-center space-x-3 min-w-0 flex-1 mr-2">
                          <MdCheckbox
                            checked={isChecked}
                            onChange={() => handleToggleWordSelection(word.id)}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-xs text-[var(--app-title)] truncate">
                                {word.term}
                              </span>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)]">
                                {word.level}
                              </span>
                            </div>
                            <p className="text-[11px] font-medium text-[var(--app-text-primary)] truncate">
                              {word.meaning}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Student List with Switches - Mặc định là bật, có thể tắt */}
          <div className="pt-2 border-t border-[var(--app-border)]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[var(--app-text-primary)]">
                {lang === 'vi' ? 'Học sinh nhận từ vựng' : 'Assigned Students'} (
                {selectedStudentEmails.size}/{students.length})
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
        <div className="p-4 border-t border-[var(--app-border)] bg-[var(--md-sys-color-surface-container-low)] flex items-center justify-end space-x-3">
          <MdOutlinedButton onClick={onClose}>
            {lang === 'vi' ? 'Hủy' : 'Cancel'}
          </MdOutlinedButton>
          <MdFilledButton
            onClick={handleAssign}
            disabled={
              submitting ||
              selectedStudentEmails.size === 0 ||
              (assignMode === 'topic' && !selectedTopicId) ||
              (assignMode === 'search' && selectedWordIds.size === 0)
            }
          >
            <span className="material-symbols-outlined text-base" slot="icon">
              send
            </span>
            <span>{lang === 'vi' ? 'Xác nhận giao' : 'Confirm Assign'}</span>
          </MdFilledButton>
        </div>
      </div>
    </div>
  );
}
