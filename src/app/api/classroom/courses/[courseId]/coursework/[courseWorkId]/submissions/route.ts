import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getCourseStudents, getCourseWorkSubmissions } from '@/lib/google-classroom';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; courseWorkId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId, courseWorkId } = params;
    const auth = await getAuthenticatedClient(session);

    const isStudent = session.role === 'student';

    // If student, query only their own submission to prevent 403 Forbidden from Google Classroom API
    const [submissions, students] = await Promise.all([
      getCourseWorkSubmissions(auth, courseId, courseWorkId, isStudent ? 'me' : undefined),
      isStudent ? [] : getCourseStudents(auth, courseId).catch(() => []),
    ]);

    const studentMap = new Map(students.map((s) => [s.id, s]));

    const enrichedSubmissions = submissions.map((sub) => {
      const student = studentMap.get(sub.userId);
      return {
        ...sub,
        studentName: isStudent ? session.name : (student?.fullName || 'Học sinh'),
        studentEmail: isStudent ? session.email : (student?.email || null),
        studentPhoto: isStudent ? (session.picture || null) : (student?.photoUrl || null),
      };
    });

    return NextResponse.json({
      submissions: enrichedSubmissions,
      count: enrichedSubmissions.length,
    });
  } catch (error: any) {
    console.error('Fetch submissions error:', error);
    return NextResponse.json(
      { error: 'Lỗi tải danh sách bài nộp và điểm', details: error.message },
      { status: 500 }
    );
  }
}
