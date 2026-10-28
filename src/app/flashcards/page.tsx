'use client';

import React, { Suspense, useEffect, useState, useRef, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import FullPageLoader from '@/components/FullPageLoader';
import StudentActivityLogin from '@/components/auth/StudentActivityLogin';
import GoogleClassroomIcon from '@/components/GoogleClassroomIcon';
import {
  MdFilledButton,
  MdOutlinedButton,
  MdTabs,
  MdPrimaryTab,
} from '@/components/md3';
import { FlashcardReviewAction, calculateNextReview } from '@/types/flashcards';

interface FlashcardItem {
  id: string;
  word_id: string;
  term: string;
  meaning: string;
  level: string;
  example: string | null;
  image_url: string | null;
  audio_north_url: string | null;
  audio_central_url: string | null;
  audio_south_url: string | null;
  box: number;
  total_reviews: number;
  last_reviewed_at: string | null;
  next_review_at: string;
  activity_id?: string | null;
}

function FlashcardsActivityContent() {
  const searchParams = useSearchParams();
  const { authStatus, loadingAuth, lang, isDark, toggleTheme } = useApp();

  const classId = searchParams.get('classId') || searchParams.get('courseId');
  const initialActivityId = searchParams.get('activityId') || searchParams.get('activity');
  const token = searchParams.get('token');

  const [resolvedActivityId, setResolvedActivityId] = useState<string | null>(initialActivityId);
  const [activityTitle, setActivityTitle] = useState<string>('Sổ tay Flashcards');
  const [courseName, setCourseName] = useState<string>('Lớp học');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 2 sets of cards
  const [toReviewCards, setToReviewCards] = useState<FlashcardItem[]>([]);
  const [reviewedCards, setReviewedCards] = useState<FlashcardItem[]>([]);

  // Active Deck Tab: 'to_review' | 'reviewed'
  const [activeTab, setActiveTab] = useState<'to_review' | 'reviewed'>('to_review');

  // Review Deck State
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [sessionCompleted, setSessionCompleted] = useState(false);
  const [sessionReviewedCount, setSessionReviewedCount] = useState(0);

  // Audio Playback
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const [playingAudioUrl, setPlayingAudioUrl] = useState<string | null>(null);

  // Swipe gesture physics
  const [swipeOffset, setSwipeOffset] = useState({ x: 0, y: 0 });
  const [isSwiping, setIsSwiping] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const returnTo = `/flashcards?classId=${encodeURIComponent(classId || '')}${
    resolvedActivityId ? `&activityId=${encodeURIComponent(resolvedActivityId)}` : ''
  }${token ? `&token=${encodeURIComponent(token)}` : ''}`;

  // 1. Resolve Activity ID if token is provided
  useEffect(() => {
    async function resolveToken() {
      if (!classId || resolvedActivityId || !token) return;
      try {
        const res = await fetch(
          `/api/classroom/courses/${encodeURIComponent(classId)}/flashcards?token=${encodeURIComponent(token)}`
        );
        const data = await res.json();
        if (data?.activityId) {
          setResolvedActivityId(data.activityId);
          if (data.title) setActivityTitle(data.title);
        }
      } catch (err) {
        console.warn('Failed to resolve activity by token:', err);
      }
    }
    resolveToken();
  }, [classId, resolvedActivityId, token]);

  // 2. Fetch Words & Student Notebook
  const loadDeckData = useCallback(async () => {
    if (!authStatus.authenticated || !classId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const studentEmail = authStatus.user?.email || '';

      // A. Fetch activity words
      let actWords: any[] = [];
      if (resolvedActivityId) {
        const actRes = await fetch(
          `/api/classroom/courses/${encodeURIComponent(classId)}/flashcards?activityId=${encodeURIComponent(
            resolvedActivityId
          )}`
        );
        const actData = await actRes.json();
        if (actData.words) actWords = actData.words;
        if (actData.title) setActivityTitle(actData.title);
      }

      // B. Fetch student's notebook items from Cloudflare D1
      const nbRes = await fetch(
        `/api/flashcards/notebook?email=${encodeURIComponent(studentEmail)}&filter=all`
      );
      const nbData = await nbRes.json();
      const allNotebookItems: any[] = nbData.items || [];

      // Create lookup map of notebook items by word_id
      const notebookMap = new Map<string, any>();
      allNotebookItems.forEach((item) => {
        notebookMap.set(item.word_id, item);
      });

      // Merge activity words with notebook status
      const combinedCards: FlashcardItem[] = [];

      // If we have activity words, prioritize those
      if (actWords.length > 0) {
        actWords.forEach((w) => {
          const nb = notebookMap.get(w.id);
          combinedCards.push({
            id: nb ? nb.id : `tmp_${w.id}`,
            word_id: w.id,
            term: w.term,
            meaning: w.meaning,
            level: w.level || 'A1',
            example: w.example || null,
            image_url: w.image_url || null,
            audio_north_url: w.audio_north_url || null,
            audio_central_url: w.audio_central_url || null,
            audio_south_url: w.audio_south_url || null,
            box: nb ? nb.box : 1,
            total_reviews: nb ? nb.total_reviews : 0,
            last_reviewed_at: nb ? nb.last_reviewed_at : null,
            next_review_at: nb ? nb.next_review_at : new Date().toISOString(),
            activity_id: resolvedActivityId,
          });
        });
      } else {
        // Fallback: use all notebook items for this class or activity
        allNotebookItems.forEach((nb) => {
          if (
            (resolvedActivityId && nb.activity_id === resolvedActivityId) ||
            (!resolvedActivityId && nb.class_id === classId) ||
            !nb.class_id
          ) {
            combinedCards.push({
              id: nb.id,
              word_id: nb.word_id,
              term: nb.word?.term || nb.word_term || 'Từ vựng',
              meaning: nb.word?.meaning || nb.word_meaning || '',
              level: nb.word?.level || nb.word_level || 'A1',
              example: nb.word?.example || nb.word_example || null,
              image_url: nb.word?.image_url || nb.word_image_url || null,
              audio_north_url: nb.word?.audio_north_url || nb.word_audio_north_url || null,
              audio_central_url: nb.word?.audio_central_url || nb.word_audio_central_url || null,
              audio_south_url: nb.word?.audio_south_url || nb.word_audio_south_url || null,
              box: nb.box || 1,
              total_reviews: nb.total_reviews || 0,
              last_reviewed_at: nb.last_reviewed_at || null,
              next_review_at: nb.next_review_at || new Date().toISOString(),
              activity_id: nb.activity_id,
            });
          }
        });
      }

      // Partition into: "To review (Cần ôn tập)" and "Reviewed (Đã ôn tập)"
      const toReview: FlashcardItem[] = [];
      const reviewed: FlashcardItem[] = [];

      combinedCards.forEach((c) => {
        if (c.total_reviews > 0 && c.last_reviewed_at) {
          reviewed.push(c);
        } else {
          toReview.push(c);
        }
      });

      setToReviewCards(toReview);
      setReviewedCards(reviewed);
      setCurrentIndex(0);
      setIsFlipped(false);
      setSessionCompleted(toReview.length === 0);
    } catch (err: any) {
      console.error('Failed to load flashcard deck:', err);
      setError(err.message || 'Lỗi tải sổ tay từ vựng');
    } finally {
      setLoading(false);
    }
  }, [authStatus.authenticated, authStatus.user?.email, classId, resolvedActivityId]);

  useEffect(() => {
    loadDeckData();
  }, [loadDeckData]);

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
      const activeList = activeTab === 'to_review' ? toReviewCards : reviewedCards;
      const currentItem = activeList[currentIndex];
      if (!currentItem) return;

      const wordId = currentItem.word_id;
      const currentBox = currentItem.box || 1;
      const { newBox, nextReviewAt } = calculateNextReview(currentBox, action);

      setSessionReviewedCount((prev) => prev + 1);

      // Optimistic UI: update card and shift to Reviewed deck
      const updatedCard: FlashcardItem = {
        ...currentItem,
        box: newBox,
        total_reviews: (currentItem.total_reviews || 0) + 1,
        last_reviewed_at: new Date().toISOString(),
        next_review_at: nextReviewAt.toISOString(),
      };

      if (activeTab === 'to_review') {
        setToReviewCards((prev) => prev.filter((_, idx) => idx !== currentIndex));
        setReviewedCards((prev) => [updatedCard, ...prev.filter((c) => c.word_id !== wordId)]);
      } else {
        setReviewedCards((prev) =>
          prev.map((c, idx) => (idx === currentIndex ? updatedCard : c))
        );
      }

      setIsFlipped(false);
      setSwipeOffset({ x: 0, y: 0 });

      // Move to next card
      const remainingCount = activeList.length - 1;
      if (currentIndex >= remainingCount || remainingCount <= 0) {
        setSessionCompleted(true);
        setCurrentIndex(0);
      }

      // Background Sync to Cloudflare D1
      try {
        await fetch('/api/flashcards/notebook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: authStatus.user?.email,
            wordId,
            action,
          }),
        });
      } catch (err: any) {
        console.error('Failed to sync review action:', err);
      }
    },
    [activeTab, authStatus.user?.email, currentIndex, reviewedCards, toReviewCards]
  );

  // Keyboard navigation
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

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
  }, [handleReviewAction]);

  // Touch / Drag Handlers for Swipe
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
    const threshold = 65;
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

  if (loadingAuth || (authStatus.authenticated && loading)) {
    return <FullPageLoader label={lang === 'vi' ? 'Đang mở sổ tay flashcards...' : 'Opening flashcards...'} />;
  }

  // If not logged in, show student activity sign-in screen
  if (!authStatus.authenticated) {
    return (
      <StudentActivityLogin
        activityTitle={activityTitle}
        activityType="flashcards"
        classId={classId}
        returnTo={returnTo}
      />
    );
  }

  if (!classId) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <span className="material-symbols-outlined text-4xl text-[var(--app-title)] mb-3">error</span>
        <h2 className="text-lg font-bold text-[var(--app-title)]">
          {lang === 'vi' ? 'Thiếu thông tin lớp học' : 'Missing Course ID'}
        </h2>
        <p className="text-xs text-[var(--app-text-secondary)] mt-1 mb-4">
          {lang === 'vi'
            ? 'Vui lòng truy cập lại liên kết flashcards từ Google Classroom.'
            : 'Please open this flashcards link directly from Google Classroom.'}
        </p>
        <a
          href="https://classroom.google.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-full font-bold text-xs bg-[var(--app-primary)] text-white dark:text-black shadow-md no-underline"
        >
          <GoogleClassroomIcon className="w-4 h-4 shrink-0" />
          <span>{lang === 'vi' ? 'Mở Google Classroom' : 'Open Google Classroom'}</span>
        </a>
      </div>
    );
  }

  const classroomUrl = `https://classroom.google.com/c/${encodeURIComponent(classId)}`;
  const activeDeck = activeTab === 'to_review' ? toReviewCards : reviewedCards;
  const currentCard = activeDeck[currentIndex];

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex-1 flex flex-col space-y-6">
      {/* Hidden Audio Player */}
      <audio
        ref={audioPlayerRef}
        onEnded={() => setPlayingAudioUrl(null)}
        onError={() => setPlayingAudioUrl(null)}
        className="hidden"
      />

      {/* 1. Header Bar with Back to Google Classroom */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--app-border)]">
        <div className="flex items-center space-x-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)] flex items-center justify-center shrink-0 shadow-xs">
            <span className="material-symbols-outlined text-2xl">style</span>
          </div>
          <div className="min-w-0">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[var(--app-text-secondary)]">
              {lang === 'vi' ? 'Sổ tay từ vựng Google Classroom' : 'Vocabulary Flashcards'}
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--app-title)] truncate">
              {activityTitle}
            </h1>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2 shrink-0">
          {/* Back to Google Classroom Button */}
          <a
            href={classroomUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-full font-bold text-xs bg-[var(--app-primary)] text-white dark:text-black shadow-xs hover:opacity-95 transition-all no-underline"
            title="Quay lại Google Classroom"
          >
            <GoogleClassroomIcon className="w-4 h-4 shrink-0" />
            <span>{lang === 'vi' ? 'Quay lại Google Classroom' : 'Back to Google Classroom'}</span>
          </a>

          {/* Theme Switch */}
          <button
            type="button"
            onClick={toggleTheme}
            className="w-9 h-9 rounded-full flex items-center justify-center border border-[var(--app-border)] bg-[var(--md-sys-color-surface-container)] text-[var(--app-text-primary)] hover:border-[var(--app-title)] transition-colors shrink-0"
            title={isDark ? 'Light mode' : 'Dark mode'}
          >
            <span className="material-symbols-outlined text-base">
              {isDark ? 'dark_mode' : 'light_mode'}
            </span>
          </button>
        </div>
      </div>

      {/* 2. 2 Bộ Thẻ: To review (Cần ôn tập) & Reviewed (Đã ôn tập) */}
      <div className="flex items-center justify-center">
        <div className="p-1 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)] flex items-center space-x-1">
          <button
            type="button"
            onClick={() => {
              setActiveTab('to_review');
              setCurrentIndex(0);
              setIsFlipped(false);
              setSessionCompleted(toReviewCards.length === 0);
            }}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'to_review'
                ? 'bg-[var(--app-card-bg)] text-[var(--app-title)] shadow-xs border border-[var(--app-border)]'
                : 'text-[var(--app-text-secondary)] hover:text-[var(--app-text-primary)]'
            }`}
          >
            <span className="material-symbols-outlined text-base">pending_actions</span>
            <span>{lang === 'vi' ? 'Cần ôn tập' : 'To review'}</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)]">
              {toReviewCards.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('reviewed');
              setCurrentIndex(0);
              setIsFlipped(false);
              setSessionCompleted(false);
            }}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'reviewed'
                ? 'bg-[var(--app-card-bg)] text-[var(--app-title)] shadow-xs border border-[var(--app-border)]'
                : 'text-[var(--app-text-secondary)] hover:text-[var(--app-text-primary)]'
            }`}
          >
            <span className="material-symbols-outlined text-base">check_circle</span>
            <span>{lang === 'vi' ? 'Đã ôn tập' : 'Reviewed'}</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--md-sys-color-surface-container-high)] text-[var(--app-text-primary)]">
              {reviewedCards.length}
            </span>
          </button>
        </div>
      </div>

      {/* 3. Content Area */}
      {activeTab === 'to_review' ? (
        /* TAB 1: TO REVIEW (SWIPE PRACTICE DECK) */
        <div className="w-full max-w-lg mx-auto flex flex-col items-center space-y-4">
          {toReviewCards.length === 0 || sessionCompleted ? (
            /* Celebration State when To-Review is empty */
            <div className="w-full p-8 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-md text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <span className="material-symbols-outlined text-3xl">celebration</span>
              </div>
              <h2 className="text-xl font-bold text-[var(--app-title)]">
                {lang === 'vi' ? 'Đã hoàn thành xuất sắc!' : 'Activity Completed!'}
              </h2>
              <p className="text-xs sm:text-sm font-medium text-[var(--app-text-secondary)] max-w-sm mx-auto">
                {lang === 'vi'
                  ? 'Bạn đã ôn tập xong tất cả từ vựng cần ôn trong bài hôm nay! Các từ đã được chuyển sang bộ "Đã ôn tập".'
                  : 'You have completed all vocabulary cards for today! They have been moved to your "Reviewed" deck.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <MdFilledButton
                  onClick={() => {
                    setActiveTab('reviewed');
                    setCurrentIndex(0);
                    setIsFlipped(false);
                    setSessionCompleted(false);
                  }}
                >
                  <span className="material-symbols-outlined text-base" slot="icon">
                    visibility
                  </span>
                  <span>{lang === 'vi' ? 'Xem bộ Đã ôn tập' : 'View Reviewed Deck'}</span>
                </MdFilledButton>

                <MdOutlinedButton onClick={() => loadDeckData()}>
                  <span className="material-symbols-outlined text-base" slot="icon">
                    refresh
                  </span>
                  <span>{lang === 'vi' ? 'Tải lại' : 'Reload'}</span>
                </MdOutlinedButton>
              </div>
            </div>
          ) : (
            /* Active Flashcard Swipe Deck */
            <>
              {/* Progress counter */}
              <div className="w-full flex items-center justify-between text-xs font-bold text-[var(--app-text-secondary)] px-2">
                <span>
                  {lang === 'vi' ? 'Thẻ' : 'Card'} {currentIndex + 1} / {toReviewCards.length}
                </span>
                <span className="text-[var(--app-title)]">
                  {lang === 'vi' ? 'Đã ôn trong phiên' : 'Session'}: {sessionReviewedCount}
                </span>
              </div>

              {/* 3D Flashcard Container with Touch/Mouse Drag */}
              <div
                className="relative w-full h-80 sm:h-96 select-none cursor-grab active:cursor-grabbing touch-none"
                onMouseDown={handleTouchStart}
                onMouseMove={handleTouchMove}
                onMouseUp={handleTouchEnd}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                style={{
                  transform: `translate(${swipeOffset.x}px, ${swipeOffset.y}px) rotate(${swipeOffset.x * 0.08}deg)`,
                  transition: isSwiping ? 'none' : 'transform 0.25s ease-out',
                }}
              >
                {/* Floating Gesture Feedback Badges */}
                {swipeOffset.x > 30 && (
                  <div className="absolute top-4 right-4 z-20 px-3 py-1.5 rounded-full bg-emerald-600 text-white font-bold text-xs shadow-lg uppercase tracking-wider flex items-center space-x-1">
                    <span>{lang === 'vi' ? 'Đã nhớ' : 'Remembered'}</span>
                    <span className="material-symbols-outlined text-base">arrow_forward</span>
                  </div>
                )}
                {swipeOffset.x < -30 && (
                  <div className="absolute top-4 left-4 z-20 px-3 py-1.5 rounded-full bg-rose-600 text-white font-bold text-xs shadow-lg uppercase tracking-wider flex items-center space-x-1">
                    <span className="material-symbols-outlined text-base">arrow_back</span>
                    <span>{lang === 'vi' ? 'Chưa thuộc' : 'Forgot'}</span>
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

                {/* Card Body */}
                <div
                  onClick={() => setIsFlipped((prev) => !prev)}
                  className={`w-full h-full rounded-3xl p-6 bg-[var(--app-card-bg)] border-2 border-[var(--app-border)] shadow-xl flex flex-col justify-between transition-transform duration-500 relative transform-style-preserve-3d ${
                    isFlipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* FRONT */}
                  {!isFlipped ? (
                    <div className="flex-1 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)]">
                          {currentCard?.level || 'A1'}
                        </span>
                        <span className="text-xs font-bold text-[var(--app-text-primary)] flex items-center space-x-1">
                          <span className="material-symbols-outlined text-sm">touch_app</span>
                          <span>{lang === 'vi' ? 'Chạm để lật' : 'Tap to flip'}</span>
                        </span>
                      </div>

                      <div className="my-auto text-center space-y-3">
                        {currentCard?.image_url && (
                          <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto rounded-2xl overflow-hidden bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
                            <img
                              src={currentCard.image_url}
                              alt={currentCard.term}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <h2 className="text-2xl sm:text-3xl font-bold text-[var(--app-title)]">
                          {currentCard?.term}
                        </h2>
                      </div>

                      {/* Regional Audio Pronunciation */}
                      <div
                        className="pt-3 border-t border-[var(--app-border)] flex items-center justify-center space-x-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MdOutlinedButton
                          disabled={!currentCard?.audio_north_url}
                          onClick={() => playAudio(currentCard?.audio_north_url)}
                          style={{ height: '34px' }}
                        >
                          <span className="material-symbols-outlined text-xs" slot="icon">
                            volume_up
                          </span>
                          <span>Bắc</span>
                        </MdOutlinedButton>
                        <MdOutlinedButton
                          disabled={!currentCard?.audio_central_url}
                          onClick={() => playAudio(currentCard?.audio_central_url)}
                          style={{ height: '34px' }}
                        >
                          <span className="material-symbols-outlined text-xs" slot="icon">
                            volume_up
                          </span>
                          <span>Trung</span>
                        </MdOutlinedButton>
                        <MdOutlinedButton
                          disabled={!currentCard?.audio_south_url}
                          onClick={() => playAudio(currentCard?.audio_south_url)}
                          style={{ height: '34px' }}
                        >
                          <span className="material-symbols-outlined text-xs" slot="icon">
                            volume_up
                          </span>
                          <span>Nam</span>
                        </MdOutlinedButton>
                      </div>
                    </div>
                  ) : (
                    /* BACK */
                    <div className="flex-1 flex flex-col justify-between transform rotate-y-180">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[var(--app-title)]">
                          {lang === 'vi' ? 'Ý nghĩa & Ví dụ' : 'Meaning & Example'}
                        </span>
                        <span className="text-xs font-bold text-[var(--app-text-primary)] flex items-center space-x-1">
                          <span className="material-symbols-outlined text-sm">flip</span>
                          <span>{lang === 'vi' ? 'Lật lại' : 'Flip back'}</span>
                        </span>
                      </div>

                      <div className="my-auto text-center space-y-3 px-2">
                        <h3 className="text-xl sm:text-2xl font-bold text-[var(--app-text-primary)]">
                          {currentCard?.meaning}
                        </h3>
                        {currentCard?.example && (
                          <div className="p-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] border border-[var(--app-border)]">
                            <p className="text-xs sm:text-sm font-semibold italic text-[var(--app-title)]">
                              &ldquo;{currentCard.example}&rdquo;
                            </p>
                          </div>
                        )}
                      </div>

                      <div
                        className="pt-3 border-t border-[var(--app-border)] flex items-center justify-center space-x-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MdOutlinedButton
                          disabled={!currentCard?.audio_north_url}
                          onClick={() => playAudio(currentCard?.audio_north_url)}
                          style={{ height: '34px' }}
                        >
                          <span>Bắc</span>
                        </MdOutlinedButton>
                        <MdOutlinedButton
                          disabled={!currentCard?.audio_central_url}
                          onClick={() => playAudio(currentCard?.audio_central_url)}
                          style={{ height: '34px' }}
                        >
                          <span>Trung</span>
                        </MdOutlinedButton>
                        <MdOutlinedButton
                          disabled={!currentCard?.audio_south_url}
                          onClick={() => playAudio(currentCard?.audio_south_url)}
                          style={{ height: '34px' }}
                        >
                          <span>Nam</span>
                        </MdOutlinedButton>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 4 MD3 Action Buttons for Swipe Directions */}
              <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                <MdOutlinedButton
                  onClick={() => handleReviewAction('swipe_left')}
                  style={{ width: '100%', height: '48px' }}
                >
                  <span className="material-symbols-outlined text-base" slot="icon">
                    arrow_back
                  </span>
                  <span className="font-bold text-xs">{lang === 'vi' ? 'Chưa thuộc' : 'Forgot'}</span>
                </MdOutlinedButton>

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
                  onClick={() => handleReviewAction('swipe_right')}
                  style={{ width: '100%', height: '48px' }}
                >
                  <span className="material-symbols-outlined text-base" slot="icon">
                    arrow_forward
                  </span>
                  <span className="font-bold text-xs">{lang === 'vi' ? 'Đã nhớ' : 'Remembered'}</span>
                </MdFilledButton>

                <MdFilledButton
                  onClick={() => handleReviewAction('swipe_up')}
                  style={{ width: '100%', height: '48px' }}
                >
                  <span className="material-symbols-outlined text-base" slot="icon">
                    arrow_upward
                  </span>
                  <span className="font-bold text-xs">{lang === 'vi' ? 'Dễ' : 'Easy'}</span>
                </MdFilledButton>
              </div>
            </>
          )}
        </div>
      ) : (
        /* TAB 2: REVIEWED (ĐÃ ÔN TẬP LIST / BỘ THẺ ĐÃ HỌC) */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-[var(--app-title)]">
              {lang === 'vi' ? 'Các từ vựng đã ôn tập' : 'Reviewed Vocabulary'}
            </h2>
            <span className="text-xs font-bold text-[var(--app-text-secondary)]">
              {reviewedCards.length} {lang === 'vi' ? 'thẻ' : 'cards'}
            </span>
          </div>

          {reviewedCards.length === 0 ? (
            <div className="p-8 text-center text-xs font-bold text-[var(--app-text-primary)] border border-dashed border-[var(--app-border)] rounded-3xl">
              {lang === 'vi'
                ? 'Chưa có thẻ nào trong bộ Đã ôn tập. Hãy hoàn thành các thẻ trong bộ "Cần ôn tập"!'
                : 'No cards in your Reviewed deck yet. Start reviewing in the "To review" tab!'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {reviewedCards.map((card) => (
                <div
                  key={card.id}
                  className="p-4 rounded-3xl bg-[var(--app-card-bg)] border border-[var(--app-border)] shadow-2xs flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-base text-[var(--app-title)] truncate">
                          {card.term}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--md-sys-color-primary-container)] text-[var(--app-title)]">
                          {card.level}
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                        Box {card.box}/5
                      </span>
                    </div>

                    <p className="text-xs font-bold text-[var(--app-text-primary)]">
                      {card.meaning}
                    </p>

                    {card.example && (
                      <p className="text-[11px] font-semibold text-[var(--app-text-secondary)] italic">
                        &ldquo;{card.example}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-[var(--app-border)] flex items-center justify-between">
                    {/* Audio Buttons */}
                    <div className="flex items-center space-x-1">
                      {card.audio_north_url && (
                        <button
                          type="button"
                          onClick={() => playAudio(card.audio_north_url)}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold border border-[var(--app-border)] hover:border-[var(--app-title)] text-[var(--app-title)]"
                        >
                          Bắc
                        </button>
                      )}
                      {card.audio_central_url && (
                        <button
                          type="button"
                          onClick={() => playAudio(card.audio_central_url)}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold border border-[var(--app-border)] hover:border-[var(--app-title)] text-[var(--app-title)]"
                        >
                          Trung
                        </button>
                      )}
                      {card.audio_south_url && (
                        <button
                          type="button"
                          onClick={() => playAudio(card.audio_south_url)}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold border border-[var(--app-border)] hover:border-[var(--app-title)] text-[var(--app-title)]"
                        >
                          Nam
                        </button>
                      )}
                    </div>

                    <span className="text-[10px] font-semibold text-[var(--app-text-secondary)]">
                      {lang === 'vi' ? `Đã ôn ${card.total_reviews} lần` : `${card.total_reviews} reviews`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function FlashcardsPage() {
  return (
    <Suspense fallback={<FullPageLoader label="Đang tải sổ tay flashcards..." />}>
      <FlashcardsActivityContent />
    </Suspense>
  );
}
