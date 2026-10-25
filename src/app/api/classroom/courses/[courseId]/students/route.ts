import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getCourseStudents } from '@/lib/google-classroom';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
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

    return NextResponse.json({
      students,
      count: students.length,
    });
  } catch (error: any) {
    console.error('Fetch students error:', error);
    return NextResponse.json(
      { error: 'Lỗi đồng bộ danh sách học sinh từ Google Classroom', details: error.message },
      { status: 500 }
    );
  }
}
