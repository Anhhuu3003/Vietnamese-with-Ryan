import { getAuthenticatedClient, getCurrentSession, getCourseTeacherAuthClient } from '@/lib/auth';
import { syncGradeToGoogleClassroom } from '@/lib/google-classroom';
import { getSupabase } from '@/lib/supabase';
import { ensureStudentsInUsers } from '@/lib/users';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; courseWorkId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();

    // Hỗ trợ cả phiên đăng nhập người dùng trực tiếp và gọi ngầm tự động (headless automation / background worker)
    const syncSecret = req.headers.get('x-sync-secret');
    const systemSecret = process.env.AUTH_SECRET || process.env.GOOGLE_CLIENT_SECRET;
    const isServiceCall = Boolean(syncSecret && systemSecret && syncSecret === systemSecret);

    if (!session && !isServiceCall) {
      return NextResponse.json(
        { error: 'Chưa đăng nhập. Vui lòng đăng nhập Google trước.' },
        { status: 401 }
      );
    }

    const { courseId, courseWorkId } = params;
    const body = await req.json();
    const {
      submissionId,
      userId,
      assignedGrade,
      draftGrade,
      returnSubmission,
      activityType,
      details,
      maxScore,
      studentEmail,
      studentName,
    } = body;

    if (assignedGrade === undefined && draftGrade === undefined) {
      return NextResponse.json(
        { error: 'Vui lòng cung cấp điểm số (assignedGrade hoặc draftGrade)' },
        { status: 400 }
      );
    }

    const gradeNum = Number(assignedGrade ?? draftGrade);
    if (isNaN(gradeNum) || gradeNum < 0) {
      return NextResponse.json({ error: 'Điểm số phải là số hợp lệ >= 0' }, { status: 400 });
    }

    let authClient: any;
    let targetUserId = userId;
    let syncedUnderTeacherEmail: string | null = null;
    let delegationMode: 'direct_teacher' | 'teacher_refresh_token_delegation' | 'background_service' =
      'direct_teacher';

    if (session?.role === 'student') {
      // 1. Logic bảo mật: Học viên CHỈ được phép nộp và đồng bộ điểm của chính mình
      if (userId && userId !== session.userId) {
        return NextResponse.json(
          { error: 'Học viên chỉ có thể đồng bộ điểm bài làm của chính mình' },
          { status: 403 }
        );
      }
      targetUserId = session.userId;

      // 2. Google Classroom API cấm học sinh tự chấm điểm (chỉ giáo viên của lớp mới có quyền này).
      // Sử dụng refresh_token của giáo viên phụ trách lớp học đã lưu trong cơ sở dữ liệu để thực hiện ủy quyền.
      const studentAuth = await getAuthenticatedClient(session);
      const teacherDelegation = await getCourseTeacherAuthClient(courseId, {
        studentAuth,
      });

      authClient = teacherDelegation.auth;
      syncedUnderTeacherEmail = teacherDelegation.teacherEmail;
      delegationMode = 'teacher_refresh_token_delegation';
    } else if (session?.role === 'teacher' || session?.role === 'admin') {
      // Giáo viên trực tiếp chấm điểm trong giao diện quản trị
      try {
        authClient = await getAuthenticatedClient(session);
        syncedUnderTeacherEmail = session.email;
        delegationMode = 'direct_teacher';
      } catch (authErr) {
        console.warn('Teacher session auth failed, attempting fallback to refresh_token:', authErr);
        const teacherDelegation = await getCourseTeacherAuthClient(courseId, {
          preferredTeacherEmail: session.email,
        });
        authClient = teacherDelegation.auth;
        syncedUnderTeacherEmail = teacherDelegation.teacherEmail;
        delegationMode = 'teacher_refresh_token_delegation';
      }
    } else if (isServiceCall) {
      // Gọi tự động ngầm từ backend worker / cron
      const teacherDelegation = await getCourseTeacherAuthClient(courseId);
      authClient = teacherDelegation.auth;
      syncedUnderTeacherEmail = teacherDelegation.teacherEmail;
      delegationMode = 'background_service';
    }

    // 3. Thực hiện đồng bộ điểm số lên Google Classroom
    const result = await syncGradeToGoogleClassroom(authClient, {
      courseId,
      courseWorkId,
      submissionId,
      userId: targetUserId,
      assignedGrade: gradeNum,
      draftGrade: draftGrade !== undefined ? Number(draftGrade) : gradeNum,
      returnSubmission: returnSubmission !== undefined ? Boolean(returnSubmission) : true,
    });

    // 4. Ghi nhận log bài làm vào bảng class_activity_attempts trong Supabase (nếu có cấu hình)
    try {
      const supabase = getSupabase();
      if (supabase) {
        const studentGoogleId = targetUserId || session?.userId || null;
        if (studentGoogleId) {
          const resolvedEmail =
            session?.role === 'student' ? session.email : (studentEmail || null);
          const resolvedName =
            session?.role === 'student' ? session.name : (studentName || null);

          await ensureStudentsInUsers([
            {
              id: studentGoogleId,
              email: resolvedEmail || undefined,
              fullName: resolvedName || undefined,
            },
          ]);

          await supabase.from('class_activity_attempts').insert({
            class_id: courseId,
            course_work_id: courseWorkId,
            student_id: studentGoogleId,
            activity_type: activityType || 'quiz',
            score: gradeNum,
            max_score: maxScore ? Number(maxScore) : 100,
            synced_to_classroom: true,
            synced_at: new Date().toISOString(),
            details: details || {},
            created_at: new Date().toISOString(),
          });
        }
      }
    } catch (dbErr) {
      console.warn('Ghi log class_activity_attempts thất bại (bỏ qua):', dbErr);
    }

    return NextResponse.json({
      success: true,
      message: 'Đồng bộ điểm lên Google Classroom thành công!',
      delegationMode,
      syncedUnderTeacherEmail,
      result,
    });
  } catch (error: any) {
    console.error('Sync grade error:', error);
    const rawError =
      error.response?.data?.error?.message || error.message || 'Lỗi không xác định từ Google API';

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
