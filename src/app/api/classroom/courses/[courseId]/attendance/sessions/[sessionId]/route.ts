import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import {
  getCourseDetails,
  createCalendarSessionEvent,
  updateCalendarSessionEvent,
  deleteCalendarSessionEvent,
  getClassroomClient,
} from '@/lib/google-classroom';
import { recalculateCourseWorkPublishDates, syncSessionNumbers } from '@/lib/attendance-sync';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; sessionId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Chỉ giáo viên mới có quyền cập nhật buổi học' }, { status: 403 });
    }

    const auth = await getAuthenticatedClient(session);
    if (!auth) {
      return NextResponse.json({ error: 'Chưa đăng nhập Google' }, { status: 401 });
    }

    const { courseId, sessionId } = params;
    const body = await req.json();

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // 1. Fetch current session record
    const { data: currentSession, error: fetchErr } = await supabase
      .from('class_attendance_sessions')
      .select('*')
      .eq('id', sessionId)
      .eq('class_id', courseId)
      .single();

    if (fetchErr || !currentSession) {
      return NextResponse.json({ error: 'Không tìm thấy buổi học' }, { status: 404 });
    }

    // 2. Prepare update payload
    const updatePayload: any = {
      updated_at: new Date().toISOString(),
    };
    if (body.title !== undefined) updatePayload.title = body.title.trim();
    if (body.sessionDate !== undefined) updatePayload.session_date = body.sessionDate;
    if (body.startTime !== undefined) updatePayload.start_time = body.startTime;
    if (body.endTime !== undefined) updatePayload.end_time = body.endTime;
    if (body.status !== undefined) updatePayload.status = body.status;
    if (body.notes !== undefined) updatePayload.notes = body.notes;

    const statusChanged = body.status !== undefined && body.status !== currentSession.status;
    const dateChanged = body.sessionDate !== undefined && body.sessionDate !== currentSession.session_date;

    // 3. Synchronize with Google Calendar according to status and adjustments:
    // Rule:
    // - Khi điều chỉnh buổi học (ngày, giờ, tiêu đề, ghi chú): cập nhật luôn event của Google Calendar.
    // - Khi buổi học ở trạng thái huỷ (CANCELLED) hoặc bị xoá: xoá luôn sự kiện trên Google Calendar, google_calendar_event_id = null.
    // - Ngược lại nếu đổi trạng thái từ huỷ sang trạng thái khác (SCHEDULED/COMPLETED): khôi phục lại sự kiện trên Google Calendar.
    const course = await getCourseDetails(auth, courseId);
    const calendarId = course.calendarId || 'primary';

    const targetStatus = updatePayload.status !== undefined ? updatePayload.status : currentSession.status;
    const targetTitle = updatePayload.title !== undefined ? updatePayload.title : currentSession.title;
    const targetDate = updatePayload.session_date || currentSession.session_date;
    const targetStartTime = updatePayload.start_time || currentSession.start_time || '08:00';
    const targetEndTime = updatePayload.end_time || currentSession.end_time || '09:30';
    const targetNotes = updatePayload.notes !== undefined ? updatePayload.notes : currentSession.notes;

    if (calendarId) {
      const summary = `${course.name}${course.section ? ` - ${course.section}` : ''}`;
      const description = `Buổi học #${currentSession.session_number}: ${targetTitle}\n${targetNotes || ''}`;

      if (targetStatus === 'CANCELLED') {
        // Trạng thái HUỶ: Xoá luôn sự kiện trên Google Calendar
        if (currentSession.google_calendar_event_id) {
          try {
            await deleteCalendarSessionEvent(auth, calendarId, currentSession.google_calendar_event_id);
          } catch (calDelErr: any) {
            console.warn('Delete calendar event on cancel notice:', calDelErr.message);
          }
        }
        updatePayload.google_calendar_event_id = null;
      } else {
        // Trạng thái KHÔNG HUỶ (SCHEDULED, COMPLETED):
        // Nếu trước đó đang bị huỷ hoặc chưa có event: tạo mới / khôi phục lại sự kiện
        if (currentSession.status === 'CANCELLED' || !currentSession.google_calendar_event_id) {
          try {
            const calEvent = await createCalendarSessionEvent(auth, calendarId, {
              summary,
              description,
              sessionDate: targetDate,
              startTime: targetStartTime,
              endTime: targetEndTime,
            });
            if (calEvent?.id) {
              updatePayload.google_calendar_event_id = calEvent.id;
            }
          } catch (calInsErr: any) {
            console.warn('Create calendar event on restore notice:', calInsErr.message);
          }
        } else {
          // Buổi học đang hoạt động và được điều chỉnh: Cập nhật luôn sự kiện trên Google Calendar
          try {
            await updateCalendarSessionEvent(auth, calendarId, currentSession.google_calendar_event_id, {
              summary,
              description,
              sessionDate: targetDate,
              startTime: targetStartTime,
              endTime: targetEndTime,
            });
          } catch (calUpErr: any) {
            // Nếu sự kiện không còn tồn tại trên Google Calendar (404/410), tạo lại sự kiện mới
            if (calUpErr.code === 404 || calUpErr.status === 404 || calUpErr.code === 410 || calUpErr.status === 410) {
              try {
                const calEvent = await createCalendarSessionEvent(auth, calendarId, {
                  summary,
                  description,
                  sessionDate: targetDate,
                  startTime: targetStartTime,
                  endTime: targetEndTime,
                });
                if (calEvent?.id) {
                  updatePayload.google_calendar_event_id = calEvent.id;
                }
              } catch (_) {}
            } else {
              console.warn('Update calendar event on session adjust notice:', calUpErr.message);
            }
          }
        }
      }
    }

    // 4. Update in Supabase
    const { data: updatedSession, error: updateErr } = await supabase
      .from('class_attendance_sessions')
      .update(updatePayload)
      .eq('id', sessionId)
      .select('*')
      .single();

    if (updateErr) throw updateErr;

    // 5. Automatic recalculation of sequence numbers and coursework publish dates if status was cancelled / restored / date changed
    if (statusChanged || dateChanged) {
      await syncSessionNumbers(courseId, supabase);
      await recalculateCourseWorkPublishDates(auth, courseId, supabase);
    }

    return NextResponse.json({
      success: true,
      session: updatedSession,
    });
  } catch (err: any) {
    console.error('Session update error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi cập nhật buổi học' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  props: { params: Promise<{ courseId: string; sessionId: string }> }
) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Chỉ giáo viên mới có quyền xóa buổi học' }, { status: 403 });
    }

    const auth = await getAuthenticatedClient(session);
    if (!auth) {
      return NextResponse.json({ error: 'Chưa đăng nhập Google' }, { status: 401 });
    }

    const { courseId, sessionId } = params;
    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // 1. Fetch session to get Google Calendar event ID
    const { data: curSession } = await supabase
      .from('class_attendance_sessions')
      .select('google_calendar_event_id')
      .eq('id', sessionId)
      .eq('class_id', courseId)
      .single();

    if (curSession?.google_calendar_event_id) {
      const course = await getCourseDetails(auth, courseId);
      const calendarId = course.calendarId || 'primary';
      if (calendarId) {
        await deleteCalendarSessionEvent(auth, calendarId, curSession.google_calendar_event_id);
      }
    }

    // 2. Delete session (cascade deletes attendance_records & student_leave_requests)
    const { error } = await supabase
      .from('class_attendance_sessions')
      .delete()
      .eq('id', sessionId)
      .eq('class_id', courseId);

    if (error) throw error;

    // 3. Recalculate session sequence numbers and coursework dates
    await syncSessionNumbers(courseId, supabase);
    await recalculateCourseWorkPublishDates(auth, courseId, supabase);

    return NextResponse.json({
      success: true,
    });
  } catch (err: any) {
    console.error('Session delete error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi xóa buổi học' }, { status: 500 });
  }
}
