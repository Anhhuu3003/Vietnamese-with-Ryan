import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import {
  createCalendarSessionEvent,
  getCourseDetails,
  updateCalendarSessionEvent,
  deleteCalendarSessionEvent,
} from '@/lib/google-classroom';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Chỉ giáo viên mới có quyền đồng bộ lịch học' }, { status: 403 });
    }

    const auth = await getAuthenticatedClient(session);
    if (!auth) {
      return NextResponse.json({ error: 'Chưa đăng nhập Google' }, { status: 401 });
    }

    const { courseId } = params;
    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // 1. Fetch course details
    const course = await getCourseDetails(auth, courseId);
    if (!course) {
      return NextResponse.json({ error: 'Không tìm thấy thông tin khoá học' }, { status: 404 });
    }

    const eventTitle = `${course.name}${course.section ? ` - ${course.section}` : ''}`;
    const calendarId = course.calendarId || 'primary';

    // 2. Fetch all sessions of the class
    const { data: sessions, error: fetchErr } = await supabase
      .from('class_attendance_sessions')
      .select('*')
      .eq('class_id', courseId)
      .order('session_number', { ascending: true });

    if (fetchErr) throw fetchErr;
    if (!sessions || sessions.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'Lớp học chưa có buổi học nào để đồng bộ',
        syncedCount: 0,
      });
    }

    let syncedCount = 0;
    let failedCount = 0;
    let needReauth = false;
    let lastError = '';

    for (const sess of sessions) {
      try {
        const isCancelled = sess.status === 'CANCELLED';
        const displayTitle = sess.title || eventTitle;
        const desc = `Buổi học #${sess.session_number}: ${displayTitle}\n${sess.notes || ''}`;

        if (isCancelled) {
          // Buổi học đã huỷ: Xoá sự kiện trên Google Calendar và đặt google_calendar_event_id: null
          if (sess.google_calendar_event_id) {
            await deleteCalendarSessionEvent(auth, calendarId, sess.google_calendar_event_id);
            await supabase
              .from('class_attendance_sessions')
              .update({ google_calendar_event_id: null, updated_at: new Date().toISOString() })
              .eq('id', sess.id);
            syncedCount++;
          }
        } else if (!sess.google_calendar_event_id) {
          // Buổi học chưa có sự kiện hoặc được khôi phục từ huỷ: Tạo mới sự kiện
          const calEvent = await createCalendarSessionEvent(auth, calendarId, {
            summary: eventTitle,
            description: desc,
            sessionDate: sess.session_date,
            startTime: sess.start_time || '08:00',
            endTime: sess.end_time || '09:30',
          });

          if (calEvent?.id) {
            await supabase
              .from('class_attendance_sessions')
              .update({ google_calendar_event_id: calEvent.id, updated_at: new Date().toISOString() })
              .eq('id', sess.id);
            syncedCount++;
          }
        } else {
          // Buổi học đang hoạt động: Cập nhật sự kiện hiện có trên Google Calendar
          try {
            await updateCalendarSessionEvent(auth, calendarId, sess.google_calendar_event_id, {
              summary: eventTitle,
              description: desc,
              sessionDate: sess.session_date,
              startTime: sess.start_time || '08:00',
              endTime: sess.end_time || '09:30',
            });
            syncedCount++;
          } catch (calUpErr: any) {
            // Nếu sự kiện đã bị xoá trên Calendar (404/410), tạo mới lại
            if (calUpErr.code === 404 || calUpErr.status === 404 || calUpErr.code === 410 || calUpErr.status === 410) {
              const calEvent = await createCalendarSessionEvent(auth, calendarId, {
                summary: eventTitle,
                description: desc,
                sessionDate: sess.session_date,
                startTime: sess.start_time || '08:00',
                endTime: sess.end_time || '09:30',
              });
              if (calEvent?.id) {
                await supabase
                  .from('class_attendance_sessions')
                  .update({ google_calendar_event_id: calEvent.id, updated_at: new Date().toISOString() })
                  .eq('id', sess.id);
                syncedCount++;
              }
            } else {
              throw calUpErr;
            }
          }
        }
      } catch (err: any) {
        failedCount++;
        lastError = err.message || 'Lỗi sự kiện Calendar';
        console.warn(`Sync session ${sess.id} to Google Calendar notice:`, lastError);
        if (
          err.message?.includes('insufficient') ||
          err.message?.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT') ||
          err.code === 403 ||
          err.status === 403
        ) {
          needReauth = true;
          break; // Stop loop if scopes are insufficient
        }
      }
    }

    if (needReauth) {
      return NextResponse.json({
        success: false,
        needReauth: true,
        error: 'Tài khoản chưa cấp quyền Google Calendar. Vui lòng cấp quyền để đồng bộ lịch học.',
      }, { status: 403 });
    }

    return NextResponse.json({
      success: true,
      totalSessions: sessions.length,
      syncedCount,
      failedCount,
      calendarId,
    });
  } catch (err: any) {
    console.error('Sync Google Calendar route error:', err);
    return NextResponse.json({
      error: err.message || 'Lỗi đồng bộ lịch học với Google Calendar',
      needReauth: err.message?.includes('insufficient') || err.code === 403,
    }, { status: 500 });
  }
}
