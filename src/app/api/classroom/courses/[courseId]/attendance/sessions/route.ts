import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { getCourseDetails, getCourseStudents, createCalendarSessionEvent } from '@/lib/google-classroom';
import { recalculateCourseWorkPublishDates, syncSessionNumbers } from '@/lib/attendance-sync';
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
    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // 1. Fetch sessions
    const { data: sessions, error } = await supabase
      .from('class_attendance_sessions')
      .select('*, attendance_records(id, status, charge_tuition)')
      .eq('class_id', courseId)
      .order('session_date', { ascending: true })
      .order('start_time', { ascending: true });

    if (error) throw error;

    // 2. Format with quick attendance counts and sequential numbering skipping cancelled
    let activeSeq = 0;
    const enrichedSessions = (sessions || []).map((s) => {
      const isCancelled = s.status === 'CANCELLED';
      if (!isCancelled) {
        activeSeq += 1;
      }
      const records = s.attendance_records || [];
      const presentCount = records.filter((r: any) => r.status === 'PRESENT').length;
      const absentCount = records.filter((r: any) => r.status === 'EXCUSED_ABSENCE' || r.status === 'UNEXCUSED_ABSENCE').length;
      const lateCount = records.filter((r: any) => r.status === 'LATE' || r.status === 'EARLY_LEAVE').length;
      const totalMarked = records.length;

      return {
        ...s,
        session_number: isCancelled ? 0 : (s.session_number || activeSeq),
        presentCount,
        absentCount,
        lateCount,
        totalMarked,
      };
    });

    return NextResponse.json({
      sessions: enrichedSessions,
    });
  } catch (err: any) {
    console.error('Sessions GET error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi tải danh sách buổi học' }, { status: 500 });
  }
}

export async function POST(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Chỉ giáo viên mới có quyền thêm buổi học' }, { status: 403 });
    }

    const auth = await getAuthenticatedClient(session);
    if (!auth) {
      return NextResponse.json({ error: 'Chưa đăng nhập Google' }, { status: 401 });
    }

    const { courseId } = params;
    const body = await req.json();

    const { sessionDate, startTime = '08:00', endTime = '09:30', notes = '', customTitle } = body;
    if (!sessionDate) {
      return NextResponse.json({ error: 'Vui lòng chọn ngày học' }, { status: 400 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // 1. Fetch course details to get course name & section for Google Calendar event title
    const course = await getCourseDetails(auth, courseId);
    const eventTitle = `${course.name}${course.section ? ` - ${course.section}` : ''}`;
    const displayTitle = (customTitle && customTitle.trim()) || eventTitle;

    // 2. Count existing non-cancelled sessions to determine session_number (skipping cancelled)
    const { count: existingActiveCount } = await supabase
      .from('class_attendance_sessions')
      .select('*', { count: 'exact', head: true })
      .eq('class_id', courseId)
      .neq('status', 'CANCELLED');

    const sessionNumber = (existingActiveCount || 0) + 1;

    // 2b. Lookup Attendance extension activity ID to link foreign key
    const { data: extAct } = await supabase
      .from('class_extension_activities')
      .select('id')
      .eq('class_id', courseId)
      .eq('module_type', 'ATTENDANCE')
      .maybeSingle();

    const activityId = extAct?.id || null;

    // 3. Create event on Google Calendar of the class
    let calendarEventId: string | null = null;
    let calendarNeedReauth = false;
    let calendarError: string | null = null;
    const calendarId = course.calendarId || 'primary';

    try {
      const calEvent = await createCalendarSessionEvent(auth, calendarId, {
        summary: eventTitle,
        description: `Buổi học #${sessionNumber}: ${displayTitle}\n${notes || ''}`,
        sessionDate,
        startTime,
        endTime,
      });
      if (calEvent?.id) {
        calendarEventId = calEvent.id;
      }
    } catch (calErr: any) {
      console.warn('Google Calendar create event notice:', calErr.message);
      if (
        calErr.message?.includes('insufficient') ||
        calErr.message?.includes('ACCESS_TOKEN_SCOPE_INSUFFICIENT') ||
        calErr.code === 403 ||
        calErr.status === 403
      ) {
        calendarNeedReauth = true;
      }
      calendarError = calErr.message;
    }

    // 4. Insert session into Supabase (linked to class_extension_activities via activity_id)
    const { data: newSession, error: insertError } = await supabase
      .from('class_attendance_sessions')
      .insert({
        activity_id: activityId,
        class_id: courseId,
        session_number: sessionNumber,
        title: displayTitle,
        session_date: sessionDate,
        start_time: startTime,
        end_time: endTime,
        status: 'SCHEDULED',
        google_calendar_event_id: calendarEventId,
        notes: notes || null,
      })
      .select('*')
      .single();

    if (insertError) throw insertError;

    // 5. Optionally pre-populate empty attendance records for existing students
    try {
      const students = await getCourseStudents(auth, courseId);
      if (students.length > 0) {
        // Ensure students exist in central users table first
        await ensureStudentsInUsers(students);

        // Fetch custom individual student fees
        const { data: customFees } = await supabase
          .from('class_student_tuition')
          .select('student_id, fee_per_session')
          .eq('class_id', courseId);

        const feeMap = new Map((customFees || []).map((f) => [f.student_id, f.fee_per_session]));

        const recordsToInsert = students.map((s) => ({
          session_id: newSession.id,
          class_id: courseId,
          student_id: s.id,
          status: 'NOT_MARKED',
          charge_tuition: true,
          tuition_amount: feeMap.has(s.id) ? Number(feeMap.get(s.id)) : 0,
        }));

        await supabase.from('class_attendance_records').insert(recordsToInsert);
      }
    } catch (stdErr) {
      console.warn('Pre-populating attendance records notice:', stdErr);
    }

    // 6. Synchronize session numbers skipping cancelled sessions
    await syncSessionNumbers(courseId, supabase);

    // 7. Recalculate and schedule coursework mapped to sessions
    await recalculateCourseWorkPublishDates(auth, courseId, supabase);

    return NextResponse.json({
      success: true,
      session: newSession,
      calendarEventId,
      calendarNeedReauth,
      calendarError,
    });
  } catch (err: any) {
    console.error('Session create error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi thêm buổi học' }, { status: 500 });
  }
}
