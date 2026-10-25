import { getSupabase } from '@/lib/supabase';
import { getCurrentSession } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Chỉ giáo viên mới có quyền tạo chủ đề mẫu' }, { status: 403 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    const { courseId } = params;
    const body = await req.json();
    const { name, order_index } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Tên chủ đề không được để trống' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('template_topics')
      .insert({
        template_course_id: courseId,
        name: name.trim(),
        order_index: order_index !== undefined ? Number(order_index) : 0,
      })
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
