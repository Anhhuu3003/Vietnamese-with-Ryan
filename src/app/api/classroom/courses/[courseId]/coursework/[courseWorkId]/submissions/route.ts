import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getCourseStudents, getCourseWorkSubmissions } from '@/lib/google-classroom';
import { getSupabase } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { courseId: string; courseWorkId: string } }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId, courseWorkId } = params;
    const auth = await getAuthenticatedClient(session);

    // Fetch both submissions and student roster to join them
    const [submissions, students] = await Promise.all([
      getCourseWorkSubmissions(auth, courseId, courseWorkId),
      getCourseStudents(auth, courseId).catch(() => []),
    ]);

    const studentMap = new Map(students.map((s) => [s.id, s]));

    const enrichedSubmissions = submissions.map((sub) => {
      const student = studentMap.get(sub.userId);
      return {
        ...sub,
        studentName: student?.fullName || 'Học sinh',
        studentEmail: student?.email || null,
        studentPhoto: student?.photoUrl || null,
      };
    });

    // Sync to Supabase if configured
    let supabaseSynced = false;
    const supabase = getSupabase();
    if (supabase && enrichedSubmissions.length > 0) {
      try {
        await supabase.from('student_submissions').upsert(
          enrichedSubmissions.map((s) => ({
            id: s.id,
            course_work_id: courseWorkId,
            course_id: courseId,
            user_id: s.userId,
            state: s.state,
            draft_grade: s.draftGrade,
            assigned_grade: s.assignedGrade,
            alternate_link: s.alternateLink,
            synced_at: new Date().toISOString(),
          })),
          { onConflict: 'id' }
        );
        supabaseSynced = true;
      } catch (dbErr) {
        console.warn('Supabase submissions sync warning:', dbErr);
      }
    }

    return NextResponse.json({
      submissions: enrichedSubmissions,
      count: enrichedSubmissions.length,
      supabaseSynced,
    });
  } catch (error: any) {
    console.error('Fetch submissions error:', error);
    return NextResponse.json(
      { error: 'Lỗi tải danh sách bài nộp và điểm', details: error.message },
      { status: 500 }
    );
  }
}
