import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { deleteCourseWorkItem, updateCourseWorkItem } from '@/lib/google-classroom';
import { getSupabase } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { courseId: string; courseWorkId: string } }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId, courseWorkId } = params;
    const body = await req.json();
    const { title, description, maxPoints, topicId, dueDate, dueTime, state, scheduledTime } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Tiêu đề không được để trống' }, { status: 400 });
    }

    const auth = await getAuthenticatedClient(session);
    const updated = await updateCourseWorkItem(auth, courseId, courseWorkId, {
      title: title.trim(),
      description: description || '',
      maxPoints: maxPoints !== undefined ? Number(maxPoints) : 100,
      topicId: topicId !== undefined ? topicId : null,
      dueDate: dueDate !== undefined ? dueDate : undefined,
      dueTime: dueTime !== undefined ? dueTime : undefined,
      state: state || undefined,
      scheduledTime: scheduledTime || undefined,
    });

    return NextResponse.json({ success: true, coursework: updated });
  } catch (error: any) {
    console.error('Update coursework error:', error);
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
          details: 'Bài tập này được tạo ngoài hệ thống (trên giao diện Google Classroom web). Theo chính sách của Google, chỉ có thể chỉnh sửa nội dung trực tiếp trên Google Classroom.',
        },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { error: 'Không thể cập nhật bài tập', details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { courseId: string; courseWorkId: string } }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId, courseWorkId } = params;
    const auth = await getAuthenticatedClient(session);
    await deleteCourseWorkItem(auth, courseId, courseWorkId);

    const supabase = getSupabase();
    if (supabase) {
      try {
        await supabase
          .from('class_extension_activities')
          .delete()
          .eq('class_id', courseId)
          .eq('course_work_id', courseWorkId);

        await supabase
          .from('template_coursework_settings')
          .delete()
          .eq('class_id', courseId)
          .eq('course_work_id', courseWorkId);
      } catch (dbErr: any) {
        console.warn('Supabase cleanup on coursework delete warning:', dbErr.message);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Delete coursework error:', error);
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
          details: 'Bài tập này được tạo ngoài hệ thống (trên giao diện Google Classroom web). Theo chính sách của Google, chỉ có thể xóa trực tiếp trên Google Classroom.',
        },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { error: 'Không thể xóa bài tập', details: error.message },
      { status: 500 }
    );
  }
}
