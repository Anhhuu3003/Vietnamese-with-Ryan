import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { ensureStudentsInUsers } from '@/lib/users';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; requestId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const isTeacher = session.role !== 'student';
    const { courseId, requestId } = params;
    const body = await req.json();
    const { status, reason, sessionId } = body;

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // 1. Fetch leave request
    const { data: request, error: reqErr } = await supabase
      .from('student_leave_requests')
      .select('*')
      .eq('id', requestId)
      .eq('class_id', courseId)
      .single();

    if (reqErr || !request) {
      return NextResponse.json({ error: 'Không tìm thấy đơn xin nghỉ' }, { status: 404 });
    }

    // Students can only edit their own pending requests
    if (!isTeacher) {
      if (request.student_id !== session.userId && request.student_email !== session.email) {
        return NextResponse.json({ error: 'Không có quyền chỉnh sửa đơn này' }, { status: 403 });
      }
      if (request.status !== 'PENDING') {
        return NextResponse.json({ error: 'Không thể chỉnh sửa đơn đã được duyệt hoặc từ chối' }, { status: 400 });
      }
    }

    const updatePayload: any = {
      updated_at: new Date().toISOString(),
    };

    if (reason !== undefined && reason.trim()) {
      updatePayload.reason = reason.trim();
    }
    if (sessionId !== undefined && sessionId) {
      updatePayload.session_id = sessionId;
    }
    if (isTeacher && status) {
      if (status !== 'APPROVED' && status !== 'REJECTED' && status !== 'PENDING') {
        return NextResponse.json({ error: 'Trạng thái không hợp lệ' }, { status: 400 });
      }
      updatePayload.status = status;
      updatePayload.reviewed_by = session.userId;
      updatePayload.reviewed_at = new Date().toISOString();
    }

    // 2. Update request in DB
    const { data: updatedReq, error: updErr } = await supabase
      .from('class_leave_requests')
      .update(updatePayload)
      .eq('id', requestId)
      .select('*')
      .single();

    if (updErr) throw updErr;

    const effectiveStatus = updatePayload.status || request.status;
    const effectiveSessionId = updatePayload.session_id || request.session_id;
    const effectiveReason = updatePayload.reason || request.reason;

    // 3. Coordinate attendance_records
    if (effectiveStatus === 'APPROVED') {
      // If session changed, revert old session record
      if (updatePayload.session_id && updatePayload.session_id !== request.session_id) {
        await supabase
          .from('class_attendance_records')
          .update({
            status: 'NOT_MARKED',
            absence_reason: null,
            updated_at: new Date().toISOString(),
          })
          .eq('session_id', request.session_id)
          .eq('student_id', request.student_id);
      }

      // Fetch student fee
      const { data: customFee } = await supabase
        .from('student_tuition_configs')
        .select('fee_per_session')
        .eq('class_id', courseId)
        .eq('student_id', request.student_id)
        .maybeSingle();

      const tuitionAmount = customFee ? Number(customFee.fee_per_session) : 0;

      // Preserve existing charge_tuition setting if already set, otherwise default to true
      const { data: existingRec } = await supabase
        .from('class_attendance_records')
        .select('charge_tuition')
        .eq('session_id', effectiveSessionId)
        .eq('student_id', request.student_id)
        .maybeSingle();

      const keepCharge = existingRec?.charge_tuition !== undefined ? Boolean(existingRec.charge_tuition) : true;

      // Ensure student exists in users before upsert
      await ensureStudentsInUsers([
        {
          id: request.student_id,
          email: request.student_email || `${request.student_id}@student.local`,
          fullName: request.student_name,
        },
      ]);

      await supabase
        .from('class_attendance_records')
        .upsert(
          {
            session_id: effectiveSessionId,
            class_id: courseId,
            student_id: request.student_id,
            status: 'EXCUSED_ABSENCE',
            absence_reason: effectiveReason,
            charge_tuition: keepCharge,
            tuition_amount: tuitionAmount,
            marked_at: new Date().toISOString(),
            marked_by: session.userId,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'session_id,student_id' }
        );
    } else if (effectiveStatus === 'REJECTED' || effectiveStatus === 'PENDING') {
      // If previously approved, revert attendance to NOT_MARKED
      await supabase
        .from('class_attendance_records')
        .update({
          status: 'NOT_MARKED',
          absence_reason: null,
          updated_at: new Date().toISOString(),
        })
        .eq('session_id', request.session_id)
        .eq('student_id', request.student_id)
        .eq('status', 'EXCUSED_ABSENCE');
    }

    return NextResponse.json({
      success: true,
      request: updatedReq,
    });
  } catch (err: any) {
    console.error('Leave request PATCH error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi xử lý đơn xin nghỉ' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; requestId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const isTeacher = session.role !== 'student';
    const { courseId, requestId } = params;

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // 1. Fetch leave request
    const { data: request, error: reqErr } = await supabase
      .from('student_leave_requests')
      .select('*')
      .eq('id', requestId)
      .eq('class_id', courseId)
      .single();

    if (reqErr || !request) {
      return NextResponse.json({ error: 'Không tìm thấy đơn xin nghỉ' }, { status: 404 });
    }

    // Permissions check
    if (!isTeacher) {
      if (request.student_id !== session.userId && request.student_email !== session.email) {
        return NextResponse.json({ error: 'Không có quyền xóa đơn này' }, { status: 403 });
      }
    }

    // 2. If it was approved, revert attendance record back to NOT_MARKED
    if (request.status === 'APPROVED') {
      await supabase
        .from('class_attendance_records')
        .update({
          status: 'NOT_MARKED',
          absence_reason: null,
          updated_at: new Date().toISOString(),
        })
        .eq('session_id', request.session_id)
        .eq('student_id', request.student_id)
        .eq('status', 'EXCUSED_ABSENCE');
    }

    // 3. Delete leave request
    const { error: delErr } = await supabase
      .from('class_leave_requests')
      .delete()
      .eq('id', requestId)
      .eq('class_id', courseId);

    if (delErr) throw delErr;

    return NextResponse.json({
      success: true,
      deletedId: requestId,
    });
  } catch (err: any) {
    console.error('Leave request DELETE error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi xóa đơn xin nghỉ' }, { status: 500 });
  }
}
