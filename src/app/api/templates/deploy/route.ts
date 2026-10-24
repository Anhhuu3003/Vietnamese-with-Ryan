import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import {
  createNewCourse,
  createTopic,
  createCourseWorkItem,
  createMaterialItem,
  getCourseDetails,
} from '@/lib/google-classroom';
import { getSupabase } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập Google' }, { status: 401 });
    }
    const auth = await getAuthenticatedClient(session);
    if (!auth) {
      return NextResponse.json({ error: 'Chưa đăng nhập Google' }, { status: 401 });
    }

    const body = await req.json();
    const { templateId, step = 'ALL', courseId, name, section, level, room, description } = body;
    if (!templateId) {
      return NextResponse.json({ error: 'Thiếu templateId' }, { status: 400 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // 1. Fetch template class with topics & activities
    const { data: template, error: tmplError } = await supabase
      .from('template_classes')
      .select('*, template_topics(*), template_activities(*)')
      .eq('id', templateId)
      .single();

    if (tmplError || !template) {
      return NextResponse.json({ error: 'Không tìm thấy template khóa học' }, { status: 404 });
    }

    let targetCourseId = courseId;
    let createdCourse = null;

    // STEP A: CREATE COURSE
    if (step === 'CREATE_COURSE' || step === 'ALL') {
      const courseName = (name && name.trim()) ? name.trim() : template.title;
      const courseSection = section !== undefined ? (section ? section.trim() : undefined) : (template.section || undefined);
      const courseDesc = description !== undefined ? (description ? description.trim() : undefined) : (template.description || undefined);
      const courseRoom = room && room.trim() ? room.trim() : undefined;
      const courseHeading = level && level.trim() ? level.trim() : undefined;

      createdCourse = await createNewCourse(auth, {
        name: courseName,
        section: courseSection,
        descriptionHeading: courseHeading,
        description: courseDesc,
        room: courseRoom,
      });

      targetCourseId = createdCourse.id;

      if (step === 'CREATE_COURSE') {
        return NextResponse.json({
          success: true,
          course: createdCourse,
          gradeCategories: template.grade_categories || [],
        });
      }
    }

    if (!targetCourseId) {
      return NextResponse.json({ error: 'Thiếu courseId để tạo hoạt động' }, { status: 400 });
    }

    // STEP B: CREATE ACTIVITIES IN DRAFT STATE
    // Check if teacher configured grade categories in Google Classroom
    let classroomGradeCategories: any[] = [];
    try {
      const liveCourse = await getCourseDetails(auth, targetCourseId);
      classroomGradeCategories = liveCourse.gradebookSettings?.gradeCategories || [];
    } catch (gcErr) {
      console.warn('Could not fetch live course gradebook settings:', gcErr);
    }

    const topicMap: { [templateTopicId: string]: string } = {};

    // 1. Create topics in Google Classroom
    const topics = template.template_topics || [];
    topics.sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0));
    for (const t of topics) {
      try {
        const topicName = t.name || t.title;
        if (topicName) {
          const createdTopic = await createTopic(auth, targetCourseId, topicName);
          topicMap[t.id] = createdTopic.id;
        }
      } catch (e) {
        console.warn('Failed to create topic during deployment:', t.name || t.title, e);
      }
    }

    // 2. Create activities in Google Classroom with state: 'DRAFT'
    const activities = template.template_activities || [];
    activities.sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0));
    for (const act of activities) {
      try {
        const classroomTopicId = act.template_topic_id ? topicMap[act.template_topic_id] : undefined;
        const isMaterial = act.work_type === 'MATERIAL' || act.type === 'material';
        const isQuestion = act.work_type === 'QUESTION' || act.type === 'question';

        if (isMaterial) {
          await createMaterialItem(auth, targetCourseId, {
            title: act.title,
            description: act.description || undefined,
            topicId: classroomTopicId,
            state: 'DRAFT',
          });
        } else {
          const createdWork = await createCourseWorkItem(auth, targetCourseId, {
            title: act.title,
            description: act.description || undefined,
            maxPoints: act.max_points !== undefined && act.max_points !== null ? Number(act.max_points) : 100,
            workType: isQuestion ? 'SHORT_ANSWER_QUESTION' : 'ASSIGNMENT',
            topicId: classroomTopicId,
            state: 'DRAFT',
          });

          // Save coursework settings (session mapping & grade category) to template_coursework_settings
          const sessionTarget = act.session_number || act.due_days_offset || 1;
          const matchedCat = act.grade_category_name
            ? classroomGradeCategories.find(
                (c: any) => c.name?.toLowerCase().trim() === act.grade_category_name?.toLowerCase().trim()
              )
            : null;

          try {
            await supabase.from('template_coursework_settings').upsert({
              class_id: targetCourseId,
              course_work_id: createdWork.id,
              session_number: sessionTarget,
              grade_category_id: matchedCat?.id || null,
              grade_category_name: act.grade_category_name || null,
            }, { onConflict: 'class_id,course_work_id' });
          } catch (cgErr) {
            console.warn('Could not save coursework settings on deploy:', cgErr);
          }
        }
      } catch (actErr) {
        console.warn('Failed to create activity during deployment:', act.title, actErr);
      }
    }

    return NextResponse.json({
      success: true,
      course: createdCourse || { id: targetCourseId },
      activitiesCount: activities.length,
      gradeCategories: template.grade_categories || [],
    });
  } catch (err: any) {
    console.error('Template deploy error:', err);
    return NextResponse.json(
      { error: err.message || 'Không thể tạo khóa học trên Google Classroom' },
      { status: 500 }
    );
  }
}
