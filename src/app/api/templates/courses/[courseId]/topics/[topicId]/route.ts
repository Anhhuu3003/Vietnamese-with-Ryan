import { getSupabase } from '@/lib/supabase';
import { getCurrentSession } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; topicId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Chỉ giáo viên mới có quyền cập nhật chủ đề mẫu' }, { status: 403 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    const { courseId, topicId } = params;
    const body = await req.json();
    const updateData: any = {};

    if (body.name !== undefined) updateData.name = body.name.trim();
    if (body.order_index !== undefined) updateData.order_index = Number(body.order_index);

    const { data, error } = await supabase
      .from('template_topics')
      .update(updateData)
      .eq('id', topicId)
      .eq('template_course_id', courseId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, topic: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; topicId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Chỉ giáo viên mới có quyền xóa chủ đề mẫu' }, { status: 403 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    const { courseId, topicId } = params;

    // Delete activities inside topic or set their template_topic_id to null
    // Foreign key has ON DELETE SET NULL, but if caller requested delete, we can let foreign key handle it or delete topic directly
    const { error } = await supabase
      .from('template_topics')
      .delete()
      .eq('id', topicId)
      .eq('template_course_id', courseId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, deletedId: topicId });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
