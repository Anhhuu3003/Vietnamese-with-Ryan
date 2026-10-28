import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient, getCurrentSession, getAppUrl } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { createCourseWorkItem, getCourseDetails } from '@/lib/google-classroom';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId } = params;
    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // 1. Fetch attendance extension activity
    const { data: activity } = await supabase
      .from('class_extension_activities')
      .select('*')
      .eq('class_id', courseId)
      .eq('module_type', 'ATTENDANCE')
      .maybeSingle();

    // 2. Fetch sessions stats
    const { data: sessions } = await supabase
      .from('class_attendance_sessions')
      .select('id, status')
      .eq('class_id', courseId);

    const totalSessions = sessions?.length || 0;
    const heldSessions = sessions?.filter((s) => s.status === 'COMPLETED').length || 0;
    const upcomingSessions = sessions?.filter((s) => s.status === 'SCHEDULED').length || 0;
    const cancelledSessions = sessions?.filter((s) => s.status === 'CANCELLED').length || 0;

    // 3. Count pending leave requests
    const { count: pendingLeaveCount } = await supabase
      .from('student_leave_requests')
      .select('*', { count: 'exact', head: true })
      .eq('class_id', courseId)
      .eq('status', 'PENDING');

    return NextResponse.json({
      activity: activity || null,
      stats: {
        totalSessions,
        heldSessions,
        upcomingSessions,
        cancelledSessions,
        pendingLeaveCount: pendingLeaveCount || 0,
      },
    });
  } catch (err: any) {
    console.error('Attendance config GET error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi tải cấu hình điểm danh' }, { status: 500 });
  }
}

export async function POST(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Chỉ giáo viên mới có quyền cấu hình' }, { status: 403 });
    }

    const auth = await getAuthenticatedClient(session);
    if (!auth) {
      return NextResponse.json({ error: 'Chưa đăng nhập Google' }, { status: 401 });
    }

    const { courseId } = params;
    const body = await req.json();
    const title = (body.title && body.title.trim()) || 'Điểm danh / Attendance';
    const currency = body.currency || 'VND';

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // Check if activity already exists in class_extension_activities
    const { data: existingExt } = await supabase
      .from('class_extension_activities')
      .select('*')
      .eq('class_id', courseId)
      .eq('module_type', 'ATTENDANCE')
      .maybeSingle();

    let courseWorkId = existingExt?.course_work_id;
    const appUrl = getAppUrl();
    const attachUrl = `${appUrl}/attendance?classId=${courseId}`;

    // If no course_work_id, create the Attendance Assignment on Google Classroom with native link attachment
    if (!courseWorkId) {
      try {
        const createdAssignment = await createCourseWorkItem(auth, courseId, {
          title,
          description: 'Theo dõi chuyên cần & điểm danh các buổi học. Học sinh có thể nhấn vào liên kết đính kèm để xem kết quả điểm danh và học phí cá nhân.',
          maxPoints: 100,
          workType: 'ASSIGNMENT',
          state: 'PUBLISHED',
          link: attachUrl,
        });
        courseWorkId = createdAssignment.id;
      } catch (pubErr: any) {
        console.warn('Could not create PUBLISHED coursework for attendance, trying DRAFT:', pubErr.message);
        try {
          const draftAssignment = await createCourseWorkItem(auth, courseId, {
            title,
            description: 'Theo dõi chuyên cần & điểm danh các buổi học. Học sinh có thể nhấn vào liên kết đính kèm để xem kết quả điểm danh và học phí cá nhân.',
            maxPoints: 100,
            workType: 'ASSIGNMENT',
            state: 'DRAFT',
            link: attachUrl,
          });
          courseWorkId = draftAssignment.id;
        } catch (draftErr: any) {
          console.error('Failed to create Attendance assignment on Google Classroom:', draftErr.message);
          throw new Error('Không thể tạo bài tập Điểm danh trên Google Classroom: ' + draftErr.message);
        }
      }
    }

    // Register or update in class_extension_activities (central registry)
    const { data: savedExt, error: extErr } = await supabase
      .from('class_extension_activities')
      .upsert(
        {
          class_id: courseId,
          course_work_id: courseWorkId,
          module_type: 'ATTENDANCE',
          title,
          description: 'Theo dõi chuyên cần & điểm danh các buổi học',
          config: { currency, attachUrl },
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'class_id,course_work_id' }
      )
      .select('*')
      .single();

    if (extErr) throw extErr;

    // Link any unlinked sessions for this class to this activity
    if (savedExt?.id) {
      await supabase
        .from('class_attendance_sessions')
        .update({ activity_id: savedExt.id })
        .eq('class_id', courseId)
        .is('activity_id', null);
    }

    return NextResponse.json({
      success: true,
      activity: savedExt,
      courseWorkId,
    });
  } catch (err: any) {
    console.error('Attendance config POST error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi thiết lập điểm danh' }, { status: 500 });
  }
}
