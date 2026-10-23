import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getCourseTeachers, getStudentCourses, getTeacherCourses } from '@/lib/google-classroom';
import { getSupabase, getUsersTableName } from '@/lib/supabase';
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

    // =========================================================================
    // 1. TEACHER: Only show courses where the user is a teacher
    // =========================================================================
    if (session.role === 'teacher' || session.role === 'admin') {
      const courses = await getTeacherCourses(auth);
      return NextResponse.json({
        courses,
        count: courses.length,
      });
    }

    // =========================================================================
    // 2. STUDENT: Only show courses that have at least 1 registered teacher in users table
    // =========================================================================
    const studentCourses = await getStudentCourses(auth);

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({
        courses: studentCourses,
        count: studentCourses.length,
      });
    }

    const userTable = await getUsersTableName(supabase);
    const { data: teacherRecords } = await supabase
      .from(userTable)
      .select('email, google_id, role, is_active')
      .or('role.eq.teacher,role.eq.admin,role.is.null');

    const registeredTeacherEmails = new Set<string>();
    const registeredTeacherGoogleIds = new Set<string>();

    if (teacherRecords) {
      for (const t of teacherRecords) {
        if (t.is_active !== false) {
          if (t.email) registeredTeacherEmails.add(t.email.trim().toLowerCase());
          if (t.google_id) registeredTeacherGoogleIds.add(t.google_id.trim());
        }
      }
    }

    // Filter courses: verify at least 1 teacher is in users table
    const eligibleCourses = (
      await Promise.all(
        studentCourses.map(async (course) => {
          if (!course.id) return null;

          // Quick check course owner
          const courseAny = course as any;
          if (courseAny.ownerId && registeredTeacherGoogleIds.has(courseAny.ownerId.trim())) {
            return course;
          }

          // Check course teachers list
          try {
            const teachers = await getCourseTeachers(auth, course.id);
            const hasRegisteredTeacher = teachers.some((t) => {
              const tEmail = t.email?.trim().toLowerCase();
              const tId = t.id?.trim();
              return (tEmail && registeredTeacherEmails.has(tEmail)) || (tId && registeredTeacherGoogleIds.has(tId));
            });
            return hasRegisteredTeacher ? course : null;
          } catch (err) {
            console.warn(`Could not verify teachers for course ${course.id}:`, err);
            return null;
          }
        })
      )
    ).filter(Boolean);

    return NextResponse.json({
      courses: eligibleCourses,
      count: eligibleCourses.length,
    });
  } catch (error: any) {
    console.error('Fetch courses error:', error);
    return NextResponse.json(
      { error: 'Lỗi đồng bộ danh sách lớp học từ Google Classroom', details: error.message },
      { status: 500 }
    );
  }
}
