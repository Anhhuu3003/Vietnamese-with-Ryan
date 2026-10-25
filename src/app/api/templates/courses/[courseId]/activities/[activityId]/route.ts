import { getSupabase } from '@/lib/supabase';
import { getCurrentSession } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; activityId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Chỉ giáo viên mới có quyền cập nhật hoạt động mẫu' }, { status: 403 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    const { courseId, activityId } = params;
    const body = await req.json();
    const updateData: any = {};

    if (body.title !== undefined) updateData.title = body.title.trim();
    if (body.description !== undefined) updateData.description = body.description;
    if (body.work_type !== undefined) updateData.work_type = body.work_type.toUpperCase();
    if (body.max_points !== undefined) updateData.max_points = Number(body.max_points);
    if (body.template_topic_id !== undefined) updateData.template_topic_id = body.template_topic_id || null;
    if (body.grade_category_name !== undefined) updateData.grade_category_name = body.grade_category_name;
    if (body.due_days_offset !== undefined) updateData.due_days_offset = Number(body.due_days_offset);
    if (body.session_number !== undefined) updateData.session_number = Number(body.session_number);
    if (body.mod_type !== undefined) updateData.mod_type = body.mod_type;
    if (body.content_payload !== undefined) updateData.content_payload = body.content_payload;
    if (body.order_index !== undefined) updateData.order_index = Number(body.order_index);

    const { data, error } = await supabase
      .from('template_activities')
      .update(updateData)
      .eq('id', activityId)
      .eq('template_course_id', courseId)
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

export async function DELETE(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; activityId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Chỉ giáo viên mới có quyền xóa hoạt động mẫu' }, { status: 403 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    const { courseId, activityId } = params;
    const { error } = await supabase
      .from('template_activities')
      .delete()
      .eq('id', activityId)
      .eq('template_course_id', courseId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, deletedId: activityId });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
