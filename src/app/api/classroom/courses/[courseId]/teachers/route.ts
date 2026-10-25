import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getCourseTeachers } from '@/lib/google-classroom';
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

    const { courseId } = params;
    const auth = await getAuthenticatedClient(session);
    const teachers = await getCourseTeachers(auth, courseId);

    return NextResponse.json({
      teachers,
      count: teachers.length,
    });
  } catch (error: any) {
    console.error('Fetch teachers error:', error);
    return NextResponse.json(
      { error: 'Lỗi tải danh sách giáo viên', details: error.message },
      { status: 500 }
    );
  }
}
