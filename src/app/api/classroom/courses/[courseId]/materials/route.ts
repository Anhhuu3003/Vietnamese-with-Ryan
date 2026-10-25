import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { createMaterialItem, getCourseMaterials } from '@/lib/google-classroom';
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
    const result = await getCourseMaterials(auth, courseId);

    return NextResponse.json({
      materials: result.materials,
      count: result.materials.length,
      needReauth: result.needReauth,
    });
  } catch (error: any) {
    console.error('Fetch materials error:', error);
    return NextResponse.json(
      { error: 'Lỗi tải danh sách tài liệu', details: error.message },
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
    const { title, description, topicId, link, state, scheduledTime } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Tiêu đề tài liệu không được để trống' }, { status: 400 });
    }

    const auth = await getAuthenticatedClient(session);
    const created = await createMaterialItem(auth, courseId, {
      title: title.trim(),
      description: description || '',
      topicId: topicId || undefined,
      link: link || undefined,
      state: state || undefined,
      scheduledTime: scheduledTime || undefined,
    });

    return NextResponse.json({ success: true, material: created });
  } catch (error: any) {
    console.error('Create material error:', error);
    return NextResponse.json(
      { error: 'Không thể tạo tài liệu trên Google Classroom', details: error.message },
      { status: 500 }
    );
  }
}
