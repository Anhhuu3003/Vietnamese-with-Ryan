import { getSupabase } from '@/lib/supabase';
import { getCurrentSession } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    const { courseId } = params;
    const { data: template, error } = await supabase
      .from('template_classes')
      .select('*, created_by_user:users(id, name, email, avatar_url), template_topics(*), template_activities(*)')
      .eq('id', courseId)
      .single();

    if (error || !template) {
      return NextResponse.json({ error: 'Không tìm thấy khóa học mẫu' }, { status: 404 });
    }

    return NextResponse.json({ success: true, template });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Chỉ giáo viên mới có quyền chỉnh sửa khóa học mẫu' }, { status: 403 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    const { courseId } = params;
    const body = await req.json();
    const updateData: any = { updated_at: new Date().toISOString() };

    if (body.title !== undefined) updateData.title = body.title.trim();
    if (body.code !== undefined) updateData.code = body.code ? body.code.trim() : null;
    if (body.section !== undefined) updateData.section = body.section ? body.section.trim() : null;
    if (body.description_heading !== undefined) updateData.description_heading = body.description_heading ? body.description_heading.trim() : null;
    if (body.description !== undefined) updateData.description = body.description ? body.description.trim() : null;
    if (body.theme_color !== undefined) updateData.theme_color = body.theme_color;
    if (body.grade_categories !== undefined) updateData.grade_categories = body.grade_categories;

    const { data, error } = await supabase
      .from('template_classes')
      .update(updateData)
      .eq('id', courseId)
      .select('*, created_by_user:users(id, name, email, avatar_url), template_topics(*), template_activities(*)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, template: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Chỉ giáo viên mới có quyền xóa khóa học mẫu' }, { status: 403 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    const { courseId } = params;
    const { error } = await supabase
      .from('template_classes')
      .delete()
      .eq('id', courseId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, deletedId: courseId });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
