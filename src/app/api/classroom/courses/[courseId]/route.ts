import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { updateCourseDetails } from '@/lib/google-classroom';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { courseId: string } }
) {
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
    return NextResponse.json(
      { error: error.message || 'Không thể cập nhật thông tin lớp học trên Google Classroom' },
      { status: 500 }
    );
  }
}
