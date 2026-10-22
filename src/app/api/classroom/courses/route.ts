import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getTeacherCourses } from '@/lib/google-classroom';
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

    return NextResponse.json({
      courses,
      count: courses.length,
    });
  } catch (error: any) {
    console.error('Fetch courses error:', error);
    return NextResponse.json(
      { error: 'Lỗi đồng bộ danh sách lớp học từ Google Classroom', details: error.message },
      { status: 500 }
    );
  }
}
