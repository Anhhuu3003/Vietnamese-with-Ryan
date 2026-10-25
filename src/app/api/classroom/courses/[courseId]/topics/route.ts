import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { createTopic, getCourseTopics } from '@/lib/google-classroom';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId } = params;
    const auth = await getAuthenticatedClient(session);
    const result = await getCourseTopics(auth, courseId);

    return NextResponse.json({
      topics: result.topics,
      count: result.topics.length,
      needReauth: result.needReauth,
    });
  } catch (error: any) {
    console.error('Fetch topics error:', error);
    return NextResponse.json(
      { error: 'Lỗi tải danh sách chủ đề', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId } = params;
    const body = await req.json();
    const { name } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Tên chủ đề không được để trống' }, { status: 400 });
    }

    const auth = await getAuthenticatedClient(session);
    const created = await createTopic(auth, courseId, name.trim());

    return NextResponse.json({ success: true, topic: created });
  } catch (error: any) {
    console.error('Create topic error:', error);
    return NextResponse.json(
      { error: 'Không thể tạo chủ đề trên Google Classroom', details: error.message },
      { status: 500 }
    );
  }
}
