import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { createCourseWorkItem, getCourseWorkList } from '@/lib/google-classroom';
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
    const auth = await getAuthenticatedClient(session);
    const coursework = await getCourseWorkList(auth, courseId);

    return NextResponse.json({
      coursework,
      count: coursework.length,
    });
  } catch (error: any) {
    console.error('Fetch coursework error:', error);
    return NextResponse.json(
      { error: 'Lỗi đồng bộ hoạt động/bài tập từ Google Classroom', details: error.message },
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

    const courseId = params.courseId;
    const body = await req.json();
    const { title, description, maxPoints, workType, topicId, choices, link, dueDate, dueTime, state, scheduledTime } = body;

    if (!title || !title.trim()) {
      return NextResponse.json(
        { error: 'Tiêu đề hoạt động không được để trống' },
        { status: 400 }
      );
    }

    const auth = await getAuthenticatedClient(session);
    const created = await createCourseWorkItem(auth, courseId, {
      title: title.trim(),
      description: description || '',
      maxPoints: maxPoints !== undefined ? Number(maxPoints) : 100,
      workType: workType || 'ASSIGNMENT',
      topicId: topicId || undefined,
      choices: choices || undefined,
      link: link || undefined,
      dueDate: dueDate || undefined,
      dueTime: dueTime || undefined,
      state: state || undefined,
      scheduledTime: scheduledTime || undefined,
    });

    return NextResponse.json({
      success: true,
      coursework: created,
    });
  } catch (error: any) {
    console.error('Create coursework error:', error);
    return NextResponse.json(
      { error: 'Không thể tạo hoạt động trên Google Classroom', details: error.message },
      { status: 500 }
    );
  }
}
