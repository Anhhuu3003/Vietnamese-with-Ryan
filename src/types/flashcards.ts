export type FlashcardLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export const FLASHCARD_LEVELS: FlashcardLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export interface FlashcardTopic {
  id: string;
  name: string;
  parent_id: string | null;
  description: string | null;
  icon: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
  children?: FlashcardTopic[];
  word_count?: number;
}

export interface FlashcardWord {
  id: string;
  term: string;
  topic_id: string;
  level: FlashcardLevel;
  meaning: string;
  example: string | null;
  image_url: string | null;
  audio_north_url: string | null;
  audio_central_url: string | null;
  audio_south_url: string | null;
  topic_name?: string;
  created_at: string;
  updated_at: string;
}

export interface FlashcardStudentNotebookItem {
  id: string;
  student_id: string;
  student_name: string | null;
  student_email: string;
  class_id: string | null;
  activity_id: string | null;
  word_id: string;
  box: number; // 1 to 5
  next_review_at: string;
  last_reviewed_at: string | null;
  consecutive_correct: number;
  total_reviews: number;
  word?: FlashcardWord;
  created_at: string;
  updated_at: string;
}

export type FlashcardReviewAction = 'swipe_right' | 'swipe_left' | 'swipe_up' | 'swipe_down';

export interface FlashcardReviewLog {
  id: string;
  student_id: string;
  student_email?: string;
  word_id: string;
  activity_id?: string | null;
  action: FlashcardReviewAction;
  from_box: number;
  to_box: number;
  reviewed_at: string;
}

/**
 * Leitner System Intervals (in days)
 * Box 1: Every day (1 day)
 * Box 2: Every other day (2 days)
 * Box 3: Once a week (7 days)
 * Box 4: Every other week (14 days)
 * Box 5: Once a month (30 days)
 */
export const LEITNER_INTERVAL_DAYS: Record<number, number> = {
  1: 1,
  2: 2,
  3: 7,
  4: 14,
  5: 30,
};

/**
 * Calculates new box and next review date based on user action
 * Quy ước:
 * - Quẹt phải (Swipe Right): Đã nhớ -> sang box n + 1 (max 5)
 * - Quẹt trái (Swipe Left): Chưa thuộc -> giữ nguyên box n (ôn lại vào ngày mai)
 * - Vuốt lên (Swipe Up): Dễ -> sang box n + 2 (max 5)
 * - Vuốt xuống (Swipe Down): Khó -> sang box n - 1 (min 1)
 */
export function calculateNextReview(currentBox: number, action: FlashcardReviewAction): { newBox: number; nextReviewAt: Date } {
  let newBox = currentBox;
  let intervalDays = 1;

  switch (action) {
    case 'swipe_right': // Đã nhớ
      newBox = Math.min(5, currentBox + 1);
      intervalDays = LEITNER_INTERVAL_DAYS[newBox] || 1;
      break;

    case 'swipe_left': // Chưa thuộc (giữ nguyên box n, ôn lại vào ngày mai)
      newBox = currentBox;
      intervalDays = 1;
      break;

    case 'swipe_up': // Dễ (nhảy vọt box n + 2)
      newBox = Math.min(5, currentBox + 2);
      intervalDays = LEITNER_INTERVAL_DAYS[newBox] || 1;
      break;

    case 'swipe_down': // Khó (lùi về box n - 1)
      newBox = Math.max(1, currentBox - 1);
      intervalDays = LEITNER_INTERVAL_DAYS[newBox] || 1;
      break;
  }

  const nextReviewAt = new Date();
  nextReviewAt.setDate(nextReviewAt.getDate() + intervalDays);

  return { newBox, nextReviewAt };
}
