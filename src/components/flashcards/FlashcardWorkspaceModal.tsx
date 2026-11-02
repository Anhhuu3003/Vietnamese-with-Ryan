'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  MdDialog,
  MdFilledButton,
  MdOutlinedButton,
  MdIconButton,
  MdTabs,
  MdPrimaryTab,
  MdChipSet,
  MdAssistChip,
} from '@/components/md3';
import FullPageLoader from '@/components/FullPageLoader';
import { useApp } from '@/context/AppContext';
import {
  FlashcardStudentNotebookItem,
  FlashcardWord,
  FlashcardReviewAction,
  LEITNER_INTERVAL_DAYS,
  calculateNextReview,
} from '@/types/flashcards';
import AssignFlashcardsModal from './AssignFlashcardsModal';

function RichTextContent({ html, className = '' }: { html?: string | null; className?: string }) {
  if (!html) return null;
  return (
    <div
      className={`prose dark:prose-invert max-w-none break-words [&>p]:my-1 [&>p:first-child]:mt-0 [&>p:last-child]:mb-0 [&_img]:max-h-56 [&_img]:mx-auto [&_img]:rounded-2xl ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export interface FlashcardWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  courseTitle: string;
  courseSection?: string | null;
  activityId: string;
  activityTitle: string;
  isStudent: boolean;
}

export default function FlashcardWorkspaceModal({
  isOpen,
  onClose,
  courseId,
  courseTitle,
  courseSection,
  activityId,
  activityTitle,
  isStudent,
}: FlashcardWorkspaceModalProps) {
  const { authStatus, lang, showSnackbar } = useApp();

  const [activeTab, setActiveTab] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [activityWords, setActivityWords] = useState<FlashcardWord[]>([]);
  const [studentProgress, setStudentProgress] = useState<any[]>([]);
  const [notebookItems, setNotebookItems] = useState<FlashcardStudentNotebookItem[]>([]);
  const [showAssignModal, setShowAssignModal] = useState(false);

  // Practice state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [playingAudioUrl, setPlayingAudioUrl] = useState<string | null>(null);
  const [swipeOffset, setSwipeOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isSwiping, setIsSwiping] = useState(false);
  const [sessionCompleted, setSessionCompleted] = useState(false);
  const [sessionReviewedCount, setSessionReviewedCount] = useState(0);

  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const studentEmail = authStatus.user?.email || '';

  const loadData = useCallback(async () => {
    if (!activityId) return;
    setLoading(true);

    try {
      const res = await fetch(
        `/api/classroom/courses/${courseId}/flashcards?activityId=${encodeURIComponent(activityId)}`
      );
      const data = await res.json();

      if (data.words) {
        setActivityWords(data.words);
      }
      if (data.studentProgress) {
        setStudentProgress(data.studentProgress);
      }

      // If student, filter notebook items for this student; if teacher/preview, generate preview items
      if (studentEmail && isStudent) {
        const nbRes = await fetch(
          `/api/flashcards/notebook?email=${encodeURIComponent(studentEmail)}&activity_id=${encodeURIComponent(
            activityId
          )}&filter=all`
        );
        const nbData = await nbRes.json();
        if (nbData.items) {
          setNotebookItems(nbData.items);
          setCurrentIndex(0);
          setIsFlipped(false);
          setSessionCompleted(nbData.items.length === 0);
        }
      } else if (!isStudent && data.words) {
        // Teacher preview deck
        const previewItems: any[] = (data.words || []).map((w: any) => ({
          id: `preview_${w.id}`,
          word_id: w.id,
          student_id: studentEmail,
          student_name: authStatus.user?.name || null,
          student_email: studentEmail,
          class_id: courseId,
          activity_id: activityId,
          box: 1,
          total_reviews: 0,
          last_reviewed_at: null,
          next_review_at: new Date().toISOString(),
          word: w,
        }));
        setNotebookItems(previewItems);
        setCurrentIndex(0);
        setIsFlipped(false);
        setSessionCompleted(previewItems.length === 0);
      }
    } catch (err: any) {
      console.warn('Failed to load flashcard activity data:', err);
    } finally {
      setLoading(false);
    }
  }, [activityId, courseId, isStudent, studentEmail, authStatus.user?.name]);

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, loadData]);

  // Audio Playback
  function playAudio(url: string | null | undefined) {
    if (!url) return;
    if (audioPlayerRef.current) {
      audioPlayerRef.current.src = url;
      audioPlayerRef.current.play().catch(console.error);
      setPlayingAudioUrl(url);
    }
  }

  // Handle Review Action (Swipe / Click)
  const handleReviewAction = useCallback(
    async (action: FlashcardReviewAction) => {
      const currentItem = notebookItems[currentIndex];
      if (!currentItem || !currentItem.word) return;

      const wordId = currentItem.word_id;
      const currentBox = currentItem.box || 1;
      const { newBox } = calculateNextReview(currentBox, action);

      setSessionReviewedCount((prev) => prev + 1);

      // Move to next card
      setIsFlipped(false);
      setSwipeOffset({ x: 0, y: 0 });

      if (currentIndex + 1 >= notebookItems.length) {
        setSessionCompleted(true);
      } else {
        setCurrentIndex((prev) => prev + 1);
      }

      // DO NOT sync review history for teachers or preview mode
      if (!isStudent || authStatus.user?.role === 'teacher') {
        return;
      }

      // Background sync for students
      try {
        await fetch('/api/flashcards/notebook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: studentEmail,
            wordId,
            action,
            activity_id: activityId,
          }),
        });
      } catch (err: any) {
        console.error('Failed to sync review:', err);
      }
    },
    [activityId, authStatus.user?.role, currentIndex, isStudent, notebookItems, studentEmail]
  );

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (sessionCompleted || notebookItems.length === 0) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleReviewAction('swipe_right');
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleReviewAction('swipe_left');
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        handleReviewAction('swipe_up');
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        handleReviewAction('swipe_down');
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, sessionCompleted, notebookItems.length, handleReviewAction]);

  // Touch handlers
  function handleTouchStart(e: React.TouchEvent | React.MouseEvent) {
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    touchStartRef.current = { x: clientX, y: clientY };
    setIsSwiping(true);
  }

  function handleTouchMove(e: React.TouchEvent | React.MouseEvent) {
    if (!touchStartRef.current || !isSwiping) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const dx = clientX - touchStartRef.current.x;
    const dy = clientY - touchStartRef.current.y;
    setSwipeOffset({ x: dx, y: dy });
  }

  function handleTouchEnd() {
    if (!touchStartRef.current) return;
    const threshold = 70;
    const { x, y } = swipeOffset;

    if (Math.abs(x) > Math.abs(y)) {
      if (x > threshold) {
        handleReviewAction('swipe_right');
      } else if (x < -threshold) {
        handleReviewAction('swipe_left');
      }
    } else {
      if (y < -threshold) {
        handleReviewAction('swipe_up');
      } else if (y > threshold) {
        handleReviewAction('swipe_down');
      }
    }

    setSwipeOffset({ x: 0, y: 0 });
    touchStartRef.current = null;
    setIsSwiping(false);
  }

  if (!isOpen) return null;

  const currentItem = notebookItems[currentIndex];
  const currentWord = currentItem?.word || activityWords[currentIndex];

  // Group student progress by student email for teachers
  const studentMap = new Map<string, { name: string; email: string; boxes: Record<number, number>; total: number }>();
  studentProgress.forEach((p) => {
    if (!studentMap.has(p.student_email)) {
      studentMap.set(p.student_email, {
        name: p.student_name || p.student_email,
        email: p.student_email,
        boxes: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        total: 0,
      });
    }
    const s = studentMap.get(p.student_email)!;
    s.total++;
    if (s.boxes[p.box] !== undefined) s.boxes[p.box]++;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-4xl bg-[var(--app-card-bg)] border border-[var(--app-border)] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Hidden Audio Element */}
        <audio
          ref={audioPlayerRef}
          onEnded={() => setPlayingAudioUrl(null)}
          onError={() => setPlayingAudioUrl(null)}
          className="hidden"
        />

        {/* Header Bar */}
        <div className="p-5 border-b border-[var(--app-border)] flex items-center justify-between">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-2xl">style</span>
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-lg text-[var(--app-title)] truncate">
                {activityTitle}
              </h2>
              <p className="text-xs font-bold text-[var(--app-text-primary)] truncate">
                {courseTitle} {courseSection ? `(${courseSection})` : ''} • {activityWords.length} {lang === 'vi' ? 'từ vựng' : 'words'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {!isStudent && (
              <MdFilledButton onClick={() => setShowAssignModal(true)}>
                <span className="material-symbols-outlined text-sm" slot="icon">send</span>
                <span>{lang === 'vi' ? 'Giao từ vựng' : 'Assign Words'}</span>
              </MdFilledButton>
            )}
            <MdIconButton onClick={onClose}>
              <span className="material-symbols-outlined text-xl">close</span>
            </MdIconButton>
          </div>
        </div>

        {/* Teacher Navigation Tabs */}
        {!isStudent && (
          <div className="px-5 pt-2 border-b border-[var(--app-border)]">
            <MdTabs
              activeTabIndex={activeTab}
              onChange={(e: any) => {
                if (typeof e.target.activeTabIndex === 'number') {
                  setActiveTab(e.target.activeTabIndex);
                }
              }}
            >
              <MdPrimaryTab onClick={() => setActiveTab(0)}>
                <span className="material-symbols-outlined" slot="icon">
                  play_lesson
                </span>
                {lang === 'vi' ? 'Luyện tập' : 'Practice'}
              </MdPrimaryTab>

              <MdPrimaryTab onClick={() => setActiveTab(1)}>
                <span className="material-symbols-outlined" slot="icon">
                  group
                </span>
                {lang === 'vi' ? 'Tiến độ học sinh' : 'Student Progress'} ({studentMap.size})
              </MdPrimaryTab>

              <MdPrimaryTab onClick={() => setActiveTab(2)}>
                <span className="material-symbols-outlined" slot="icon">
                  translate
                </span>
                {lang === 'vi' ? 'Từ vựng trong bài' : 'Activity Words'} ({activityWords.length})
              </MdPrimaryTab>
            </MdTabs>
          </div>
        )}

        {/* Body Content */}
        <div className="p-5 overflow-y-auto flex-1 flex flex-col items-center justify-center">
          {loading ? (
            <div className="py-12 text-center">
              <FullPageLoader label={lang === 'vi' ? 'Đang tải Sổ tay Flashcards...' : 'Loading Flashcards...'} />
            </div>
          ) : !isStudent && activeTab === 1 ? (
            /* TEACHER TAB 1: STUDENT PROGRESS */
            <div className="w-full space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--app-text-primary)] uppercase tracking-wider">
                  {lang === 'vi' ? 'Thống kê theo từng học sinh' : 'Progress by Student'}
                </span>
                <MdFilledButton onClick={() => setShowAssignModal(true)} style={{ height: '32px' }}>
                  <span className="material-symbols-outlined text-xs" slot="icon">add</span>
                  <span>{lang === 'vi' ? 'Giao thêm từ vựng' : 'Assign More Words'}</span>
                </MdFilledButton>
              </div>

              {studentMap.size === 0 ? (
                <div className="py-12 text-center text-sm font-bold text-[var(--app-text-primary)]">
                  {lang === 'vi' ? 'Chưa có dữ liệu học sinh' : 'No student progress recorded yet'}
                </div>
              ) : (
                <div className="space-y-3">
                  {Array.from(studentMap.values()).map((st) => (
                    <div
                      key={st.email}
                      className="p-4 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-bold text-sm text-[var(--app-text-primary)]">{st.name}</p>
                        <p className="text-xs font-semibold text-[var(--app-text-primary)]">{st.email}</p>
                      </div>

                      {/* 5 Box distribution */}
                      <div className="flex items-center space-x-1.5">
                        {[1, 2, 3, 4, 5].map((b) => (
                          <div
                            key={b}
                            className="px-2.5 py-1 rounded-xl bg-[var(--md-sys-color-surface-container)] text-center"
                          >
                            <span className="text-[10px] font-bold text-[var(--app-title)] block">
                              B{b}
                            </span>
                            <span className="text-xs font-bold text-[var(--app-text-primary)]">
                              {st.boxes[b] || 0}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : !isStudent && activeTab === 2 ? (
            /* TEACHER TAB 2: WORDS LIST IN THIS ACTIVITY */
            <div className="w-full space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--app-text-primary)] uppercase tracking-wider">
                  {lang === 'vi' ? 'Danh sách từ vựng đã giao' : 'Assigned Vocabulary'} ({activityWords.length})
                </span>
                <MdFilledButton onClick={() => setShowAssignModal(true)} style={{ height: '32px' }}>
                  <span className="material-symbols-outlined text-xs" slot="icon">add</span>
                  <span>{lang === 'vi' ? 'Giao thêm từ vựng lẻ' : 'Assign More Words'}</span>
                </MdFilledButton>
              </div>

              {activityWords.length === 0 ? (
                <div className="py-12 text-center text-sm font-bold text-[var(--app-text-primary)] border border-dashed border-[var(--app-border)] rounded-2xl p-6">
                  {lang === 'vi' ? 'Chưa có từ vựng nào trong hoạt động này' : 'No words assigned yet'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activityWords.map((w) => (
                    <div
                      key={w.id}
                      className="p-4 rounded-2xl bg-[var(--app-card-bg)] border border-[var(--app-border)] flex flex-col justify-between space-y-2"
                    >
                      <div>
                        <div className="flex items-center space-x-2 flex-wrap">
                          <span className="font-bold text-base text-[var(--app-title)] truncate">
                            <RichTextContent html={w.term} />
                          </span>
                          <MdChipSet className="flex-wrap items-center">
                            <MdAssistChip
                              className="md-chip-level pointer-events-none cursor-default select-none"
                              label={w.level || 'A1'}
                            >
                              <span className="material-symbols-outlined" slot="icon">signal_cellular_alt</span>
                            </MdAssistChip>
                            {w.topic_name && (
                              <MdAssistChip
                                className="md-chip-qtype pointer-events-none cursor-default select-none"
                                label={w.topic_name}
                              >
                                <span className="material-symbols-outlined" slot="icon">category</span>
                              </MdAssistChip>
                            )}
                          </MdChipSet>
                        </div>
                        <div className="text-xs font-bold text-[var(--app-text-primary)] mt-1">
                          <RichTextContent html={w.meaning} />
                        </div>
                        {w.example && (
                          <div className="text-[11px] font-semibold text-[var(--app-text-secondary)] italic mt-1">
                            <RichTextContent html={w.example} />
                          </div>
                        )}
                      </div>

                      {(w.audio_north_url || w.audio_central_url || w.audio_south_url) && (
                        <div className="flex items-center space-x-1.5 pt-2">
                          {w.audio_north_url && (
                            <MdOutlinedButton onClick={() => playAudio(w.audio_north_url)} style={{ height: '28px', minWidth: '55px' }}>
                              <span className="text-[10px]">Bắc</span>
                            </MdOutlinedButton>
                          )}
                          {w.audio_central_url && (
                            <MdOutlinedButton onClick={() => playAudio(w.audio_central_url)} style={{ height: '28px', minWidth: '55px' }}>
                              <span className="text-[10px]">Trung</span>
                            </MdOutlinedButton>
                          )}
                          {w.audio_south_url && (
                            <MdOutlinedButton onClick={() => playAudio(w.audio_south_url)} style={{ height: '28px', minWidth: '55px' }}>
                              <span className="text-[10px]">Nam</span>
                            </MdOutlinedButton>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* PRACTICE DECK (STUDENTS & TEACHERS PREVIEW) */
            <div className="w-full max-w-lg flex flex-col items-center space-y-4">
              {activityWords.length === 0 ? (
                <div className="w-full p-8 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-md text-center space-y-4">
                  <div className="w-16 h-16 mx-auto rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)] flex items-center justify-center">
                    <span className="material-symbols-outlined text-3xl">style</span>
                  </div>
                  <h3 className="text-xl font-bold text-[var(--app-title)]">
                    {lang === 'vi' ? 'Chưa có từ vựng nào trong hoạt động này' : 'No words in this activity'}
                  </h3>
                  <p className="text-xs font-semibold text-[var(--app-text-primary)] max-w-sm mx-auto">
                    {isStudent
                      ? (lang === 'vi' ? 'Giáo viên chưa giao từ vựng cho bạn trong hoạt động này.' : 'Teacher has not assigned words for you in this activity.')
                      : (lang === 'vi' ? 'Nhấn nút Giao từ vựng để chọn chủ đề hoặc tìm kiếm từ vựng trong cơ sở dữ liệu để giao cho học sinh.' : 'Click Assign Words to select a topic or search dictionary words for students.')}
                  </p>
                  {!isStudent && (
                    <MdFilledButton onClick={() => setShowAssignModal(true)}>
                      <span className="material-symbols-outlined text-base" slot="icon">
                        send
                      </span>
                      <span>{lang === 'vi' ? 'Giao từ vựng ngay' : 'Assign Words Now'}</span>
                    </MdFilledButton>
                  )}
                </div>
              ) : sessionCompleted ? (
                <div className="w-full p-8 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-md text-center space-y-4">
                  <div className="w-16 h-16 mx-auto rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)] flex items-center justify-center">
                    <span className="material-symbols-outlined text-3xl">celebration</span>
                  </div>
                  <h3 className="text-xl font-bold text-[var(--app-title)]">
                    {lang === 'vi' ? 'Đã hoàn thành bài ôn tập này' : 'Activity Completed'}
                  </h3>
                  <p className="text-xs font-semibold text-[var(--app-text-primary)]">
                    {lang === 'vi'
                      ? 'Bạn đã ôn tập xong tất cả các thẻ từ vựng trong hoạt động này!'
                      : 'You have completed all flashcards in this activity!'}
                  </p>
                  <MdFilledButton
                    onClick={() => {
                      setCurrentIndex(0);
                      setSessionCompleted(false);
                      setSessionReviewedCount(0);
                    }}
                  >
                    <span className="material-symbols-outlined text-base" slot="icon">
                      replay
                    </span>
                    <span>{lang === 'vi' ? 'Ôn lại từ đầu' : 'Practice Again'}</span>
                  </MdFilledButton>
                </div>
              ) : (
                <>
                  {/* Card Counter */}
                  <div className="w-full flex items-center justify-between text-xs font-bold text-[var(--app-text-secondary)] px-2">
                    <div className="flex items-center space-x-2">
                      <span>
                        {lang === 'vi' ? 'Thẻ' : 'Card'} {currentIndex + 1} /{' '}
                        {notebookItems.length || activityWords.length}
                      </span>
                      {!isStudent && (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                          <span className="material-symbols-outlined text-xs">visibility</span>
                          <span>{lang === 'vi' ? 'Xem trước' : 'Preview'}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 3D Flip Card - Responsive - Layer strictly above the 4 action buttons */}
                  <div className="relative w-full z-30 isolate">
                    <div
                      className="relative w-full min-h-[340px] sm:min-h-[380px] select-none cursor-grab active:cursor-grabbing touch-none"
                      onMouseDown={handleTouchStart}
                      onMouseMove={handleTouchMove}
                      onMouseUp={handleTouchEnd}
                      onTouchStart={handleTouchStart}
                      onTouchMove={handleTouchMove}
                      onTouchEnd={handleTouchEnd}
                      style={{
                        transform: `translate(${swipeOffset.x}px, ${swipeOffset.y}px) rotate(${swipeOffset.x * 0.06}deg)`,
                        transition: isSwiping ? 'none' : 'transform 0.25s ease-out',
                      }}
                    >
                      {/* Swipe Visual Feedback */}
                      {swipeOffset.x > 30 && (
                        <div className="absolute top-4 right-4 z-20 px-3 py-1.5 rounded-full bg-emerald-600 text-white font-bold text-xs shadow-lg uppercase tracking-wider flex items-center space-x-1">
                          <span>{lang === 'vi' ? 'Đã nhớ (+1)' : 'Remembered (+1)'}</span>
                          <span className="material-symbols-outlined text-base">arrow_forward</span>
                        </div>
                      )}
                      {swipeOffset.x < -30 && (
                        <div className="absolute top-4 left-4 z-20 px-3 py-1.5 rounded-full bg-rose-600 text-white font-bold text-xs shadow-lg uppercase tracking-wider flex items-center space-x-1">
                          <span className="material-symbols-outlined text-base">arrow_back</span>
                          <span>{lang === 'vi' ? 'Chưa nhớ (Giữ)' : 'Forgot (Keep)'}</span>
                        </div>
                      )}
                      {swipeOffset.y < -30 && (
                        <div className="absolute top-4 inset-x-0 mx-auto w-fit z-20 px-3 py-1.5 rounded-full bg-teal-600 text-white font-bold text-xs shadow-lg uppercase tracking-wider flex items-center space-x-1">
                          <span className="material-symbols-outlined text-base">arrow_upward</span>
                          <span>{lang === 'vi' ? 'Dễ (+2)' : 'Easy (+2)'}</span>
                        </div>
                      )}
                      {swipeOffset.y > 30 && (
                        <div className="absolute bottom-4 inset-x-0 mx-auto w-fit z-20 px-3 py-1.5 rounded-full bg-amber-600 text-white font-bold text-xs shadow-lg uppercase tracking-wider flex items-center space-x-1">
                          <span className="material-symbols-outlined text-base">arrow_downward</span>
                          <span>{lang === 'vi' ? 'Khó (-1)' : 'Hard (-1)'}</span>
                        </div>
                      )}

                      {/* Card Inner */}
                      <div
                        onClick={() => setIsFlipped((prev) => !prev)}
                        className={`w-full min-h-[340px] sm:min-h-[380px] rounded-3xl p-6 sm:p-8 bg-[var(--app-card-bg)] border-2 border-[var(--app-border)] shadow-xl flex flex-col justify-between transition-transform duration-500 relative transform-style-preserve-3d cursor-pointer ${
                          isFlipped ? 'rotate-y-180' : ''
                        }`}
                      >
                        {/* FRONT */}
                        {!isFlipped ? (
                          <div className="flex-1 flex flex-col justify-between space-y-4">
                            {/* Top Chips: MD3 Level Badge + Topic Badge (Left) and Box Badge (Right) */}
                            <div className="flex items-center justify-between gap-2 w-full">
                              <MdChipSet className="flex-wrap items-center">
                                <MdAssistChip
                                  className="md-chip-level pointer-events-none cursor-default select-none"
                                  label={currentWord?.level || 'A1'}
                                >
                                  <span className="material-symbols-outlined" slot="icon">signal_cellular_alt</span>
                                </MdAssistChip>
                                {currentWord?.topic_name && (
                                  <MdAssistChip
                                    className="md-chip-qtype pointer-events-none cursor-default select-none"
                                    label={currentWord.topic_name}
                                  >
                                    <span className="material-symbols-outlined" slot="icon">category</span>
                                  </MdAssistChip>
                                )}
                              </MdChipSet>

                              <MdChipSet className="items-center shrink-0">
                                <MdAssistChip
                                  className="md-chip-meta pointer-events-none cursor-default select-none"
                                  label={`Box ${currentItem?.box || 1}`}
                                >
                                  <span className="material-symbols-outlined" slot="icon">inventory_2</span>
                                </MdAssistChip>
                              </MdChipSet>
                            </div>

                            {/* Center: Vocabulary Term */}
                            <div className="my-auto text-center space-y-3 py-4 flex flex-col items-center justify-center px-2">
                              <div className="text-2xl sm:text-4xl font-extrabold text-[var(--app-title)] leading-relaxed">
                                <RichTextContent html={currentWord?.term} />
                              </div>
                            </div>

                            {/* Regional Audio Pronunciation (NO divider line) */}
                            <div
                              className="flex items-center justify-center space-x-2 pt-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <MdOutlinedButton
                                disabled={!currentWord?.audio_north_url}
                                onClick={() => playAudio(currentWord?.audio_north_url)}
                                style={{ height: '36px' }}
                              >
                                <span className="material-symbols-outlined text-sm" slot="icon">
                                  volume_up
                                </span>
                                <span>Bắc</span>
                              </MdOutlinedButton>
                              <MdOutlinedButton
                                disabled={!currentWord?.audio_central_url}
                                onClick={() => playAudio(currentWord?.audio_central_url)}
                                style={{ height: '36px' }}
                              >
                                <span className="material-symbols-outlined text-sm" slot="icon">
                                  volume_up
                                </span>
                                <span>Trung</span>
                              </MdOutlinedButton>
                              <MdOutlinedButton
                                disabled={!currentWord?.audio_south_url}
                                onClick={() => playAudio(currentWord?.audio_south_url)}
                                style={{ height: '36px' }}
                              >
                                <span className="material-symbols-outlined text-sm" slot="icon">
                                  volume_up
                                </span>
                                <span>Nam</span>
                              </MdOutlinedButton>
                            </div>
                          </div>
                        ) : (
                          /* BACK */
                          <div className="flex-1 flex flex-col justify-between space-y-4 transform rotate-y-180">
                            {/* Top Chips: MD3 Level Badge + Topic Badge (Left) and Box Badge (Right) */}
                            <div className="flex items-center justify-between gap-2 w-full">
                              <MdChipSet className="flex-wrap items-center">
                                <MdAssistChip
                                  className="md-chip-level pointer-events-none cursor-default select-none"
                                  label={currentWord?.level || 'A1'}
                                >
                                  <span className="material-symbols-outlined" slot="icon">signal_cellular_alt</span>
                                </MdAssistChip>
                                {currentWord?.topic_name && (
                                  <MdAssistChip
                                    className="md-chip-qtype pointer-events-none cursor-default select-none"
                                    label={currentWord.topic_name}
                                  >
                                    <span className="material-symbols-outlined" slot="icon">category</span>
                                  </MdAssistChip>
                                )}
                              </MdChipSet>

                              <MdChipSet className="items-center shrink-0">
                                <MdAssistChip
                                  className="md-chip-meta pointer-events-none cursor-default select-none"
                                  label={`Box ${currentItem?.box || 1}`}
                                >
                                  <span className="material-symbols-outlined" slot="icon">inventory_2</span>
                                </MdAssistChip>
                              </MdChipSet>
                            </div>

                            {/* Center: Meaning (Title role) & Example (Content role) - BỎ hiển thị từ vựng ở mặt sau theo yêu cầu */}
                            <div className="my-auto text-center space-y-4 py-4 flex flex-col items-center justify-center px-2">
                              {/* 1. Meaning (Title role) */}
                              <div className="role-title text-2xl sm:text-3xl font-bold text-[var(--app-title)] text-center leading-relaxed">
                                <RichTextContent html={currentWord?.meaning} />
                              </div>

                              {/* 2. Example (Content role, KHÔNG bỏ trong khung, KHÔNG ngoặc kép) */}
                              {currentWord?.example && (
                                <div className="role-content text-base sm:text-lg text-[var(--app-text-primary)] text-center max-w-md mx-auto pt-2">
                                  <RichTextContent html={currentWord.example} />
                                </div>
                              )}
                            </div>

                            {/* Regional Audio Pronunciation (Active after flip, NO divider line) */}
                            <div
                              className="flex items-center justify-center space-x-2 pt-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <MdOutlinedButton
                                disabled={!currentWord?.audio_north_url}
                                onClick={() => playAudio(currentWord?.audio_north_url)}
                                style={{ height: '36px' }}
                              >
                                <span className="material-symbols-outlined text-sm" slot="icon">
                                  volume_up
                                </span>
                                <span>Bắc</span>
                              </MdOutlinedButton>
                              <MdOutlinedButton
                                disabled={!currentWord?.audio_central_url}
                                onClick={() => playAudio(currentWord?.audio_central_url)}
                                style={{ height: '36px' }}
                              >
                                <span className="material-symbols-outlined text-sm" slot="icon">
                                  volume_up
                                </span>
                                <span>Trung</span>
                              </MdOutlinedButton>
                              <MdOutlinedButton
                                disabled={!currentWord?.audio_south_url}
                                onClick={() => playAudio(currentWord?.audio_south_url)}
                                style={{ height: '36px' }}
                              >
                                <span className="material-symbols-outlined text-sm" slot="icon">
                                  volume_up
                                </span>
                                <span>Nam</span>
                              </MdOutlinedButton>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 4 MD3 Action Buttons: Thứ tự Khó, Dễ, Chưa nhớ, Đã nhớ */}
                  <div className="relative z-10 w-full grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                    <MdOutlinedButton
                      onClick={() => handleReviewAction('swipe_down')}
                      style={{ width: '100%', height: '48px' }}
                    >
                      <span className="material-symbols-outlined text-base" slot="icon">
                        arrow_downward
                      </span>
                      <span className="font-bold text-xs">{lang === 'vi' ? 'Khó' : 'Hard'}</span>
                    </MdOutlinedButton>

                    <MdFilledButton
                      onClick={() => handleReviewAction('swipe_up')}
                      style={{ width: '100%', height: '48px' }}
                    >
                      <span className="material-symbols-outlined text-base" slot="icon">
                        arrow_upward
                      </span>
                      <span className="font-bold text-xs">{lang === 'vi' ? 'Dễ' : 'Easy'}</span>
                    </MdFilledButton>

                    <MdOutlinedButton
                      onClick={() => handleReviewAction('swipe_left')}
                      style={{ width: '100%', height: '48px' }}
                    >
                      <span className="material-symbols-outlined text-base" slot="icon">
                        arrow_back
                      </span>
                      <span className="font-bold text-xs">{lang === 'vi' ? 'Chưa nhớ' : 'Forgot'}</span>
                    </MdOutlinedButton>

                    <MdFilledButton
                      onClick={() => handleReviewAction('swipe_right')}
                      style={{ width: '100%', height: '48px' }}
                    >
                      <span className="material-symbols-outlined text-base" slot="icon">
                        arrow_forward
                      </span>
                      <span className="font-bold text-xs">{lang === 'vi' ? 'Đã nhớ' : 'Remembered'}</span>
                    </MdFilledButton>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {showAssignModal && (
        <AssignFlashcardsModal
          isOpen={showAssignModal}
          onClose={() => setShowAssignModal(false)}
          initialCourseId={courseId}
          activityId={activityId}
          onSuccess={() => {
            loadData();
          }}
        />
      )}
    </div>
  );
}
