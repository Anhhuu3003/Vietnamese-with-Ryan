import { NextRequest, NextResponse } from 'next/server';
import { getSupabase } from '@/lib/supabase';
import {
  getWords,
  getTopicDescendantIds,
  ensureStudentNotebookForActivity,
  getStudentNotebook,
} from '@/lib/flashcards-db';
import { queryD1 } from '@/lib/cloudflare-d1';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const activityId = searchParams.get('activity_id') || searchParams.get('activityId') || searchParams.get('activity');
    const email = searchParams.get('email');
    const studentName = searchParams.get('name');
    const isTeacher = searchParams.get('isTeacher') === 'true';

    if (!activityId) {
      return NextResponse.json({ error: 'Thiếu activity_id' }, { status: 400 });
    }

    const supabase = getSupabase();
    let activityMeta: any = null;

    if (supabase) {
      // 1. Try finding by course_work_id
      const { data: actByCw } = await supabase
        .from('class_extension_activities')
        .select('*')
        .eq('course_work_id', activityId)
        .eq('module_type', 'FLASHCARD')
        .maybeSingle();

      if (actByCw) {
        activityMeta = actByCw;
      } else {
        // 2. Try finding by config->token or id
        const { data: allActs } = await supabase
          .from('class_extension_activities')
          .select('*')
          .eq('module_type', 'FLASHCARD');

        const found = allActs?.find(
          (a: any) =>
            a.id === activityId ||
            a.course_work_id === activityId ||
            a.config?.token === activityId
        );
        if (found) {
          activityMeta = found;
        }
      }
    }

    const resolvedActivityId = activityMeta?.course_work_id || activityId;
    const classId = activityMeta?.class_id || null;
    const title = activityMeta?.title || 'Sổ tay Flashcards';
    const description = activityMeta?.description || '';

    // Collect words for this activity
    const wordIdSet = new Set<string>();

    if (activityMeta?.config?.flashcardWordIds && Array.isArray(activityMeta.config.flashcardWordIds)) {
      activityMeta.config.flashcardWordIds.forEach((id: string) => wordIdSet.add(id));
    }

    if (activityMeta?.config?.flashcardTopicId) {
      try {
        const descIds = await getTopicDescendantIds(activityMeta.config.flashcardTopicId);
        const allW = await getWords();
        allW.filter((w) => descIds.includes(w.topic_id)).forEach((w) => wordIdSet.add(w.id));
      } catch (tErr) {
        console.warn('Error resolving topic words for activity:', tErr);
      }
    }

    // Also look up any words previously assigned to this activity in D1
    const { data: d1NotebookWords } = await queryD1<{ word_id: string }>(
      'SELECT DISTINCT word_id FROM flashcard_student_notebooks WHERE activity_id = ?',
      [resolvedActivityId]
    );
    if (d1NotebookWords && d1NotebookWords.length > 0) {
      d1NotebookWords.forEach((r) => wordIdSet.add(r.word_id));
    }

    const allWords = await getWords();
    const activityWords = allWords.filter((w) => wordIdSet.has(w.id));

    // If student email is provided and not teacher preview, ensure notebook records exist
    let studentNotebookItems: any[] = [];
    if (email && !isTeacher) {
      if (activityWords.length > 0) {
        await ensureStudentNotebookForActivity(
          email,
          resolvedActivityId,
          classId,
          activityWords,
          studentName
        );
      }
      studentNotebookItems = await getStudentNotebook(email, 'all', resolvedActivityId);
    }

    return NextResponse.json({
      success: true,
      activityId: resolvedActivityId,
      classId,
      title,
      description,
      words: activityWords,
      studentNotebookItems,
    });
  } catch (error: any) {
    console.error('Error fetching flashcard activity:', error);
    return NextResponse.json({ error: error.message || 'Lỗi khi tải hoạt động flashcards' }, { status: 500 });
  }
}
