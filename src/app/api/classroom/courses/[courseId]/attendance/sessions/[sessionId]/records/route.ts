import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { getCourseStudents, syncGradeToGoogleClassroom } from '@/lib/google-classroom';
import { ensureStudentsInUsers } from '@/lib/users';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; sessionId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId, sessionId } = params;
    const isStudent = session.role === 'student';

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // 1. Fetch session info
    const { data: sessionInfo } = await supabase
      .from('class_attendance_sessions')
      .select('*')
      .eq('id', sessionId)
      .eq('class_id', courseId)
      .single();

    if (!sessionInfo) {
      return NextResponse.json({ error: 'Không tìm thấy buổi học' }, { status: 404 });
    }

    // 2. Fetch records
    let query = supabase
      .from('attendance_records')
      .select('*')
      .eq('session_id', sessionId)
      .eq('class_id', courseId);

    if (isStudent) {
      // If student, only return their own record AND omit tuition information
      query = query.or(`student_id.eq.${session.userId},student_email.eq.${session.email}`);
    }

    const { data: records, error } = await query;
    if (error) throw error;

    // Sanitize records for students - STRICT: tuition info must be completely hidden
    const sanitizedRecords = (records || []).map((r) => {
      if (isStudent) {
        const { charge_tuition, tuition_amount, ...safeFields } = r;
        return safeFields;
      }
      return r;
    });

    return NextResponse.json({
      session: sessionInfo,
      records: sanitizedRecords,
    });
  } catch (err: any) {
    console.error('Attendance records GET error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi tải danh sách điểm danh' }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; sessionId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Chỉ giáo viên mới có quyền cập nhật điểm danh' }, { status: 403 });
    }

    const auth = await getAuthenticatedClient(session);
    if (!auth) {
      return NextResponse.json({ error: 'Chưa đăng nhập Google' }, { status: 401 });
    }

    const { courseId, sessionId } = params;
    const body = await req.json();
    const { records: studentItems = [] } = body;

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // 1. Fetch attendance extension activity (course_work_id for grade syncing)
    const { data: extAct } = await supabase
      .from('class_extension_activities')
      .select('course_work_id')
      .eq('class_id', courseId)
      .eq('module_type', 'ATTENDANCE')
      .maybeSingle();

    const attendanceCourseWorkId = extAct?.course_work_id;

    // 2. Fetch student tuition configs for individual student fees
    const { data: tuitionConfigs } = await supabase
      .from('student_tuition_configs')
      .select('student_id, fee_per_session')
      .eq('class_id', courseId);

    const feeMap = new Map((tuitionConfigs || []).map((t) => [t.student_id, t.fee_per_session]));

    // Ensure all students exist in users table first
    await ensureStudentsInUsers(
      studentItems.map((item: any) => ({
        id: item.studentId,
        email: item.studentEmail || `${item.studentId}@student.class`,
        fullName: item.studentName || 'Học sinh',
      }))
    );

    // 3. Upsert attendance records into class_attendance_records
    const upsertRows = studentItems.map((item: any) => {
      const studentFee = feeMap.has(item.studentId) ? Number(feeMap.get(item.studentId)) : 0;
      return {
        session_id: sessionId,
        class_id: courseId,
        student_id: item.studentId,
        status: item.status || 'NOT_MARKED',
        absence_reason: item.absenceReason || null,
        charge_tuition: item.chargeTuition !== undefined ? Boolean(item.chargeTuition) : true,
        tuition_amount: studentFee,
        marked_at: new Date().toISOString(),
        marked_by: session.userId,
        updated_at: new Date().toISOString(),
      };
    });

    if (upsertRows.length > 0) {
      const { error: upsertErr } = await supabase
        .from('class_attendance_records')
        .upsert(upsertRows, { onConflict: 'session_id,student_id' });

      if (upsertErr) throw upsertErr;
    }

    // 4. Automatically recalculate % attendance and sync to Google Classroom Attendance Assignment
    // "Điểm của học sinh sẽ là thang 100, tính theo % số buổi học với trạng thái 'Có mặt'"
    if (attendanceCourseWorkId) {
      try {
        // Find total held/marked sessions in this course (excluding CANCELLED)
        const { data: allSessions } = await supabase
          .from('class_attendance_sessions')
          .select('id, status')
          .eq('class_id', courseId)
          .neq('status', 'CANCELLED');

        const validSessionIds = new Set((allSessions || []).map((s) => s.id));

        // Fetch all attendance records across all valid sessions for this course
        const { data: allRecords } = await supabase
          .from('attendance_records')
          .select('student_id, status, session_id')
          .eq('class_id', courseId);

        // Group by student
        const studentStats: { [studentId: string]: { total: number; present: number } } = {};
        allRecords?.forEach((r) => {
          if (!validSessionIds.has(r.session_id)) return;
          if (!studentStats[r.student_id]) {
            studentStats[r.student_id] = { total: 0, present: 0 };
          }
          studentStats[r.student_id].total += 1;
          if (r.status === 'PRESENT') {
            studentStats[r.student_id].present += 1;
          }
        });

        // Sync grade for each student whose attendance was updated
        for (const item of studentItems) {
          const stats = studentStats[item.studentId];
          const gradePercent = stats && stats.total > 0
            ? Math.round((stats.present / stats.total) * 100)
            : 100;

          try {
            await syncGradeToGoogleClassroom(auth, {
              courseId,
              courseWorkId: attendanceCourseWorkId,
              userId: item.studentId,
              assignedGrade: gradePercent,
              draftGrade: gradePercent,
            });
          } catch (syncErr: any) {
            console.warn(`Sync attendance grade notice for student ${item.studentId}:`, syncErr.message);
          }
        }
      } catch (autoGradeErr: any) {
        console.warn('Auto grade calculation notice:', autoGradeErr.message);
      }
    }

    // 5. Automatically change session status to 'COMPLETED' after teacher finishes marking attendance
    // "Completed (tự động đổi sau khi giáo viên đã điểm danh xong)"
    try {
      const { data: currentRecords } = await supabase
        .from('attendance_records')
        .select('status')
        .eq('session_id', sessionId)
        .eq('class_id', courseId);

      const hasRecords = Boolean(currentRecords && currentRecords.length > 0);
      const isFinished = hasRecords && currentRecords!.every((r) => r.status && r.status !== 'NOT_MARKED');

      if (isFinished) {
        await supabase
          .from('class_attendance_sessions')
          .update({ status: 'COMPLETED' })
          .eq('id', sessionId)
          .eq('class_id', courseId)
          .neq('status', 'CANCELLED');
      }
    } catch (stErr: any) {
      console.warn('Auto set session status to COMPLETED notice:', stErr.message);
    }

    return NextResponse.json({
      success: true,
      updatedCount: upsertRows.length,
    });
  } catch (err: any) {
    console.error('Attendance records POST error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi lưu điểm danh' }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; sessionId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Chỉ giáo viên mới có quyền cập nhật tính học phí' }, { status: 403 });
    }

    const { courseId, sessionId } = params;
    const body = await req.json();
    const { studentId, chargeTuition } = body;

    if (!studentId) {
      return NextResponse.json({ error: 'Thiếu studentId' }, { status: 400 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // 1. Fetch custom student fee (individual per-student)
    const { data: customFee } = await supabase
      .from('student_tuition_configs')
      .select('fee_per_session')
      .eq('class_id', courseId)
      .eq('student_id', studentId)
      .maybeSingle();
    const studentFee = customFee ? Number(customFee.fee_per_session) : 0;

    // 2. Check if record exists
    const { data: existing } = await supabase
      .from('class_attendance_records')
      .select('id, charge_tuition')
      .eq('session_id', sessionId)
      .eq('student_id', studentId)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('class_attendance_records')
        .update({
          charge_tuition: Boolean(chargeTuition),
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.id);
    } else {
      await ensureStudentsInUsers([{ id: studentId }]);
      await supabase
        .from('class_attendance_records')
        .insert({
          session_id: sessionId,
          class_id: courseId,
          student_id: studentId,
          status: 'NOT_MARKED',
          charge_tuition: Boolean(chargeTuition),
          tuition_amount: studentFee,
          marked_at: new Date().toISOString(),
          marked_by: session.userId,
          updated_at: new Date().toISOString(),
        });
    }

    // 3. Compute updated totalChargedSessions and totalTuition for this student
    const { data: allRecords } = await supabase
      .from('class_attendance_records')
      .select('charge_tuition')
      .eq('class_id', courseId)
      .eq('student_id', studentId);

    const totalChargedSessions = (allRecords || []).filter((r) => r.charge_tuition !== false).length;
    const totalTuition = totalChargedSessions * studentFee;

    return NextResponse.json({
      success: true,
      studentId,
      chargeTuition: Boolean(chargeTuition),
      totalChargedSessions,
      totalTuition,
    });
  } catch (err: any) {
    console.error('Attendance records PATCH error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi cập nhật học phí' }, { status: 500 });
  }
}
