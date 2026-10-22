import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getCourseStudents } from '@/lib/google-classroom';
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
    if (!courseId) {
      return NextResponse.json({ error: 'Thiếu courseId' }, { status: 400 });
    }

    const auth = await getAuthenticatedClient(session);
    const students = await getCourseStudents(auth, courseId);

    // Sync to Supabase if configured
    let supabaseSynced = false;
    const supabase = getSupabase();
    if (supabase && students.length > 0) {
      try {
        const { error } = await supabase.from('students').upsert(
          students.map((s) => ({
            id: s.id,
            course_id: courseId,
            email: s.email,
            full_name: s.fullName,
            photo_url: s.photoUrl,
            synced_at: new Date().toISOString(),
          })),
          { onConflict: 'id,course_id' }
        );
        if (!error) {
          supabaseSynced = true;
        } else {
          console.warn('Supabase student sync error:', error);
        }
      } catch (dbErr) {
        console.warn('Supabase student sync exception:', dbErr);
      }
    }

    return NextResponse.json({
      students,
      count: students.length,
      supabaseSynced,
    });
  } catch (error: any) {
    console.error('Fetch students error:', error);
    return NextResponse.json(
      { error: 'Lỗi đồng bộ danh sách học sinh từ Google Classroom', details: error.message },
      { status: 500 }
    );
  }
}
