import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { syncGradeToGoogleClassroom } from '@/lib/google-classroom';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  { params }: { params: { courseId: string; courseWorkId: string } }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Chưa đăng nhập. Vui lòng đăng nhập Google trước.' },
        { status: 401 }
      );
    }

    const { courseId, courseWorkId } = params;
    const body = await req.json();
    const { submissionId, userId, assignedGrade, draftGrade, returnSubmission } = body;

    if (assignedGrade === undefined && draftGrade === undefined) {
      return NextResponse.json(
        { error: 'Vui lòng cung cấp điểm số (assignedGrade hoặc draftGrade)' },
        { status: 400 }
      );
    }

    const gradeNum = Number(assignedGrade ?? draftGrade);
    if (isNaN(gradeNum)) {
      return NextResponse.json({ error: 'Điểm số phải là số hợp lệ' }, { status: 400 });
    }

    const auth = await getAuthenticatedClient(session);

    // Sync to Google Classroom directly
    const result = await syncGradeToGoogleClassroom(auth, {
      courseId,
      courseWorkId,
      submissionId,
      userId,
      assignedGrade: gradeNum,
      draftGrade: draftGrade !== undefined ? Number(draftGrade) : gradeNum,
      returnSubmission: Boolean(returnSubmission),
    });

    return NextResponse.json({
      success: true,
      message: 'Đồng bộ điểm lên Google Classroom thành công!',
      result,
    });
  } catch (error: any) {
    console.error('Sync grade error:', error);
    const rawError = error.response?.data?.error?.message || error.message || 'Lỗi không xác định từ Google API';

    let formattedDetails = rawError;
    if (
      rawError.includes('@ProjectPermissionDenied') ||
      rawError.includes('Developer Console project is not permitted')
    ) {
      formattedDetails =
        'Google Classroom chặn quyền sửa: Bài tập này được tạo trên web Google Classroom. Theo chính sách của Google, chỉ những bài tập được TẠO TỪ CHÍNH ỨNG DỤNG NÀY (qua nút "+ Tạo hoạt động mới" ở tab Hoạt động) mới có thể đồng bộ điểm qua API.';
    }

    return NextResponse.json(
      {
        error: 'Lỗi khi đồng bộ điểm lên Google Classroom',
        details: formattedDetails,
      },
      { status: 500 }
    );
  }
}
