import { getSupabase } from './supabase';
import {
  extractAllQuestionMedia,
  deleteMediaUrls,
  cleanupReplacedMedia,
} from './media-storage';
import {
  CATItem,
  CEFR_DIFFICULTY_MAP,
  ALL_CEFR_LEVELS,
  calculateCATConfidence,
  calibrateItemOnline,
  estimateAbilityMAP,
  selectNextQuestionMFI,
  thetaToCEFR,
  CAT_MIN_QUESTIONS,
  CAT_MAX_QUESTIONS,
  CAT_TARGET_SE,
} from './cat-engine';
import type { CEFRLevel } from './cat-engine';

export type { CEFRLevel };
export { ALL_CEFR_LEVELS, calculateCATConfidence, CAT_MIN_QUESTIONS, CAT_MAX_QUESTIONS, CAT_TARGET_SE };

export interface QuizCategory {
  id: string;
  parent_id: string | null;
  name: string;
  description: string | null;
  created_at?: string;
  updated_at?: string;
}

export type QuestionType =
  | 'multiple_choice'
  | 'multi_select'
  | 'true_false'
  | 'fill_in_blanks'
  | 'open_ended'
  | 'passage'
  | 'drag_and_drop'
  | 'dropdown'
  | 'categorize'
  | 'reorder'
  | 'match'
  | 'hot_text'
  | 'match_table_grid'
  | 'labeling'
  | 'hotspot';

export function getQuestionTypeLabel(qtype: QuestionType | string, lang: string = 'vi'): string {
  const map: Record<string, { vi: string; en: string }> = {
    multiple_choice: { vi: 'Trắc nghiệm', en: 'Multiple Choice' },
    multi_select: { vi: 'Trắc nghiệm', en: 'Multiple Choice' },
    true_false: { vi: 'Đúng / Sai', en: 'True / False' },
    fill_in_blanks: { vi: 'Điền chỗ trống', en: 'Fill in Blanks' },
    open_ended: { vi: 'Tự luận', en: 'Open Ended' },
    passage: { vi: 'Đọc hiểu', en: 'Passage' },
    drag_and_drop: { vi: 'Kéo thả chữ', en: 'Drag & Drop' },
    dropdown: { vi: 'Menu thả xuống', en: 'Dropdown' },
    categorize: { vi: 'Phân loại nhóm', en: 'Categorize' },
    reorder: { vi: 'Sắp xếp thứ tự', en: 'Reorder' },
    match: { vi: 'Nối cột', en: 'Matching' },
    hot_text: { vi: 'Chọn từ văn bản', en: 'Hot Text' },
    match_table_grid: { vi: 'Ma trận tích chọn', en: 'Match Table' },
    labeling: { vi: 'Gắn nhãn ảnh', en: 'Image Labeling' },
    hotspot: { vi: 'Điểm nóng ảnh', en: 'Image Hotspot' },
  };
  const item = map[qtype];
  if (!item) return qtype;
  return lang === 'vi' ? item.vi : item.en;
}

export interface QuizQuestion {
  id: string;
  category_id: string | null;
  level: CEFRLevel;
  qtype: QuestionType;
  title: string;
  content: any; // Type-specific content payload
  hint?: string | null;
  explanation?: string | null;
  audio_url?: string | null;
  image_url?: string | null;
  video_url?: string | null;
  cat_a: number; // discrimination
  cat_b: number; // difficulty
  cat_c: number; // guessing
  times_answered: number;
  times_correct: number;
  created_at?: string;
  updated_at?: string;
}

export interface BlankItem {
  id: string;
  answer: string;
  alternatives?: string[];
  separate_boxes?: boolean;
}

export function normalizeBlanks(rawBlanks: any): BlankItem[] {
  if (!Array.isArray(rawBlanks) || rawBlanks.length === 0) {
    return [
      {
        id: 'blank_0',
        answer: '',
        alternatives: [],
        separate_boxes: false,
      },
    ];
  }

  return rawBlanks.map((item, idx) => {
    if (typeof item === 'object' && item !== null && !Array.isArray(item)) {
      return {
        id: item.id || `blank_${idx}`,
        answer: String(item.answer || item.text || '').trim(),
        alternatives: Array.isArray(item.alternatives)
          ? item.alternatives.map((a: any) => String(a).trim()).filter(Boolean)
          : [],
        separate_boxes: Boolean(item.separate_boxes),
      };
    }
    if (Array.isArray(item)) {
      const [primary, ...alts] = item;
      return {
        id: `blank_${idx}`,
        answer: String(primary || '').trim(),
        alternatives: alts.map((a: any) => String(a).trim()).filter(Boolean),
        separate_boxes: false,
      };
    }
    return {
      id: `blank_${idx}`,
      answer: String(item || '').trim(),
      alternatives: [],
      separate_boxes: false,
    };
  });
}

export function extractBlanksFromQuestionText(text?: string | null): { answer: string; alternatives: string[] }[] {
  if (!text) return [];
  const results: { answer: string; alternatives: string[] }[] = [];
  const regex = /\{\{([^}]+)\}\}/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const rawInner = match[1].replace(/<[^>]+>/g, '').trim();
    if (!rawInner) continue;
    const parts = rawInner.split('|').map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) {
      results.push({
        answer: parts[0],
        alternatives: parts.slice(1),
      });
    }
  }
  return results;
}

export interface QuizPart {
  id: string;
  title: string;
  description?: string;
  question_ids: string[];
}

export interface ClassQuizActivity {
  id: string;
  class_id: string;
  course_work_id?: string | null;
  title: string;
  description?: string | null;
  parts: QuizPart[];
  time_limit_minutes: number;
  passing_score: number;
  config?: any;
  created_at?: string;
  updated_at?: string;
}

export interface QuizSubmission {
  id: string;
  class_id?: string | null;
  activity_id: string;
  student_id?: string | null;
  student_name?: string | null;
  student_email: string;
  answers: Record<string, any>;
  results?: Record<string, any>;
  score: number;
  total_points: number;
  estimated_theta: number;
  is_graded: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PlacementTestSession {
  id: string;
  candidate_number?: string | null;
  student_id?: string | null;
  student_name?: string | null;
  student_email?: string | null;
  current_theta: number;
  estimated_level: CEFRLevel;
  confidence?: number;
  standard_error?: number;
  questions_administered: string[];
  responses: Array<{
    question_id: string;
    student_answer: any;
    is_correct: boolean;
    score: number;
    theta_before: number;
    theta_after: number;
    a?: number;
    b?: number;
    c?: number;
    standard_error?: number;
    confidence?: number;
  }>;
  status: 'not_started' | 'in_progress' | 'completed';
  score: number;
  created_at?: string;
  updated_at?: string;
  started_at?: string | null;
  completed_at?: string | null;
}

// ==========================================
// CATEGORIES
// ==========================================

export async function getQuizCategories(): Promise<QuizCategory[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('quiz_categories')
    .select('*')
    .order('name', { ascending: true });
  if (error) {
    console.error('Error fetching quiz categories:', error);
    return [];
  }
  return data || [];
}

export async function upsertQuizCategory(
  category: Partial<QuizCategory> & { name: string }
): Promise<QuizCategory | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const payload: any = {
    name: category.name.trim(),
    parent_id: category.parent_id || null,
    description: category.description || null,
    updated_at: new Date().toISOString(),
  };
  if (category.id) payload.id = category.id;

  const { data, error } = await supabase
    .from('quiz_categories')
    .upsert(payload)
    .select()
    .single();

  if (error) {
    console.error('Error saving quiz category:', error);
    throw error;
  }
  return data;
}

export async function deleteQuizCategory(id: string): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;
  const { error } = await supabase.from('quiz_categories').delete().eq('id', id);
  if (error) {
    console.error('Error deleting quiz category:', error);
    throw error;
  }
  return true;
}

// ==========================================
// QUESTIONS
// ==========================================

export async function getQuizQuestions(filters?: {
  category_id?: string;
  level?: CEFRLevel;
  qtype?: QuestionType;
  search?: string;
  ids?: string[];
}): Promise<QuizQuestion[]> {
  const supabase = getSupabase();
  if (!supabase) return [];

  let query = supabase.from('quiz_questions').select('*');

  if (filters?.ids && filters.ids.length > 0) {
    query = query.in('id', filters.ids);
  }
  if (filters?.category_id) {
    query = query.eq('category_id', filters.category_id);
  }
  if (filters?.level) {
    query = query.eq('level', filters.level);
  }
  if (filters?.qtype) {
    if (filters.qtype === 'multiple_choice') {
      query = query.in('qtype', ['multiple_choice', 'multi_select']);
    } else {
      query = query.eq('qtype', filters.qtype);
    }
  }
  if (filters?.search) {
    query = query.ilike('title', `%${filters.search}%`);
  }

  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) {
    console.error('Error fetching questions:', error);
    return [];
  }
  return ((data as QuizQuestion[]) || []).map((q: any) => {
    const explanation = q.content?.explanation || q.explanation || null;
    const hint = q.content?.hint || q.hint || null;
    return {
      ...q,
      explanation,
      hint,
      content: {
        ...q.content,
        explanation,
        hint,
      },
    };
  });
}

export async function getQuizQuestionById(id: string): Promise<QuizQuestion | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('quiz_questions')
    .select('*')
    .eq('id', id)
    .single();
  if (error || !data) return null;
  const q = data as QuizQuestion;
  const explanation = q.content?.explanation || q.explanation || null;
  const hint = q.content?.hint || q.hint || null;
  return {
    ...q,
    explanation,
    hint,
    content: {
      ...q.content,
      explanation,
      hint,
    },
  };
}

export async function upsertQuizQuestion(
  question: Partial<QuizQuestion> & {
    title: string;
    level: CEFRLevel;
    qtype: QuestionType;
    content: any;
  }
): Promise<QuizQuestion | null> {
  const supabase = getSupabase();
  if (!supabase) return null;

  // Initialize CAT parameters if not explicitly provided
  const initialCatB =
    question.cat_b !== undefined ? question.cat_b : CEFR_DIFFICULTY_MAP[question.level] ?? 0.0;
  const initialCatA = question.cat_a !== undefined ? question.cat_a : 1.0;
  const initialCatC = question.cat_c !== undefined ? question.cat_c : 0.0;

  const contentObj = { ...(question.content || {}) };
  if (question.video_url !== undefined) {
    contentObj.video_url = question.video_url || undefined;
  }
  // Merge explanation & hint into content JSON
  if (question.explanation !== undefined || contentObj.explanation !== undefined) {
    const exp = question.explanation !== undefined ? question.explanation : contentObj.explanation;
    contentObj.explanation = exp ? String(exp).trim() : null;
  }
  if (question.hint !== undefined || contentObj.hint !== undefined) {
    const h = question.hint !== undefined ? question.hint : contentObj.hint;
    contentObj.hint = h ? String(h).trim() : null;
  }

  // If updating an existing question, diff and cleanup any replaced or removed media from R2/Supabase
  if (question.id) {
    try {
      const existing = await getQuizQuestionById(question.id);
      if (existing) {
        const oldMedia = extractAllQuestionMedia(existing);
        const newMedia = extractAllQuestionMedia({
          ...question,
          content: contentObj,
        });
        cleanupReplacedMedia(oldMedia, newMedia).catch((err) =>
          console.warn('Cleanup replaced media error on question update:', err?.message || err)
        );
      }
    } catch (diffErr: any) {
      console.warn('Media diff error on upsertQuizQuestion:', diffErr?.message || diffErr);
    }
  }

  const payload: any = {
    title: question.title.trim(),
    level: question.level,
    qtype: question.qtype,
    category_id: question.category_id || null,
    content: contentObj,
    explanation: contentObj.explanation || null,
    audio_url: question.audio_url || null,
    image_url: question.image_url || null,
    cat_a: initialCatA,
    cat_b: initialCatB,
    cat_c: initialCatC,
    updated_at: new Date().toISOString(),
  };

  if (question.id) payload.id = question.id;

  const { data, error } = await supabase
    .from('quiz_questions')
    .upsert(payload)
    .select()
    .single();

  if (error) {
    console.error('Error upserting question:', error);
    throw error;
  }
  const saved = data as QuizQuestion;
  const savedExplanation = saved.content?.explanation || saved.explanation || null;
  const savedHint = saved.content?.hint || saved.hint || null;
  return {
    ...saved,
    explanation: savedExplanation,
    hint: savedHint,
    content: {
      ...saved.content,
      explanation: savedExplanation,
      hint: savedHint,
    },
  };
}

export async function deleteQuizQuestion(id: string): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;

  // Cleanup all media associated with this question from R2 / Supabase Storage
  try {
    const existing = await getQuizQuestionById(id);
    if (existing) {
      const mediaList = extractAllQuestionMedia(existing);
      if (mediaList.length > 0) {
        await deleteMediaUrls(mediaList);
      }
    }
  } catch (mediaErr: any) {
    console.warn('Failed to cleanup media on question delete:', mediaErr?.message || mediaErr);
  }

  const { error } = await supabase.from('quiz_questions').delete().eq('id', id);
  if (error) {
    console.error('Error deleting question:', error);
    throw error;
  }
  return true;
}

// ==========================================
// QUIZ ACTIVITIES
// ==========================================

export async function getQuizActivity(activityId: string): Promise<ClassQuizActivity | null> {
  const supabase = getSupabase();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('class_quiz_activities')
    .select('*')
    .eq('id', activityId)
    .single();

  if (error || !data) return null;
  return data as ClassQuizActivity;
}

export async function getQuizActivityByCourseWork(
  classId: string,
  courseWorkId: string
): Promise<ClassQuizActivity | null> {
  const supabase = getSupabase();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('class_quiz_activities')
    .select('*')
    .eq('class_id', classId)
    .eq('course_work_id', courseWorkId)
    .single();

  if (error || !data) return null;
  return data as ClassQuizActivity;
}

export async function upsertQuizActivity(
  activity: Partial<ClassQuizActivity> & {
    class_id: string;
    title: string;
    parts: QuizPart[];
  }
): Promise<ClassQuizActivity | null> {
  const supabase = getSupabase();
  if (!supabase) return null;

  const payload: any = {
    class_id: String(activity.class_id),
    course_work_id: activity.course_work_id ? String(activity.course_work_id) : null,
    title: activity.title.trim(),
    description: activity.description || '',
    parts: activity.parts || [],
    time_limit_minutes: activity.time_limit_minutes || 0,
    passing_score: activity.passing_score || 0,
    config: activity.config || {},
    updated_at: new Date().toISOString(),
  };

  if (activity.id) payload.id = activity.id;

  const { data, error } = await supabase
    .from('class_quiz_activities')
    .upsert(payload)
    .select()
    .single();

  if (error) {
    console.error('Error upserting quiz activity:', error);
    throw error;
  }

  // Also maintain central registry class_extension_activities
  if (data?.course_work_id) {
    await supabase.from('class_extension_activities').upsert(
      {
        class_id: String(data.class_id),
        course_work_id: String(data.course_work_id),
        module_type: 'QUIZ',
        title: data.title,
        description: data.description,
        config: {
          activity_id: data.id,
          partsCount: data.parts?.length || 0,
          timeLimit: data.time_limit_minutes,
        },
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'class_id,course_work_id' }
    );
  }

  return data as ClassQuizActivity;
}

// ==========================================
// SUBMISSIONS & CAT CALIBRATION
// ==========================================

export async function recordQuizSubmission(submission: {
  class_id?: string;
  activity_id: string;
  student_id?: string;
  student_name?: string;
  student_email: string;
  answers: Record<string, any>;
  results: Record<string, any>;
  score: number;
  total_points: number;
}): Promise<QuizSubmission | null> {
  const supabase = getSupabase();
  if (!supabase) return null;

  // 1. Calculate estimated student ability (theta) from this submission's answered questions
  const answeredQuestionIds = Object.keys(submission.answers);
  const questions = await getQuizQuestions({ ids: answeredQuestionIds });

  const catResponses: Array<{ a: number; b: number; c: number; score: number }> = [];
  const questionMap = new Map<string, QuizQuestion>();
  questions.forEach((q) => questionMap.set(q.id, q));

  for (const qid of answeredQuestionIds) {
    const q = questionMap.get(qid);
    const result = submission.results[qid];
    if (q && result) {
      const qScore = result.score !== undefined ? result.score : result.isCorrect ? 1 : 0;
      catResponses.push({
        a: Number(q.cat_a) || 1.0,
        b: Number(q.cat_b) || 0.0,
        c: Number(q.cat_c) || 0.0,
        score: Math.max(0, Math.min(1, qScore)),
      });
    }
  }

  const { theta } = estimateAbilityMAP(catResponses, 0.0);

  // 2. Perform Online CAT Parameter Calibration on each question in Supabase
  for (const qid of answeredQuestionIds) {
    const q = questionMap.get(qid);
    const result = submission.results[qid];
    if (q && result) {
      const qScore = result.score !== undefined ? result.score : result.isCorrect ? 1 : 0;
      const calibration = calibrateItemOnline(
        Number(q.cat_b) || 0.0,
        Number(q.cat_a) || 1.0,
        Number(q.cat_c) || 0.0,
        q.times_answered || 0,
        theta,
        qScore
      );

      await supabase
        .from('quiz_questions')
        .update({
          cat_b: calibration.newB,
          times_answered: calibration.timesAnswered,
          times_correct: (q.times_correct || 0) + calibration.timesCorrectIncrement,
          updated_at: new Date().toISOString(),
        })
        .eq('id', q.id);
    }
  }

  // 3. Insert submission record
  const { data, error } = await supabase
    .from('quiz_submissions')
    .insert({
      class_id: submission.class_id || null,
      activity_id: submission.activity_id,
      student_id: submission.student_id || null,
      student_name: submission.student_name || null,
      student_email: submission.student_email,
      answers: submission.answers,
      results: submission.results,
      score: submission.score,
      total_points: submission.total_points,
      estimated_theta: theta,
      is_graded: true,
      updated_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) {
    console.error('Error inserting quiz submission:', error);
    throw error;
  }

  return data as QuizSubmission;
}

// ==========================================
// PLACEMENT TEST (ADAPTIVE TESTING)
// ==========================================

export async function getPlacementTestAttempts(filters?: {
  level?: string;
  status?: string;
  search?: string;
}): Promise<PlacementTestSession[]> {
  const supabase = getSupabase();
  if (!supabase) return [];

  let query = supabase
    .from('placement_tests')
    .select('*')
    .order('created_at', { ascending: false });

  if (filters?.level && filters.level !== 'ALL') {
    query = query.eq('estimated_level', filters.level);
  }
  if (filters?.status && filters.status !== 'ALL') {
    query = query.eq('status', filters.status);
  }
  if (filters?.search && filters.search.trim()) {
    const s = filters.search.trim();
    query = query.or(`candidate_number.ilike.%${s}%,student_name.ilike.%${s}%`);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Error fetching placement test attempts:', error);
    return [];
  }
  return ((data as PlacementTestSession[]) || []).map((att) => {
    const lastResp = att.responses && att.responses.length > 0
      ? att.responses[att.responses.length - 1]
      : null;
    return {
      ...att,
      confidence: lastResp?.confidence ?? (att.status === 'completed' ? 100 : 0),
      standard_error: lastResp?.standard_error,
    };
  });
}

export async function deletePlacementTestAttempt(id: string): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Database not configured');

  const { error } = await supabase
    .from('placement_tests')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting placement test attempt:', error);
    throw error;
  }
  return true;
}

export async function createPlacementCandidate(data: {
  candidate_number: string;
  student_name: string;
}): Promise<PlacementTestSession> {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Database not configured');

  const candidateNum = String(data.candidate_number || '').trim().replace(/\D/g, '').slice(0, 8);
  if (candidateNum.length !== 8) {
    throw new Error('Số báo danh phải bao gồm đúng 8 chữ số');
  }

  const name = String(data.student_name || '').trim();
  if (!name) {
    throw new Error('Vui lòng nhập tên thí sinh');
  }

  // Check if candidate number already exists
  const { data: existing } = await supabase
    .from('placement_tests')
    .select('id, candidate_number')
    .eq('candidate_number', candidateNum)
    .limit(1);

  if (existing && existing.length > 0) {
    throw new Error(`Số báo danh ${candidateNum} đã được cấp trước đó, vui lòng chọn số khác.`);
  }

  const { data: session, error } = await supabase
    .from('placement_tests')
    .insert({
      candidate_number: candidateNum,
      student_name: name,
      student_email: null,
      current_theta: 0.0,
      estimated_level: 'B1',
      questions_administered: [],
      responses: [],
      status: 'not_started',
      score: 0,
      started_at: null,
      completed_at: null,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating placement candidate:', error);
    throw error;
  }
  return session as PlacementTestSession;
}

export async function startPlacementTestSession(student: {
  candidate_number: string;
  self_rating?: number;
}): Promise<{ session: PlacementTestSession; firstQuestion: QuizQuestion | null }> {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Database not configured');

  const candidateNum = String(student.candidate_number || '').trim().replace(/\D/g, '').slice(0, 8);
  if (candidateNum.length !== 8) {
    throw new Error('Số báo danh phải bao gồm đúng 8 chữ số.');
  }

  // ONLY pre-issued candidate numbers registered in placement_tests are valid!
  const { data: existingList, error: findError } = await supabase
    .from('placement_tests')
    .select('*')
    .eq('candidate_number', candidateNum)
    .order('created_at', { ascending: false })
    .limit(1);

  if (findError) {
    console.error('Error querying candidate:', findError);
    throw findError;
  }

  if (!existingList || existingList.length === 0) {
    throw new Error('Số báo danh không hợp lệ hoặc chưa được giáo viên cấp. Vui lòng kiểm tra lại.');
  }

  const existingAttempt = existingList[0];

  if (existingAttempt.status === 'completed') {
    throw new Error('Số báo danh này đã hoàn thành bài kiểm tra. Mỗi số báo danh chỉ được làm bài 1 lần.');
  }

  // Map 1-5 stars to CEFR level & initial theta:
  // 1 star = Pre A1 (theta = -3.0)
  // 2 stars = A1 (theta = -2.0)
  // 3 stars = A2 (theta = -1.0)
  // 4 stars = B1 (theta = 0.0)
  // 5 stars = B2 (theta = 1.0)
  const star = Math.max(1, Math.min(5, Number(student.self_rating) || 1));
  const STAR_TO_LEVEL: Record<number, CEFRLevel> = {
    1: 'Pre A1',
    2: 'A1',
    3: 'A2',
    4: 'B1',
    5: 'B2',
  };
  const initialLevel: CEFRLevel = STAR_TO_LEVEL[star] || 'Pre A1';
  const initialTheta: number = CEFR_DIFFICULTY_MAP[initialLevel] ?? -3.0;

  const nowIso = new Date().toISOString();
  // Transition attempt to 'in_progress' and initialize CAT ability estimate
  const { data: session, error } = await supabase
    .from('placement_tests')
    .update({
      current_theta: initialTheta,
      estimated_level: initialLevel,
      questions_administered: [],
      responses: [],
      status: 'in_progress',
      score: 0,
      started_at: existingAttempt.started_at || nowIso,
      updated_at: nowIso,
    })
    .eq('id', existingAttempt.id)
    .select()
    .single();

  if (error) {
    console.error('Error starting placement test:', error);
    throw error;
  }

  // Fetch candidate questions from Question Bank
  const allQuestions = await getQuizQuestions();
  if (allQuestions.length === 0) {
    return { session: session as PlacementTestSession, firstQuestion: null };
  }

  // First prioritize questions matching the self-assessed initial level
  const matchingLevelQuestions = allQuestions.filter((q) => q.level === initialLevel);
  let firstQuestion: QuizQuestion | null = null;

  if (matchingLevelQuestions.length > 0) {
    const levelCatItems: CATItem[] = matchingLevelQuestions.map((q) => ({
      id: q.id,
      cat_a: Number(q.cat_a) || 1.0,
      cat_b: Number(q.cat_b) || initialTheta,
      cat_c: Number(q.cat_c) || 0.0,
      times_answered: q.times_answered || 0,
      times_correct: q.times_correct || 0,
    }));
    const selectedLevelItem = selectNextQuestionMFI(initialTheta, levelCatItems, new Set<string>());
    if (selectedLevelItem) {
      firstQuestion =
        matchingLevelQuestions.find((q) => q.id === selectedLevelItem.id) || matchingLevelQuestions[0];
    }
  }

  if (!firstQuestion) {
    const catItems: CATItem[] = allQuestions.map((q) => ({
      id: q.id,
      cat_a: Number(q.cat_a) || 1.0,
      cat_b: Number(q.cat_b) || 0.0,
      cat_c: Number(q.cat_c) || 0.0,
      times_answered: q.times_answered || 0,
      times_correct: q.times_correct || 0,
    }));

    const selectedItem = selectNextQuestionMFI(initialTheta, catItems, new Set<string>());
    firstQuestion = selectedItem
      ? allQuestions.find((q) => q.id === selectedItem.id) || null
      : allQuestions[0];
  }

  return {
    session: {
      ...(session as PlacementTestSession),
      confidence: 0,
      standard_error: 1.0,
    },
    firstQuestion,
  };
}

export async function processPlacementAnswer(
  sessionId: string,
  questionId: string,
  studentAnswer: any,
  isCorrect: boolean,
  score: number // 0 to 1
): Promise<{
  session: PlacementTestSession;
  nextQuestion: QuizQuestion | null;
  isComplete: boolean;
  finalLevel?: CEFRLevel;
}> {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Database not configured');

  // 1. Fetch current session
  const { data: sessionData, error: sessionErr } = await supabase
    .from('placement_tests')
    .select('*')
    .eq('id', sessionId)
    .single();

  if (sessionErr || !sessionData) {
    throw new Error('Placement test session not found');
  }

  const session = sessionData as PlacementTestSession;
  const thetaBefore = Number(session.current_theta) || 0.0;

  // 2. Fetch answered question
  const question = await getQuizQuestionById(questionId);
  const qA = Number(question?.cat_a) || 1.0;
  const qB = Number(question?.cat_b) || 0.0;
  const qC = Number(question?.cat_c) || 0.0;

  // 3. Update response history with individual question parameters
  const newResponseItem = {
    question_id: questionId,
    a: qA,
    b: qB,
    c: qC,
    student_answer: studentAnswer,
    is_correct: isCorrect,
    score,
    theta_before: thetaBefore,
    theta_after: thetaBefore, // will update below
  };

  const updatedResponses = [...(session.responses || []), newResponseItem];
  const updatedAdministered = [...(session.questions_administered || []), questionId];

  // 4. Estimate new theta using EduCAT MAP with individual question parameters
  const mapResponses = updatedResponses.map((r: any) => ({
    a: r.a ?? qA,
    b: r.b ?? qB,
    c: r.c ?? qC,
    score: r.score,
  }));

  const { theta: newTheta, standardError } = estimateAbilityMAP(mapResponses, thetaBefore);
  const newLevel = thetaToCEFR(newTheta);

  // 5. Online Calibration of the answered question
  if (question) {
    const calibration = calibrateItemOnline(
      qB,
      qA,
      qC,
      question.times_answered || 0,
      newTheta,
      score
    );

    await supabase
      .from('quiz_questions')
      .update({
        cat_b: calibration.newB,
        times_answered: calibration.timesAnswered,
        times_correct: (question.times_correct || 0) + calibration.timesCorrectIncrement,
        updated_at: new Date().toISOString(),
      })
      .eq('id', question.id);
  }

  // 6. Check stopping criteria:
  // - Minimum CAT_MIN_QUESTIONS (15 questions)
  // - Reached standardError <= CAT_TARGET_SE (0.35) OR maximum CAT_MAX_QUESTIONS (30 questions)
  const totalQuestionsAnswered = updatedAdministered.length;
  const isComplete =
    totalQuestionsAnswered >= CAT_MAX_QUESTIONS ||
    (totalQuestionsAnswered >= CAT_MIN_QUESTIONS && standardError <= CAT_TARGET_SE);

  const confidenceLevel = calculateCATConfidence(
    newTheta,
    standardError,
    totalQuestionsAnswered,
    thetaBefore,
    isComplete
  );

  // Update the last response with theta_after, standard_error, and confidence
  updatedResponses[updatedResponses.length - 1].theta_after = newTheta;
  (updatedResponses[updatedResponses.length - 1] as any).standard_error = standardError;
  (updatedResponses[updatedResponses.length - 1] as any).confidence = confidenceLevel;

  let nextQuestion: QuizQuestion | null = null;

  if (!isComplete) {
    // Select next optimal question using MFI
    const allQuestions = await getQuizQuestions();
    const administeredSet = new Set(updatedAdministered);
    const availableItems: CATItem[] = allQuestions.map((q) => ({
      id: q.id,
      cat_a: Number(q.cat_a) || 1.0,
      cat_b: Number(q.cat_b) || 0.0,
      cat_c: Number(q.cat_c) || 0.0,
      times_answered: q.times_answered || 0,
      times_correct: q.times_correct || 0,
    }));

    const nextItem = selectNextQuestionMFI(newTheta, availableItems, administeredSet);
    if (nextItem) {
      nextQuestion = allQuestions.find((q) => q.id === nextItem.id) || null;
    }
    // If no more questions available in bank, finish
    if (!nextQuestion) {
      const finalSession: PlacementTestSession = {
        ...session,
        status: 'completed',
        current_theta: newTheta,
        estimated_level: newLevel,
        confidence: 100,
        standard_error: standardError,
        questions_administered: updatedAdministered,
        responses: updatedResponses,
      };

      return {
        session: finalSession,
        nextQuestion: null,
        isComplete: true,
        finalLevel: newLevel,
      };
    }
  }

  const nowIso = new Date().toISOString();
  // 7. Persist updated placement test state
  const updatedTotalScore = updatedResponses.filter((r) => r.is_correct).length;
  const { data: updatedSession, error: updateErr } = await supabase
    .from('placement_tests')
    .update({
      current_theta: newTheta,
      estimated_level: newLevel,
      questions_administered: updatedAdministered,
      responses: updatedResponses,
      status: isComplete ? 'completed' : 'in_progress',
      score: updatedTotalScore,
      completed_at: isComplete ? nowIso : null,
      updated_at: nowIso,
    })
    .eq('id', sessionId)
    .select()
    .single();

  if (updateErr) {
    console.error('Error updating placement test session:', updateErr);
  }

  const finalReturnedSession: PlacementTestSession = {
    ...((updatedSession as PlacementTestSession) || session),
    confidence: confidenceLevel,
    standard_error: standardError,
  };

  return {
    session: finalReturnedSession,
    nextQuestion,
    isComplete,
    finalLevel: newLevel,
  };
}
