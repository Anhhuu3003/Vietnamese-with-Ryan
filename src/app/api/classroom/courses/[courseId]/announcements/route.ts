import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { createCourseAnnouncement, getCourseAnnouncements } from '@/lib/google-classroom';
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
    const result = await getCourseAnnouncements(auth, courseId);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Fetch announcements error:', error);
    return NextResponse.json(
      { error: 'Lỗi tải bảng tin lớp học', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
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
    const body = await req.json();
    const { text } = body;

    if (!text || !text.trim()) {
      return NextResponse.json(
        { error: 'Nội dung thông báo không được để trống' },
        { status: 400 }
      );
    }

    const auth = await getAuthenticatedClient(session);
    const created = await createCourseAnnouncement(auth, courseId, text.trim());

    return NextResponse.json({ success: true, announcement: created });
  } catch (error: any) {
    console.error('Create announcement error:', error);
    return NextResponse.json(
      { error: 'Không thể đăng thông báo lên bảng tin Google Classroom', details: error.message },
      { status: 500 }
    );
  }
}
