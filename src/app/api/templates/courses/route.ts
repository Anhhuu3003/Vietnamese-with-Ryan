import { getSupabase } from '@/lib/supabase';
import { getCurrentSession } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ templates: [] });
    }

    const { data: templates, error } = await supabase
      .from('template_courses')
      .select('*, created_by_user:users(id, name, email, avatar_url), template_topics(*), template_activities(*)')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Fetch template courses error:', error);
      // Fallback query if relation join has any issue
      const fallback = await supabase
        .from('template_courses')
        .select('*, template_topics(*), template_activities(*)')
        .order('created_at', { ascending: false });
      return NextResponse.json({ templates: fallback.data || [] });
    }

    return NextResponse.json({ templates: templates || [] });
  } catch (err: any) {
    console.error('Template courses error:', err);
    return NextResponse.json({ templates: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    const session = await getCurrentSession();
    let createdBy: string | null = null;
    if (session?.email) {
      const { data: userRecord } = await supabase
        .from('users')
        .select('id')
        .eq('email', session.email.trim().toLowerCase())
        .maybeSingle();
      if (userRecord?.id) {
        createdBy = userRecord.id;
      }
    }

    const body = await req.json();
    const { title, code, section, description, theme_color, grade_categories } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Tên khóa học mẫu không được để trống' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('template_courses')
      .insert({
        title: title.trim(),
        code: code || null,
        section: section || null,
        description: description || null,
        theme_color: theme_color || '#ab2124',
        created_by: createdBy,
        grade_categories: grade_categories || [
          { name: 'Chuyên cần', weight: 10 },
          { name: 'Bài tập (Homework)', weight: 40 },
          { name: 'Kiểm tra (Quizzes)', weight: 50 },
        ],
      })
      .select('*, created_by_user:users(id, name, email, avatar_url)')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, template: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
