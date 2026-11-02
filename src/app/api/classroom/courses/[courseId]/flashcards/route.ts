import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession, getAuthenticatedClient, getAppUrl } from '@/lib/auth';
import { createMaterialItem } from '@/lib/google-classroom';
import { getSupabase } from '@/lib/supabase';
import { assignWordsToStudents, getTopicDescendantIds, getWords } from '@/lib/flashcards-db';
import { queryD1 } from '@/lib/cloudflare-d1';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId } = params;
    const { searchParams } = new URL(req.url);
    const activityId = searchParams.get('activityId');
    const token = searchParams.get('token');

    // If token lookup is requested
    if (token) {
      const supabase = getSupabase();
      if (supabase) {
        const { data: activities } = await supabase
          .from('class_extension_activities')
          .select('*')
          .eq('class_id', courseId)
          .eq('module_type', 'FLASHCARD');

        const found = activities?.find((a: any) => a.config?.token === token);
        if (found) {
          return NextResponse.json({
            success: true,
            activityId: found.course_work_id,
            activity: found,
          });
        }
      }
    }

    // If activityId is requested, return flashcard data for this activity
    if (activityId) {
      // 1. Get words assigned to this activity from Cloudflare D1 (Rule 11)
      const { data: d1Notebooks } = await queryD1(
        `SELECT DISTINCT word_id FROM flashcard_student_notebooks WHERE activity_id = ?`,
        [activityId]
      );

      const d1WordIds: string[] = (d1Notebooks || []).map((n: any) => n.word_id);
      let mergedWordIds = new Set<string>(d1WordIds);
      let activityMeta: any = null;

      // 2. Also check class_extension_activities registry for configured words or topics
      const supabase = getSupabase();
      if (supabase) {
        const { data: ext } = await supabase
          .from('class_extension_activities')
          .select('*')
          .eq('class_id', courseId)
          .eq('course_work_id', activityId)
          .maybeSingle();

        if (ext) {
          activityMeta = ext;
          if (ext.config?.flashcardWordIds && Array.isArray(ext.config.flashcardWordIds)) {
            ext.config.flashcardWordIds.forEach((id: string) => mergedWordIds.add(id));
          }
          if (ext.config?.flashcardTopicId) {
            try {
              const descIds = await getTopicDescendantIds(ext.config.flashcardTopicId);
              const allW = await getWords();
              allW.filter((w) => descIds.includes(w.topic_id)).forEach((w) => mergedWordIds.add(w.id));
            } catch (tErr) {
              console.warn('Failed to resolve topic words:', tErr);
            }
          }
        }
      }

      // 3. Fetch words from D1
      const allWords = await getWords();
      const activityWords = allWords.filter((w) => mergedWordIds.has(w.id));

      // 4. Get student progress for this activity from Cloudflare D1
      const { data: d1Progress } = await queryD1(
        `SELECT student_id, student_name, student_email, box, next_review_at, last_reviewed_at, consecutive_correct, total_reviews
         FROM flashcard_student_notebooks WHERE activity_id = ?`,
        [activityId]
      );

      const studentProgress = d1Progress || [];

      return NextResponse.json({
        success: true,
        title: activityMeta?.title || 'Sổ tay Flashcards',
        words: activityWords,
        studentProgress,
      });
    }

    // Otherwise return list of flashcard extension activities for this class
    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase unavailable' }, { status: 500 });
    }

    const { data: activities, error } = await supabase
      .from('class_extension_activities')
      .select('*')
      .eq('class_id', courseId)
      .eq('module_type', 'FLASHCARD');

    if (error) throw error;

    return NextResponse.json({ success: true, activities: activities || [] });
  } catch (err: any) {
    console.error('Flashcard class GET error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi tải hoạt động flashcards' }, { status: 500 });
  }
}

export async function POST(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId } = params;
    const body = await req.json();
    const {
      title,
      description,
      classroomTopicId,
      flashcardTopicId,
      flashcardWordIds,
      students,
    } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Tiêu đề không được để trống' }, { status: 400 });
    }

    // Determine the base app URL for attachment link
    const origin = req.headers.get('origin');
    const host = req.headers.get('host');
    let baseUrl = origin;
    if (!baseUrl && host) {
      const proto = req.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
      baseUrl = `${proto}://${host}`;
    }
    if (!baseUrl) {
      baseUrl = getAppUrl();
    }

    const token = `fc_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const attachUrl = `${baseUrl}/flashcards?activity_id=${token}`;

    // 1. Create Google Classroom Material Item with ATTACHED LINK
    // (Lưu ý: Link được đính kèm dạng attach qua trường materials, không dán link vào description/instructions)
    const auth = await getAuthenticatedClient(session);
    const material = await createMaterialItem(auth, courseId, {
      title: title.trim(),
      description: (description !== undefined && description !== null) ? description.trim() : '',
      topicId: classroomTopicId || undefined,
      link: attachUrl,
      state: 'PUBLISHED',
    });

    const materialId = material.id;
    if (!materialId) {
      throw new Error('Google Classroom did not return material ID');
    }

    const finalAttachUrl = `${baseUrl}/flashcards?activity_id=${materialId}`;

    // 2. Register in class_extension_activities central registry
    const supabase = getSupabase();
    if (supabase) {
      await supabase.from('class_extension_activities').upsert(
        {
          class_id: courseId,
          course_work_id: materialId,
          module_type: 'FLASHCARD',
          title: title.trim(),
          description: (description !== undefined && description !== null) ? description.trim() : '',
          config: {
            token,
            attachUrl: finalAttachUrl,
            flashcardTopicId: flashcardTopicId || null,
            flashcardWordIds: flashcardWordIds || [],
          },
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'class_id,course_work_id' }
      );
    }

    // 3. Optional: Assign words to students in D1 & Supabase if provided
    let assignedCount = 0;
    let studentsCount = 0;
    if (students && Array.isArray(students) && students.length > 0 && (flashcardTopicId || (flashcardWordIds && flashcardWordIds.length > 0))) {
      const assignResult = await assignWordsToStudents({
        topicId: flashcardTopicId || undefined,
        wordIds: !flashcardTopicId ? flashcardWordIds : undefined,
        classId: courseId,
        activityId: materialId,
        students,
      });
      assignedCount = assignResult.assignedCount;
      studentsCount = assignResult.studentsCount;
    }

    return NextResponse.json({
      success: true,
      material,
      activityId: materialId,
      assignedCount,
      studentsCount,
      message: `Đã tạo hoạt động Flashcards trên Google Classroom thành công!`,
    });
  } catch (err: any) {
    console.error('Create flashcard activity error:', err);
    return NextResponse.json(
      { error: err.message || 'Lỗi khi tạo hoạt động Flashcards' },
      { status: 500 }
    );
  }
}
