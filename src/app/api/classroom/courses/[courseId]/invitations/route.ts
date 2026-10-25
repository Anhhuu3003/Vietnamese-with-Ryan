import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { createCourseInvitation, listCourseInvitations } from '@/lib/google-classroom';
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
    if (!courseId) {
      return NextResponse.json({ error: 'Thiếu courseId' }, { status: 400 });
    }

    const auth = await getAuthenticatedClient(session);
    const invitations = await listCourseInvitations(auth, courseId);

    return NextResponse.json({
      invitations,
      count: invitations.length,
    });
  } catch (error: any) {
    console.error('Fetch invitations error:', error);
    return NextResponse.json(
      { error: 'Lỗi tải danh sách lời mời', details: error.message },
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

    if (session.role === 'student') {
      return NextResponse.json(
        { error: 'Chỉ giáo viên mới có quyền mời giáo viên hoặc học sinh vào lớp học.' },
        { status: 403 }
      );
    }

    const { courseId } = params;
    if (!courseId) {
      return NextResponse.json({ error: 'Thiếu courseId' }, { status: 400 });
    }

    const body = await req.json();
    const { email, role } = body;

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return NextResponse.json(
        { error: 'Vui lòng cung cấp địa chỉ email hợp lệ.' },
        { status: 400 }
      );
    }

    const normalizedRole = role === 'TEACHER' ? 'TEACHER' : 'STUDENT';

    const auth = await getAuthenticatedClient(session);
    const invitation = await createCourseInvitation(auth, courseId, normalizedRole, email.trim());

    return NextResponse.json({
      success: true,
      invitation,
    });
  } catch (error: any) {
    console.error('Create invitation error:', error);

    const status = error.status || error.code || 500;
    const msg = error.message || '';

    // Handle common Google Classroom API errors
    if (status === 409 || msg.includes('already exists') || msg.includes('ALREADY_EXISTS')) {
      return NextResponse.json(
        {
          error: 'Người dùng này đã tham gia lớp học hoặc đã được gửi lời mời trước đó.',
          details: msg,
        },
        { status: 409 }
      );
    }

    if (status === 404 || msg.includes('NOT_FOUND')) {
      return NextResponse.json(
        {
          error: 'Không tìm thấy tài khoản Google tương ứng với địa chỉ email này.',
          details: msg,
        },
        { status: 404 }
      );
    }

    if (status === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('insufficient')) {
      const isDomainRestriction = msg.includes('domain') || msg.includes('external');
      const errorMsg = isDomainRestriction
        ? 'Chính sách miền Google Workspace không cho phép mời người dùng ngoài tổ chức vào lớp học này.'
        : 'Bạn không có quyền gửi lời mời hoặc cần cấp thêm quyền Google Classroom Rosters.';

      return NextResponse.json(
        {
          error: errorMsg,
          details: msg,
          needReauth: !isDomainRestriction,
        },
        { status: 403 }
      );
    }

    if (status === 400) {
      return NextResponse.json(
        {
          error: 'Yêu cầu không hợp lệ. Vui lòng kiểm tra lại địa chỉ email.',
          details: msg,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Không thể gửi lời mời vào lớp học', details: msg },
      { status: 500 }
    );
  }
}
