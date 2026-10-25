import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { ensureStudentsInUsers } from '@/lib/users';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId } = params;
    const isStudent = session.role === 'student';

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    let query = supabase
      .from('student_leave_requests')
      .select('*, class_sessions(id, session_number, title, session_date, start_time, end_time, status)')
      .eq('class_id', courseId)
      .order('created_at', { ascending: false });

    if (isStudent) {
      query = query.or(`student_id.eq.${session.userId},student_email.eq.${session.email}`);
    }

    const { data: requests, error } = await query;
    if (error) throw error;

    return NextResponse.json({
      requests: requests || [],
    });
  } catch (err: any) {
    console.error('Leave requests GET error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi tải danh sách đơn xin nghỉ' }, { status: 500 });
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
    const isTeacher = session.role !== 'student';
    const body = await req.json();
    const { sessionId, reason, studentId, studentName: customStudentName, studentEmail: customStudentEmail } = body;

    if (!sessionId) {
      return NextResponse.json({ error: 'Vui lòng chọn buổi học xin nghỉ' }, { status: 400 });
    }
    if (!reason || !reason.trim()) {
      return NextResponse.json({ error: 'Vui lòng nhập lý do xin nghỉ phép' }, { status: 400 });
    }
    if (isTeacher && !studentId) {
      return NextResponse.json({ error: 'Vui lòng chọn học sinh nghỉ học' }, { status: 400 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // Verify session exists
    const { data: targetSession, error: sErr } = await supabase
      .from('class_attendance_sessions')
      .select('id, title, session_date, status')
      .eq('id', sessionId)
      .eq('class_id', courseId)
      .single();

    if (sErr || !targetSession) {
      return NextResponse.json({ error: 'Không tìm thấy buổi học tương ứng' }, { status: 404 });
    }

    let targetStudentId = session.userId;
    let targetStudentName = session.name || 'Học sinh';
    let targetStudentEmail = session.email;
    let requestStatus = 'PENDING';

    if (isTeacher && studentId) {
      targetStudentId = studentId;
      targetStudentName = customStudentName || 'Học sinh';
      targetStudentEmail = customStudentEmail || '';

      const { data: stdInfo } = await supabase
        .from('attendance_records')
        .select('student_name, student_email')
        .eq('class_id', courseId)
        .eq('student_id', studentId)
        .limit(1)
        .maybeSingle();

      if (stdInfo) {
        targetStudentName = stdInfo.student_name || targetStudentName;
        targetStudentEmail = stdInfo.student_email || targetStudentEmail;
      }

      // Teacher created request is directly approved
      requestStatus = 'APPROVED';
    }

    // Check if there is already a pending request for this session
    if (!isTeacher) {
      const { data: existing } = await supabase
        .from('student_leave_requests')
        .select('id, status')
        .eq('session_id', sessionId)
        .eq('student_id', targetStudentId)
        .maybeSingle();

      if (existing && existing.status === 'PENDING') {
        return NextResponse.json({ error: 'Đã có đơn xin nghỉ phép đang chờ duyệt cho buổi học này' }, { status: 400 });
      }
    }

    // Ensure student exists in central users table before inserting
    await ensureStudentsInUsers([
      {
        id: targetStudentId,
        email: targetStudentEmail || `${targetStudentId}@student.local`,
        fullName: targetStudentName,
      },
    ]);

    const { data: createdRequest, error: insErr } = await supabase
      .from('class_leave_requests')
      .insert({
        class_id: courseId,
        session_id: sessionId,
        student_id: targetStudentId,
        reason: reason.trim(),
        status: requestStatus,
        reviewed_by: isTeacher ? session.userId : null,
        reviewed_at: isTeacher ? new Date().toISOString() : null,
      })
      .select('*')
      .single();

    if (insErr) throw insErr;

    // If created by teacher, automatically update attendance record to EXCUSED_ABSENCE
    if (isTeacher) {
      const { data: customFee } = await supabase
        .from('student_tuition_configs')
        .select('fee_per_session')
        .eq('class_id', courseId)
        .eq('student_id', targetStudentId)
        .maybeSingle();

      const tuitionAmount = customFee ? Number(customFee.fee_per_session) : 0;

      // Preserve existing charge_tuition setting if already set, otherwise default to true
      const { data: existingRec } = await supabase
        .from('class_attendance_records')
        .select('charge_tuition')
        .eq('session_id', sessionId)
        .eq('student_id', targetStudentId)
        .maybeSingle();

      const keepCharge = existingRec?.charge_tuition !== undefined ? Boolean(existingRec.charge_tuition) : true;

      await supabase
        .from('class_attendance_records')
        .upsert(
          {
            session_id: sessionId,
            class_id: courseId,
            student_id: targetStudentId,
            status: 'EXCUSED_ABSENCE',
            absence_reason: reason.trim(),
            charge_tuition: keepCharge,
            tuition_amount: tuitionAmount,
            marked_at: new Date().toISOString(),
            marked_by: session.userId,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'session_id,student_id' }
        );
    }

    return NextResponse.json({
      success: true,
      request: createdRequest,
    });
  } catch (err: any) {
    console.error('Leave request POST error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi gửi đơn xin nghỉ' }, { status: 500 });
  }
}
