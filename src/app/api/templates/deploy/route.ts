import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { createNewCourse, createTopic, createCourseWorkItem, createMaterialItem } from '@/lib/google-classroom';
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
    const { templateId, name, section, level, room, description } = body;
    if (!templateId) {
      return NextResponse.json({ error: 'Thiếu templateId' }, { status: 400 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // 1. Fetch template course with topics & activities
    const { data: template, error: tmplError } = await supabase
      .from('template_courses')
      .select('*, template_topics(*, template_activities(*))')
      .eq('id', templateId)
      .single();

    if (tmplError || !template) {
      return NextResponse.json({ error: 'Không tìm thấy template khóa học' }, { status: 404 });
    }

    // 2. Create the course in Google Classroom with custom deploy configurations
    const courseName = (name && name.trim()) ? name.trim() : template.title;
    const courseSection = section !== undefined ? (section ? section.trim() : undefined) : (template.section || undefined);
    const courseDesc = description !== undefined ? (description ? description.trim() : undefined) : (template.description || undefined);
    const courseRoom = room && room.trim() ? room.trim() : undefined;
    const courseHeading = level && level.trim() ? level.trim() : undefined;

    const createdCourse = await createNewCourse(auth, {
      name: courseName,
      section: courseSection,
      descriptionHeading: courseHeading,
      description: courseDesc,
      room: courseRoom,
    });

    const topicMap: { [templateTopicId: string]: string } = {};

    // 3. Create topics in Google Classroom
    if (template.template_topics && template.template_topics.length > 0) {
      for (const t of template.template_topics) {
        try {
          const createdTopic = await createTopic(auth, createdCourse.id, t.title);
          topicMap[t.id] = createdTopic.id;
        } catch (e) {
          console.warn('Failed to create topic during deployment:', t.title, e);
        }
      }

      // 4. Create activities inside topics
      for (const t of template.template_topics) {
        const classroomTopicId = topicMap[t.id];
        if (t.template_activities && t.template_activities.length > 0) {
          for (const act of t.template_activities) {
            try {
              if (act.type === 'material') {
                await createMaterialItem(auth, createdCourse.id, {
                  title: act.title,
                  description: act.description || undefined,
                  topicId: classroomTopicId,
                });
              } else {
                await createCourseWorkItem(auth, createdCourse.id, {
                  title: act.title,
                  description: act.description || undefined,
                  maxPoints: act.max_points !== undefined && act.max_points !== null ? Number(act.max_points) : 100,
                  workType: act.type === 'question' ? 'SHORT_ANSWER_QUESTION' : 'ASSIGNMENT',
                  topicId: classroomTopicId,
                });
              }
            } catch (actErr) {
              console.warn('Failed to create activity during deployment:', act.title, actErr);
            }
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      course: createdCourse,
    });
  } catch (err: any) {
    console.error('Template deploy error:', err);
    return NextResponse.json(
      { error: err.message || 'Không thể tạo khóa học trên Google Classroom' },
      { status: 500 }
    );
  }
}
