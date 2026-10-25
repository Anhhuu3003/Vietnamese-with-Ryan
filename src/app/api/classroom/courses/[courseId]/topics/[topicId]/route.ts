import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { deleteTopic, updateTopic } from '@/lib/google-classroom';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; topicId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId, topicId } = params;
    const body = await req.json();
    const { name } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Tên chủ đề không được để trống' }, { status: 400 });
    }

    const auth = await getAuthenticatedClient(session);
    const updated = await updateTopic(auth, courseId, topicId, name.trim());

    return NextResponse.json({ success: true, topic: updated });
  } catch (error: any) {
    console.error('Update topic error:', error);
    return NextResponse.json(
      { error: 'Không thể cập nhật chủ đề', details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; topicId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId, topicId } = params;
    const auth = await getAuthenticatedClient(session);
    await deleteTopic(auth, courseId, topicId);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Delete topic error:', error);
    return NextResponse.json(
      { error: 'Không thể xóa chủ đề', details: error.message },
      { status: 500 }
    );
  }
}
