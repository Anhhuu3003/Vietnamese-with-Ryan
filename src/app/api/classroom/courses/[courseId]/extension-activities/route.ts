import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';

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
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // 1. Fetch extension activities for this class
    const { data: activities, error } = await supabase
      .from('class_extension_activities')
      .select('*')
      .eq('class_id', courseId);

    if (error) {
      console.error('Error fetching class_extension_activities:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      activities: activities || [],
    });
  } catch (err: any) {
    console.error('Extension activities GET error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi tải hoạt động mở rộng' }, { status: 500 });
  }
}
