import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { deleteMaterialItem, updateMaterialItem } from '@/lib/google-classroom';
import { getSupabase } from '@/lib/supabase';
import { deleteFlashcardsByActivityId } from '@/lib/flashcards-db';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; materialId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId, materialId } = params;
    const body = await req.json();
    const { title, description, topicId, state, scheduledTime } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Tiêu đề tài liệu không được để trống' }, { status: 400 });
    }

    const auth = await getAuthenticatedClient(session);
    const updated = await updateMaterialItem(auth, courseId, materialId, {
      title: title.trim(),
      description: description || '',
      topicId: topicId !== undefined ? topicId : null,
      state: state || undefined,
      scheduledTime: scheduledTime || undefined,
    });

    return NextResponse.json({ success: true, material: updated });
  } catch (error: any) {
    console.error('Update material error:', error);
    const isProjectPermissionDenied =
      error?.message?.includes('@ProjectPermissionDenied') ||
      error?.code === 403 ||
      error?.status === 403 ||
      (typeof error?.message === 'string' && error.message.toLowerCase().includes('not permitted to make this request'));

    if (isProjectPermissionDenied) {
      return NextResponse.json(
        {
          error: 'ProjectPermissionDenied',
          isProjectPermissionDenied: true,
          details: 'Tài liệu này được tạo ngoài hệ thống (trên giao diện Google Classroom web). Theo chính sách của Google, chỉ có thể chỉnh sửa nội dung trực tiếp trên Google Classroom.',
        },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { error: 'Không thể cập nhật tài liệu', details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; materialId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId, materialId } = params;
    const auth = await getAuthenticatedClient(session);
    await deleteMaterialItem(auth, courseId, materialId);

    // Cascade cleanup for Flashcards extension module
    try {
      await deleteFlashcardsByActivityId(materialId);
      const supabase = getSupabase();
      if (supabase) {
        await supabase
          .from('class_extension_activities')
          .delete()
          .eq('class_id', courseId)
          .eq('course_work_id', materialId);

        await supabase
          .from('class_quiz_activities')
          .delete()
          .eq('class_id', courseId)
          .eq('course_work_id', materialId);
      }
    } catch (cleanupErr: any) {
      console.warn('Material flashcards cleanup error:', cleanupErr.message);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Delete material error:', error);
    const isProjectPermissionDenied =
      error?.message?.includes('@ProjectPermissionDenied') ||
      error?.code === 403 ||
      error?.status === 403 ||
      (typeof error?.message === 'string' && error.message.toLowerCase().includes('not permitted to make this request'));

    if (isProjectPermissionDenied) {
      return NextResponse.json(
        {
          error: 'ProjectPermissionDenied',
          isProjectPermissionDenied: true,
          details: 'Tài liệu này được tạo ngoài hệ thống (trên giao diện Google Classroom web). Theo chính sách của Google, chỉ có thể xóa trực tiếp trên Google Classroom.',
        },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { error: 'Không thể xóa tài liệu', details: error.message },
      { status: 500 }
    );
  }
}
