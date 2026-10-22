import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getTeacherCourses } from '@/lib/google-classroom';
import { getSupabase } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Chưa đăng nhập. Vui lòng đăng nhập bằng Google trước.' },
        { status: 401 }
      );
    }

    const auth = await getAuthenticatedClient(session);
    const courses = await getTeacherCourses(auth);

    // Sync to Supabase if configured
    let supabaseSynced = false;
    const supabase = getSupabase();
    if (supabase && courses.length > 0) {
      try {
        const { error } = await supabase.from('courses').upsert(
          courses.map((c) => ({
            id: c.id,
            teacher_google_id: session.userId,
            name: c.name,
            section: c.section,
            description_heading: c.descriptionHeading,
            room: c.room,
            enrollment_code: c.enrollmentCode,
            alternate_link: c.alternateLink,
            course_state: c.courseState,
            synced_at: new Date().toISOString(),
          })),
          { onConflict: 'id' }
        );
        if (!error) {
          supabaseSynced = true;
        } else {
          console.warn('Supabase course sync error:', error);
        }
      } catch (dbErr) {
        console.warn('Supabase course sync exception:', dbErr);
      }
    }

    return NextResponse.json({
      courses,
      count: courses.length,
      supabaseSynced,
    });
  } catch (error: any) {
    console.error('Fetch courses error:', error);
    return NextResponse.json(
      { error: 'Lỗi đồng bộ danh sách lớp học từ Google Classroom', details: error.message },
      { status: 500 }
    );
  }
}
