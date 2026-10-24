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
  { params }: { params: { courseId: string; sessionId: string } }
) {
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

    // 3. Update Google Calendar event if calendarId exists
    const course = await getCourseDetails(auth, courseId);
    const calendarId = course.calendarId || 'primary';

    if (calendarId) {
      const summary = `${course.name}${course.section ? ` - ${course.section}` : ''}`;
      if (currentSession.google_calendar_event_id) {
        try {
          await updateCalendarSessionEvent(auth, calendarId, currentSession.google_calendar_event_id, {
            summary,
            description: `Buổi học #${currentSession.session_number}: ${updatePayload.title || currentSession.title}\n${updatePayload.notes ?? currentSession.notes ?? ''}`,
            sessionDate: updatePayload.session_date || currentSession.session_date,
            startTime: updatePayload.start_time || currentSession.start_time,
            endTime: updatePayload.end_time || currentSession.end_time,
            isCancelled: updatePayload.status === 'CANCELLED',
          });
        } catch (calUpErr: any) {
          console.warn('Update calendar event notice:', calUpErr.message);
        }
      } else if (updatePayload.status !== 'CANCELLED') {
        try {
          const calEvent = await createCalendarSessionEvent(auth, calendarId, {
            summary,
            description: `Buổi học #${currentSession.session_number}: ${updatePayload.title || currentSession.title}\n${updatePayload.notes ?? currentSession.notes ?? ''}`,
            sessionDate: updatePayload.session_date || currentSession.session_date,
            startTime: updatePayload.start_time || currentSession.start_time,
            endTime: updatePayload.end_time || currentSession.end_time,
          });
          if (calEvent?.id) {
            updatePayload.google_calendar_event_id = calEvent.id;
          }
        } catch (calInsErr: any) {
          console.warn('Create calendar event on update notice:', calInsErr.message);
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
  { params }: { params: { courseId: string; sessionId: string } }
) {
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
      const calendarId = course.calendarId || courseId;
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
