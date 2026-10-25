import { getSupabase } from '@/lib/supabase';
import { getCurrentSession } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Chỉ giáo viên mới có quyền tạo hoạt động mẫu' }, { status: 403 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    const { courseId } = params;
    const body = await req.json();
    const {
      title,
      description,
      work_type,
      max_points,
      template_topic_id,
      grade_category_name,
      due_days_offset,
      session_number,
      mod_type,
      content_payload,
      order_index,
    } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Tiêu đề hoạt động không được để trống' }, { status: 400 });
    }

    const normalizedWorkType = (work_type || 'ASSIGNMENT').toUpperCase();

    const { data, error } = await supabase
      .from('template_activities')
      .insert({
        template_course_id: courseId,
        template_topic_id: template_topic_id || null,
        title: title.trim(),
        description: description || '',
        work_type: normalizedWorkType,
        max_points: max_points !== undefined && max_points !== null ? Number(max_points) : 100,
        grade_category_name: grade_category_name || null,
        due_days_offset: due_days_offset !== undefined ? Number(due_days_offset) : 7,
        session_number: session_number !== undefined ? Number(session_number) : (due_days_offset !== undefined ? Number(due_days_offset) : 1),
        mod_type: mod_type || null,
        content_payload: content_payload || {},
        order_index: order_index !== undefined ? Number(order_index) : 0,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, activity: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
