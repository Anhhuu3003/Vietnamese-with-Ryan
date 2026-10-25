import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getCalendarClient, getCourseDetails } from '@/lib/google-classroom';
import { getSupabase } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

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

    // 1. Fetch sessions from Supabase
    let sessions: any[] = [];
    if (supabase) {
      const { data: dbSessions } = await supabase
        .from('class_attendance_sessions')
        .select('*')
        .eq('class_id', courseId)
        .order('session_date', { ascending: true })
        .order('start_time', { ascending: true });

      sessions = dbSessions || [];
    }

    // 2. Fetch Google Calendar events for the course calendar (if accessible)
    let calendarEvents: any[] = [];
    try {
      const auth = await getAuthenticatedClient(session);
      const course = await getCourseDetails(auth, courseId);
      const calendarId = course.calendarId || courseId;

      if (calendarId) {
        const calendar = getCalendarClient(auth);
        const res = await calendar.events.list({
          calendarId,
          maxResults: 100,
          singleEvents: true,
          orderBy: 'startTime',
          timeMin: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
          timeMax: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
        });

        calendarEvents = (res.data.items || []).map((e) => ({
          id: e.id,
          summary: e.summary || 'Sự kiện lớp học',
          description: e.description || '',
          htmlLink: e.htmlLink || null,
          start: e.start,
          end: e.end,
        }));
      }
    } catch (calErr: any) {
      console.warn('Google Calendar events list notice (will fallback to sessions):', calErr.message);
    }

    return NextResponse.json({
      sessions,
      calendarEvents,
    });
  } catch (err: any) {
    console.error('Course calendar GET error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi tải lịch lớp học' }, { status: 500 });
  }
}
