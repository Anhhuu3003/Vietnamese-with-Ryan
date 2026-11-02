import { queryD1 } from './cloudflare-d1';
import { deleteMediaUrls, cleanupReplacedMedia } from './media-storage';
import {
  FlashcardTopic,
  FlashcardWord,
  FlashcardStudentNotebookItem,
  FlashcardReviewAction,
  calculateNextReview,
} from '@/types/flashcards';

// ================= TOPICS (CLOUDFLARE D1) =================

/**
 * Get all flashcard topics from Cloudflare D1
 */
export async function getAllTopics(): Promise<FlashcardTopic[]> {
  const d1Res = await queryD1<FlashcardTopic>(
    'SELECT * FROM flashcard_topics ORDER BY sort_order ASC, name ASC'
  );
  if (d1Res.data && !d1Res.error) {
    return d1Res.data;
  }
  if (d1Res.error) {
    console.error('Error fetching topics from Cloudflare D1:', d1Res.error);
  }
  return [];
}

/**
 * Builds a nested tree structure from a flat list of topics (infinite hierarchy)
 */
export function buildTopicTree(topics: FlashcardTopic[]): FlashcardTopic[] {
  const map = new Map<string, FlashcardTopic>();
  const roots: FlashcardTopic[] = [];

  topics.forEach((t) => {
    map.set(t.id, { ...t, children: [] });
  });

  topics.forEach((t) => {
    const node = map.get(t.id);
    if (!node) return;
    if (t.parent_id && map.has(t.parent_id)) {
      map.get(t.parent_id)!.children!.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

/**
 * Recursively retrieves all descendant topic IDs for a given topic ID
 */
export async function getTopicDescendantIds(
  topicId: string,
  cachedTopics?: FlashcardTopic[]
): Promise<string[]> {
  const allTopics = cachedTopics || (await getAllTopics());
  const descendantIds: string[] = [topicId];

  function collectChildren(parentId: string) {
    const children = allTopics.filter((t) => t.parent_id === parentId);
    for (const child of children) {
      descendantIds.push(child.id);
      collectChildren(child.id);
    }
  }

  collectChildren(topicId);
  return descendantIds;
}

/**
 * Create a new topic in Cloudflare D1
 */
export async function createTopic(data: {
  name: string;
  parent_id?: string | null;
  description?: string;
  icon?: string;
  sort_order?: number;
}): Promise<FlashcardTopic | null> {
  const id = `topic_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();

  const newTopic: FlashcardTopic = {
    id,
    name: data.name,
    parent_id: data.parent_id || null,
    description: data.description || null,
    icon: data.icon || null,
    sort_order: data.sort_order || 0,
    created_at: now,
    updated_at: now,
  };

  const res = await queryD1(
    `INSERT INTO flashcard_topics (id, name, parent_id, description, icon, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newTopic.id,
      newTopic.name,
      newTopic.parent_id,
      newTopic.description,
      newTopic.icon,
      newTopic.sort_order,
      newTopic.created_at,
      newTopic.updated_at,
    ]
  );

  if (res.error) {
    console.error('Error creating topic in D1:', res.error);
    throw new Error(res.error);
  }

  return newTopic;
}

/**
 * Update an existing topic in Cloudflare D1
 */
export async function updateTopic(
  id: string,
  data: Partial<Pick<FlashcardTopic, 'name' | 'parent_id' | 'description' | 'icon' | 'sort_order'>>
): Promise<boolean> {
  const now = new Date().toISOString();

  const res = await queryD1(
    `UPDATE flashcard_topics 
     SET name = COALESCE(?, name),
         parent_id = ?,
         description = COALESCE(?, description),
         icon = COALESCE(?, icon),
         sort_order = COALESCE(?, sort_order),
         updated_at = ?
     WHERE id = ?`,
    [
      data.name ?? null,
      data.parent_id ?? null,
      data.description ?? null,
      data.icon ?? null,
      data.sort_order ?? null,
      now,
      id,
    ]
  );

  return !res.error;
}

/**
 * Delete a topic (and cascade its subtopics and associated words) in Cloudflare D1.
 * Also cleans up all images and audio files from Cloudflare R2 storage.
 */
export async function deleteTopic(id: string): Promise<boolean> {
  const allIds = await getTopicDescendantIds(id);

  for (const tid of allIds) {
    // 1. Fetch all words under this topic to clean up their media in R2
    try {
      const wordsRes = await queryD1<FlashcardWord>(
        'SELECT image_url, audio_north_url, audio_central_url, audio_south_url FROM flashcard_words WHERE topic_id = ?',
        [tid]
      );
      if (wordsRes.data && wordsRes.data.length > 0) {
        const mediaToDelete: string[] = [];
        for (const w of wordsRes.data) {
          if (w.image_url) mediaToDelete.push(w.image_url);
          if (w.audio_north_url) mediaToDelete.push(w.audio_north_url);
          if (w.audio_central_url) mediaToDelete.push(w.audio_central_url);
          if (w.audio_south_url) mediaToDelete.push(w.audio_south_url);
        }
        if (mediaToDelete.length > 0) {
          await deleteMediaUrls(mediaToDelete);
        }
      }
    } catch (mediaErr: any) {
      console.warn('Failed to cleanup R2 media for words in deleted topic:', mediaErr?.message || mediaErr);
    }

    await queryD1('DELETE FROM flashcard_topics WHERE id = ?', [tid]);
    await queryD1('DELETE FROM flashcard_words WHERE topic_id = ?', [tid]);
  }

  return true;
}

// ================= VOCABULARY WORDS (CLOUDFLARE D1) =================

/**
 * Get vocabulary words with optional filters from Cloudflare D1
 */
export async function getWords(filters?: {
  topicId?: string;
  level?: string;
  search?: string;
}): Promise<FlashcardWord[]> {
  let sql = `
    SELECT w.*, t.name as topic_name 
    FROM flashcard_words w 
    LEFT JOIN flashcard_topics t ON w.topic_id = t.id 
    WHERE 1=1
  `;
  const params: any[] = [];

  if (filters?.topicId) {
    const descendantIds = await getTopicDescendantIds(filters.topicId);
    if (descendantIds.length > 0) {
      const placeholders = descendantIds.map(() => '?').join(', ');
      sql += ` AND w.topic_id IN (${placeholders})`;
      params.push(...descendantIds);
    }
  }

  if (filters?.level && filters.level !== 'ALL') {
    sql += ' AND w.level = ?';
    params.push(filters.level);
  }

  if (filters?.search && filters.search.trim()) {
    sql += ' AND (w.term LIKE ? OR w.meaning LIKE ? OR w.example LIKE ?)';
    const term = `%${filters.search.trim()}%`;
    params.push(term, term, term);
  }

  sql += ' ORDER BY w.created_at DESC';

  const d1Res = await queryD1<FlashcardWord>(sql, params);
  if (d1Res.error) {
    console.error('Error fetching words from Cloudflare D1:', d1Res.error);
    return [];
  }
  return d1Res.data || [];
}

/**
 * Get word by ID from Cloudflare D1
 */
export async function getWordById(id: string): Promise<FlashcardWord | null> {
  const d1Res = await queryD1<FlashcardWord>(
    'SELECT w.*, t.name as topic_name FROM flashcard_words w LEFT JOIN flashcard_topics t ON w.topic_id = t.id WHERE w.id = ? LIMIT 1',
    [id]
  );
  if (d1Res.data && d1Res.data.length > 0) {
    return d1Res.data[0];
  }
  return null;
}

/**
 * Create a new vocabulary word in Cloudflare D1
 */
export async function createWord(
  data: Omit<FlashcardWord, 'id' | 'created_at' | 'updated_at'>
): Promise<FlashcardWord | null> {
  const id = `word_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();

  const newWord: FlashcardWord = {
    ...data,
    id,
    created_at: now,
    updated_at: now,
  };

  const res = await queryD1(
    `INSERT INTO flashcard_words (id, term, topic_id, level, meaning, example, image_url, audio_north_url, audio_central_url, audio_south_url, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      newWord.id,
      newWord.term,
      newWord.topic_id,
      newWord.level,
      newWord.meaning,
      newWord.example || null,
      newWord.image_url || null,
      newWord.audio_north_url || null,
      newWord.audio_central_url || null,
      newWord.audio_south_url || null,
      newWord.created_at,
      newWord.updated_at,
    ]
  );

  if (res.error) {
    console.error('Error creating word in Cloudflare D1:', res.error);
    throw new Error(res.error);
  }

  return newWord;
}

/**
 * Update a vocabulary word in Cloudflare D1.
 * Automatically deletes any replaced or removed images/audio files from Cloudflare R2.
 */
export async function updateWord(
  id: string,
  data: Partial<Omit<FlashcardWord, 'id' | 'created_at' | 'updated_at'>>
): Promise<boolean> {
  // Check if any media fields are being updated/replaced
  try {
    const oldWord = await getWordById(id);
    if (oldWord) {
      const oldMedia: string[] = [];
      const newMedia: string[] = [];

      if (data.image_url !== undefined && oldWord.image_url && data.image_url !== oldWord.image_url) {
        oldMedia.push(oldWord.image_url);
        if (data.image_url) newMedia.push(data.image_url);
      }
      if (
        data.audio_north_url !== undefined &&
        oldWord.audio_north_url &&
        data.audio_north_url !== oldWord.audio_north_url
      ) {
        oldMedia.push(oldWord.audio_north_url);
        if (data.audio_north_url) newMedia.push(data.audio_north_url);
      }
      if (
        data.audio_central_url !== undefined &&
        oldWord.audio_central_url &&
        data.audio_central_url !== oldWord.audio_central_url
      ) {
        oldMedia.push(oldWord.audio_central_url);
        if (data.audio_central_url) newMedia.push(data.audio_central_url);
      }
      if (
        data.audio_south_url !== undefined &&
        oldWord.audio_south_url &&
        data.audio_south_url !== oldWord.audio_south_url
      ) {
        oldMedia.push(oldWord.audio_south_url);
        if (data.audio_south_url) newMedia.push(data.audio_south_url);
      }

      if (oldMedia.length > 0) {
        cleanupReplacedMedia(oldMedia, newMedia).catch((err) =>
          console.warn('Flashcard media cleanup on update error:', err?.message || err)
        );
      }
    }
  } catch (err: any) {
    console.warn('Failed to diff media in updateWord:', err?.message || err);
  }

  const now = new Date().toISOString();

  const res = await queryD1(
    `UPDATE flashcard_words 
     SET term = COALESCE(?, term),
         topic_id = COALESCE(?, topic_id),
         level = COALESCE(?, level),
         meaning = COALESCE(?, meaning),
         example = COALESCE(?, example),
         image_url = COALESCE(?, image_url),
         audio_north_url = COALESCE(?, audio_north_url),
         audio_central_url = COALESCE(?, audio_central_url),
         audio_south_url = COALESCE(?, audio_south_url),
         updated_at = ?
     WHERE id = ?`,
    [
      data.term ?? null,
      data.topic_id ?? null,
      data.level ?? null,
      data.meaning ?? null,
      data.example ?? null,
      data.image_url ?? null,
      data.audio_north_url ?? null,
      data.audio_central_url ?? null,
      data.audio_south_url ?? null,
      now,
      id,
    ]
  );

  return !res.error;
}

/**
 * Delete a vocabulary word from Cloudflare D1.
 * Also cleans up its image and audio files from Cloudflare R2 storage.
 */
export async function deleteWord(id: string): Promise<boolean> {
  try {
    const word = await getWordById(id);
    if (word) {
      const mediaToDelete = [
        word.image_url,
        word.audio_north_url,
        word.audio_central_url,
        word.audio_south_url,
      ].filter(Boolean);
      if (mediaToDelete.length > 0) {
        await deleteMediaUrls(mediaToDelete);
      }
    }
  } catch (err: any) {
    console.warn('Failed to cleanup R2 media for deleted word:', err?.message || err);
  }

  const res = await queryD1('DELETE FROM flashcard_words WHERE id = ?', [id]);
  return !res.error;
}

// ================= ASSIGNMENT & NOTEBOOK (CLOUDFLARE D1) =================

export interface AssignWordsParams {
  wordIds?: string[];
  topicId?: string;
  classId?: string;
  activityId?: string;
  students: Array<{
    id: string;
    name?: string;
    email: string;
  }>;
}

/**
 * Assigns vocabulary words (or all words in a topic + subtopics) to students in Cloudflare D1
 */
export async function assignWordsToStudents(params: AssignWordsParams): Promise<{
  assignedCount: number;
  studentsCount: number;
}> {
  let targetWordIds: string[] = [];

  // Prioritize specific selected individual wordIds first
  if (params.wordIds && params.wordIds.length > 0) {
    targetWordIds = params.wordIds;
  } else if (params.topicId) {
    const descendantTopicIds = await getTopicDescendantIds(params.topicId);
    const words = await getWords();
    targetWordIds = words
      .filter((w) => descendantTopicIds.includes(w.topic_id))
      .map((w) => w.id);
  }

  if (targetWordIds.length === 0 || params.students.length === 0) {
    return { assignedCount: 0, studentsCount: 0 };
  }

  const now = new Date().toISOString();
  let assignedCount = 0;

  for (const student of params.students) {
    for (const wordId of targetWordIds) {
      const recordId = `nb_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      // Check if student already has this word in their notebook in D1 for this activity
      let existingQuery = 'SELECT id, activity_id FROM flashcard_student_notebooks WHERE student_email = ? AND word_id = ?';
      const qParams: any[] = [student.email, wordId];

      if (params.activityId) {
        existingQuery += ' AND activity_id = ? LIMIT 1';
        qParams.push(params.activityId);
      } else {
        existingQuery += ' LIMIT 1';
      }

      const existing = await queryD1<any>(existingQuery, qParams);

      if (!existing.data || existing.data.length === 0) {
        await queryD1(
          `INSERT INTO flashcard_student_notebooks 
           (id, student_id, student_name, student_email, class_id, activity_id, word_id, box, next_review_at, last_reviewed_at, consecutive_correct, total_reviews, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            recordId,
            student.id || student.email,
            student.name || null,
            student.email,
            params.classId || null,
            params.activityId || null,
            wordId,
            1, // Initial box 1
            now, // Due immediately
            null,
            0,
            0,
            now,
            now,
          ]
        );
        assignedCount++;
      } else {
        const row = existing.data[0];
        if (!row.activity_id && params.activityId) {
          await queryD1(
            'UPDATE flashcard_student_notebooks SET activity_id = ?, class_id = COALESCE(class_id, ?), updated_at = ? WHERE id = ?',
            [params.activityId, params.classId || null, now, row.id]
          );
        } else {
          await queryD1(
            'UPDATE flashcard_student_notebooks SET updated_at = ? WHERE id = ?',
            [now, row.id]
          );
        }
        assignedCount++;
      }
    }
  }

  return { assignedCount, studentsCount: params.students.length };
}

/**
 * Get student notebook items with word details directly from Cloudflare D1
 */
export async function getStudentNotebook(
  studentEmail: string,
  filter?: 'all' | 'due',
  activityId?: string | null
): Promise<FlashcardStudentNotebookItem[]> {
  let sql = `
    SELECT 
      n.*,
      w.term as word_term,
      w.topic_id as word_topic_id,
      w.level as word_level,
      w.meaning as word_meaning,
      w.example as word_example,
      w.image_url as word_image_url,
      w.audio_north_url as word_audio_north_url,
      w.audio_central_url as word_audio_central_url,
      w.audio_south_url as word_audio_south_url,
      t.name as word_topic_name
    FROM flashcard_student_notebooks n
    LEFT JOIN flashcard_words w ON n.word_id = w.id
    LEFT JOIN flashcard_topics t ON w.topic_id = t.id
    WHERE n.student_email = ?
  `;
  const params: any[] = [studentEmail];

  if (activityId) {
    sql += ' AND n.activity_id = ?';
    params.push(activityId);
  }

  if (filter === 'due') {
    const now = new Date().toISOString();
    sql += ' AND n.next_review_at <= ?';
    params.push(now);
  }

  sql += ' ORDER BY n.box ASC, n.next_review_at ASC';

  const d1Res = await queryD1<any>(sql, params);
  if (d1Res.error) {
    console.error('Error fetching student notebook from D1:', d1Res.error);
    return [];
  }

  return (d1Res.data || []).map((row: any) => ({
    id: row.id,
    student_id: row.student_id,
    student_name: row.student_name,
    student_email: row.student_email,
    class_id: row.class_id,
    activity_id: row.activity_id,
    word_id: row.word_id,
    box: row.box,
    next_review_at: row.next_review_at,
    last_reviewed_at: row.last_reviewed_at,
    consecutive_correct: row.consecutive_correct,
    total_reviews: row.total_reviews,
    created_at: row.created_at,
    updated_at: row.updated_at,
    word: row.word_term
      ? {
          id: row.word_id,
          term: row.word_term,
          topic_id: row.word_topic_id,
          level: row.word_level,
          meaning: row.word_meaning,
          example: row.word_example,
          image_url: row.word_image_url,
          audio_north_url: row.word_audio_north_url,
          audio_central_url: row.word_audio_central_url,
          audio_south_url: row.word_audio_south_url,
          topic_name: row.word_topic_name || undefined,
          created_at: row.created_at,
          updated_at: row.updated_at,
        }
      : undefined,
  }));
}

/**
 * Ensures student has notebook records for all words in a given activity.
 * If words are not yet in the student's notebook for this activity, they are inserted.
 */
export async function ensureStudentNotebookForActivity(
  studentEmail: string,
  activityId: string,
  classId?: string | null,
  words?: FlashcardWord[],
  studentName?: string | null,
  studentId?: string | null
): Promise<void> {
  if (!studentEmail || !activityId || !words || words.length === 0) return;

  const now = new Date().toISOString();
  // Get all existing word IDs for this student in this activity
  const existingRes = await queryD1<{ word_id: string }>(
    'SELECT word_id FROM flashcard_student_notebooks WHERE student_email = ? AND activity_id = ?',
    [studentEmail, activityId]
  );
  const existingWordIds = new Set((existingRes.data || []).map((r) => r.word_id));

  for (const w of words) {
    if (!existingWordIds.has(w.id)) {
      const recordId = `nb_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      await queryD1(
        `INSERT INTO flashcard_student_notebooks 
         (id, student_id, student_name, student_email, class_id, activity_id, word_id, box, next_review_at, last_reviewed_at, consecutive_correct, total_reviews, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          recordId,
          studentId || studentEmail,
          studentName || null,
          studentEmail,
          classId || null,
          activityId,
          w.id,
          1,
          now,
          null,
          0,
          0,
          now,
          now,
        ]
      );
    }
  }
}

/**
 * Get notebook stats for Leitner Box visualization
 */
export async function getStudentNotebookStats(studentEmail: string, activityId?: string | null) {
  const items = await getStudentNotebook(studentEmail, 'all', activityId);
  const now = new Date().getTime();

  const boxCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let dueToday = 0;

  for (const item of items) {
    if (boxCounts[item.box] !== undefined) {
      boxCounts[item.box]++;
    }
    const reviewTime = new Date(item.next_review_at).getTime();
    if (reviewTime <= now) {
      dueToday++;
    }
  }

  return {
    totalWords: items.length,
    dueToday,
    boxCounts,
  };
}

/**
 * Record a student review action on a flashcard in Cloudflare D1
 */
export async function recordStudentReview(
  studentEmail: string,
  wordId: string,
  action: FlashcardReviewAction,
  activityId?: string | null
): Promise<{
  success: boolean;
  newBox: number;
  nextReviewAt: string;
}> {
  let currentBox = 1;
  let consecutiveCorrect = 0;
  let totalReviews = 0;
  let studentId = studentEmail;
  let resolvedActivityId = activityId || null;

  let query = 'SELECT * FROM flashcard_student_notebooks WHERE student_email = ? AND word_id = ?';
  const queryParams: any[] = [studentEmail, wordId];
  if (activityId) {
    query += ' AND activity_id = ?';
    queryParams.push(activityId);
  }
  query += ' LIMIT 1';

  const d1ItemRes = await queryD1<any>(query, queryParams);

  if (d1ItemRes.data && d1ItemRes.data.length > 0) {
    const item = d1ItemRes.data[0];
    currentBox = item.box || 1;
    consecutiveCorrect = item.consecutive_correct || 0;
    totalReviews = item.total_reviews || 0;
    studentId = item.student_id || studentEmail;
    if (!resolvedActivityId) {
      resolvedActivityId = item.activity_id || null;
    }
  }

  const { newBox, nextReviewAt } = calculateNextReview(currentBox, action);
  const now = new Date().toISOString();
  const nextReviewIso = nextReviewAt.toISOString();

  const isSuccess = action === 'swipe_right' || action === 'swipe_up';
  const newConsecutive = isSuccess ? consecutiveCorrect + 1 : 0;
  const newTotal = totalReviews + 1;

  // 1. Update D1 notebook
  let updateSql = `UPDATE flashcard_student_notebooks 
     SET box = ?, next_review_at = ?, last_reviewed_at = ?, consecutive_correct = ?, total_reviews = ?, updated_at = ?
     WHERE student_email = ? AND word_id = ?`;
  const updateParams: any[] = [newBox, nextReviewIso, now, newConsecutive, newTotal, now, studentEmail, wordId];
  if (resolvedActivityId) {
    updateSql += ' AND activity_id = ?';
    updateParams.push(resolvedActivityId);
  }

  await queryD1(updateSql, updateParams);

  // 2. Log review into D1
  const logId = `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  await queryD1(
    `INSERT INTO flashcard_review_logs (id, student_id, student_email, word_id, activity_id, action, from_box, to_box, reviewed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [logId, studentId, studentEmail, wordId, resolvedActivityId, action, currentBox, newBox, now]
  );

  return { success: true, newBox, nextReviewAt: nextReviewIso };
}

/**
 * Deletes all student notebook entries and review logs associated with an activity in Cloudflare D1
 * Triggered when an activity / courseWork is deleted in Google Classroom
 */
export async function deleteFlashcardsByActivityId(activityId: string): Promise<boolean> {
  if (!activityId) return false;

  await queryD1('DELETE FROM flashcard_review_logs WHERE activity_id = ?', [activityId]);
  await queryD1('DELETE FROM flashcard_student_notebooks WHERE activity_id = ?', [activityId]);

  return true;
}
