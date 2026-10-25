import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { updateCourseDetails, getCourseDetails } from '@/lib/google-classroom';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập. Vui lòng đăng nhập lại.' }, { status: 401 });
    }
    const auth = await getAuthenticatedClient(session);
    const course = await getCourseDetails(auth, params.courseId);
    return NextResponse.json({ course });
  } catch (error: any) {
    console.error('Fetch course details error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Chưa đăng nhập. Vui lòng đăng nhập lại.' },
        { status: 401 }
      );
    }

    const { courseId } = params;
    const body = await req.json();
    const { name, section, descriptionHeading, description, room } = body;

    const auth = await getAuthenticatedClient(session);
    const updated = await updateCourseDetails(auth, courseId, {
      name,
      section,
      descriptionHeading,
      description,
      room,
    });

    return NextResponse.json({
      success: true,
      course: updated,
    });
  } catch (error: any) {
    console.error('Update course details error:', error);
    const rawMsg = error.response?.data?.error?.message || error.message || '';
    const isScopeError =
      rawMsg.toLowerCase().includes('insufficient') ||
      rawMsg.toLowerCase().includes('permission') ||
      rawMsg.includes('403') ||
      error.code === 403;

    if (isScopeError) {
      return NextResponse.json(
        {
          error:
            'Tài khoản Google của bạn chưa được cấp quyền chỉnh sửa lớp học (hoặc phiên đăng nhập cũ chưa có quyền mới). Vui lòng đăng xuất và đăng nhập lại bằng Google để cấp quyền chỉnh sửa lớp học.',
          needReauth: true,
          details: rawMsg,
        },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { error: rawMsg || 'Không thể cập nhật thông tin lớp học trên Google Classroom' },
      { status: 500 }
    );
  }
}
