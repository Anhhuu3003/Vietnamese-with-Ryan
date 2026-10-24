import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import {
  createCalendarSessionEvent,
  getCourseDetails,
  updateCalendarSessionEvent,
} from '@/lib/google-classroom';

export const dynamic = 'force-dynamic';

export async function POST(
  req: NextRequest,
  { params }: { params: { courseId: string } }
) {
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

        if (!sess.google_calendar_event_id && !isCancelled) {
          // Create new calendar event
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
        } else if (sess.google_calendar_event_id) {
          // Update existing event
          await updateCalendarSessionEvent(auth, calendarId, sess.google_calendar_event_id, {
            summary: eventTitle,
            description: desc,
            sessionDate: sess.session_date,
            startTime: sess.start_time || '08:00',
            endTime: sess.end_time || '09:30',
            isCancelled,
          });
          syncedCount++;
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
