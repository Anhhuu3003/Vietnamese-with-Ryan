import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { createCourseWorkItem, getCourseWorkList } from '@/lib/google-classroom';
import { getSupabase } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { courseId: string } }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Chưa đăng nhập. Vui lòng đăng nhập bằng Google trước.' },
        { status: 401 }
      );
    }

    const courseId = params.courseId;
    const auth = await getAuthenticatedClient(session);
    const coursework = await getCourseWorkList(auth, courseId);

    // Sync to Supabase if configured
    let supabaseSynced = false;
    const supabase = getSupabase();
    if (supabase && coursework.length > 0) {
      try {
        const { error } = await supabase.from('course_works').upsert(
          coursework.map((w) => ({
            id: w.id,
            course_id: courseId,
            topic_id: w.topicId || null,
            title: w.title,
            description: w.description,
            max_points: w.maxPoints,
            work_type: w.workType,
            state: w.state,
            alternate_link: w.alternateLink,
            synced_at: new Date().toISOString(),
          })),
          { onConflict: 'id' }
        );
        if (!error) {
          supabaseSynced = true;
        }
      } catch (dbErr) {
        console.warn('Supabase coursework sync exception:', dbErr);
      }
    }

    return NextResponse.json({
      coursework,
      count: coursework.length,
      supabaseSynced,
    });
  } catch (error: any) {
    console.error('Fetch coursework error:', error);
    return NextResponse.json(
      { error: 'Lỗi đồng bộ hoạt động/bài tập từ Google Classroom', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { courseId: string } }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const courseId = params.courseId;
    const body = await req.json();
    const { title, description, maxPoints, workType, topicId, choices, link } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Tiêu đề hoạt động không được để trống' }, { status: 400 });
    }

    const auth = await getAuthenticatedClient(session);
    const created = await createCourseWorkItem(auth, courseId, {
      title: title.trim(),
      description: description || '',
      maxPoints: maxPoints !== undefined ? Number(maxPoints) : 100,
      workType: workType || 'ASSIGNMENT',
      topicId: topicId || undefined,
      choices: choices || undefined,
      link: link || undefined,
    });

    // Save to Supabase if configured
    const supabase = getSupabase();
    if (supabase) {
      try {
        await supabase.from('course_works').upsert(
          {
            id: created.id,
            course_id: courseId,
            topic_id: created.topicId || topicId || null,
            title: created.title,
            description: created.description,
            max_points: created.maxPoints,
            work_type: created.workType,
            state: created.state,
            alternate_link: created.alternateLink,
            synced_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );
      } catch (dbErr) {
        console.warn('Supabase create coursework exception:', dbErr);
      }
    }

    return NextResponse.json({
      success: true,
      coursework: created,
    });
  } catch (error: any) {
    console.error('Create coursework error:', error);
    return NextResponse.json(
      { error: 'Không thể tạo hoạt động trên Google Classroom', details: error.message },
      { status: 500 }
    );
  }
}
