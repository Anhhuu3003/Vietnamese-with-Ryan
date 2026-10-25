import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId } = params;
    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ settings: {} });
    }

    const { data, error } = await supabase
      .from('template_coursework_settings')
      .select('course_work_id, grade_category_id, grade_category_name, is_due_time_cleared')
      .eq('class_id', courseId);

    if (error) {
      console.warn('Error fetching class coursework settings:', error);
      return NextResponse.json({ settings: {} });
    }

    const settings: {
      [courseWorkId: string]: {
        gradeCategoryId?: string | null;
        gradeCategoryName?: string | null;
        isDueTimeCleared?: boolean;
      };
    } = {};

    if (Array.isArray(data)) {
      for (const row of data) {
        if (row.course_work_id) {
          settings[row.course_work_id] = {
            gradeCategoryId: row.grade_category_id || null,
            gradeCategoryName: row.grade_category_name || null,
            isDueTimeCleared: Boolean(row.is_due_time_cleared),
          };
        }
      }
    }

    return NextResponse.json({ settings });
  } catch (error: any) {
    console.error('Fetch coursework settings error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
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
    const { courseWorkId, gradeCategoryId, gradeCategoryName, isDueTimeCleared } = body;

    if (!courseWorkId) {
      return NextResponse.json({ error: 'Thiếu courseWorkId' }, { status: 400 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ success: true, warning: 'Supabase not configured' });
    }

    const { error } = await supabase
      .from('template_coursework_settings')
      .upsert(
        {
          class_id: courseId,
          course_work_id: courseWorkId,
          grade_category_id: gradeCategoryId || null,
          grade_category_name: gradeCategoryName || null,
          is_due_time_cleared: Boolean(isDueTimeCleared),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'class_id,course_work_id' }
      );

    if (error) {
      console.error('Error saving coursework settings:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Save coursework settings error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
