import { NextRequest, NextResponse } from 'next/server';
import { assignWordsToStudents, getTopicDescendantIds, getWords } from '@/lib/flashcards-db';
import { getSupabase } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { wordIds, topicId, classId, activityId, students } = body;

    if (!students || !Array.isArray(students) || students.length === 0) {
      return NextResponse.json({ error: 'Danh sách học sinh không được để trống' }, { status: 400 });
    }

    if (!topicId && (!wordIds || wordIds.length === 0)) {
      return NextResponse.json({ error: 'Vui lòng chọn từ vựng hoặc chủ đề để giao' }, { status: 400 });
    }

    const result = await assignWordsToStudents({
      wordIds,
      topicId,
      classId,
      activityId,
      students,
    });

    // Also persist assigned words to class_extension_activities config in Supabase
    if (activityId && classId) {
      try {
        const supabase = getSupabase();
        if (supabase) {
          let assignedWordIds: string[] = wordIds || [];
          if ((!assignedWordIds || assignedWordIds.length === 0) && topicId) {
            const descIds = await getTopicDescendantIds(topicId);
            const allW = await getWords();
            assignedWordIds = allW.filter((w) => descIds.includes(w.topic_id)).map((w) => w.id);
          }

          const { data: ext } = await supabase
            .from('class_extension_activities')
            .select('config')
            .eq('class_id', classId)
            .eq('course_work_id', activityId)
            .maybeSingle();

          const existingWordIds: string[] = ext?.config?.flashcardWordIds || [];
          const mergedWordIds = Array.from(new Set([...existingWordIds, ...assignedWordIds]));

          await supabase
            .from('class_extension_activities')
            .update({
              config: {
                ...(ext?.config || {}),
                flashcardTopicId: topicId || ext?.config?.flashcardTopicId || null,
                flashcardWordIds: mergedWordIds,
              },
              updated_at: new Date().toISOString(),
            })
            .eq('class_id', classId)
            .eq('course_work_id', activityId);
        }
      } catch (dbErr) {
        console.warn('Could not update class_extension_activities config:', dbErr);
      }
    }

    return NextResponse.json({
      success: true,
      assignedCount: result.assignedCount,
      studentsCount: result.studentsCount,
      message: `Đã giao thành công ${result.assignedCount} thẻ từ vựng cho ${result.studentsCount} học sinh.`,
    });
  } catch (error: any) {
    console.error('Error assigning flashcards:', error);
    return NextResponse.json({ error: error.message || 'Lỗi khi giao từ vựng' }, { status: 500 });
  }
}
