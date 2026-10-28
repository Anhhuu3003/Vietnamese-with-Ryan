import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession, getCourseTeacherAuthClient } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { getCourseDetails } from '@/lib/google-classroom';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  props: { params: Promise<{ courseId: string }> }
) {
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

    // 1. Fetch course details
    let courseName = 'Lớp học';
    let courseSection = '';
    try {
      const { auth } = await getCourseTeacherAuthClient(courseId);
      const gcCourse = await getCourseDetails(auth, courseId);
      if (gcCourse) {
        courseName = gcCourse.name || courseName;
        courseSection = gcCourse.section || '';
      }
    } catch (e) {
      // Fallback from class_extension_activities
      const { data: ext } = await supabase
        .from('class_extension_activities')
        .select('title')
        .eq('class_id', courseId)
        .eq('module_type', 'ATTENDANCE')
        .maybeSingle();
      if (ext?.title) courseName = ext.title;
    }

    // 2. Fetch all attendance sessions of the class
    const { data: sessions, error: sessErr } = await supabase
      .from('class_attendance_sessions')
      .select('*')
      .eq('class_id', courseId)
      .order('session_date', { ascending: false });

    if (sessErr) {
      console.error('Error fetching sessions for student:', sessErr);
      return NextResponse.json({ error: 'Lỗi tải danh sách buổi học' }, { status: 500 });
    }

    const sessionList = sessions || [];

    // 3. Fetch attendance records for this student
    const studentEmail = session.email.trim().toLowerCase();
    const { data: records, error: recErr } = await supabase
      .from('attendance_records')
      .select('*')
      .eq('class_id', courseId)
      .or(`student_id.eq.${session.userId},student_email.ilike.${studentEmail}`);

    if (recErr) {
      console.error('Error fetching records for student:', recErr);
    }

    const studentRecords = records || [];
    const recordBySessionId = new Map(studentRecords.map((r) => [r.session_id, r]));

    // 4. Fetch tuition config for this student
    const { data: tuitionConfig } = await supabase
      .from('student_tuition_configs')
      .select('*')
      .eq('class_id', courseId)
      .or(`student_id.eq.${session.userId},student_email.ilike.${studentEmail}`)
      .maybeSingle();

    // 5. Compute Attendance Stats
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let excusedCount = 0;
    let chargedSessions = 0;

    const mergedSessions = sessionList.map((s) => {
      const rec = recordBySessionId.get(s.id);
      let studentStatus = 'UNRECORDED';
      let charged = false;

      if (rec) {
        studentStatus = rec.status || 'UNRECORDED';
        charged = rec.charge_tuition !== false;
      } else if (s.status === 'COMPLETED') {
        studentStatus = 'ABSENT';
        charged = true;
      }

      if (studentStatus === 'PRESENT') presentCount++;
      else if (studentStatus === 'ABSENT') absentCount++;
      else if (studentStatus === 'LATE') lateCount++;
      else if (studentStatus === 'EXCUSED') excusedCount++;

      if (charged && s.status === 'COMPLETED') {
        chargedSessions++;
      }

      return {
        id: s.id,
        sessionNumber: s.session_number,
        title: s.title,
        sessionDate: s.session_date,
        startTime: s.start_time,
        endTime: s.end_time,
        status: s.status, // SCHEDULED, COMPLETED, CANCELLED
        studentStatus,
        charged,
        notes: s.notes || null,
      };
    });

    const completedSessionsCount = sessionList.filter((s) => s.status === 'COMPLETED').length;
    const attendanceRate = completedSessionsCount > 0
      ? Math.min(100, Math.round(((presentCount + (lateCount * 0.8)) / completedSessionsCount) * 100))
      : 100;

    // 6. Compute Tuition Stats
    const tuitionPerSession = tuitionConfig?.tuition_per_session || 0;
    const currency = tuitionConfig?.currency || 'VND';
    const isFree = Boolean(tuitionConfig?.is_free);
    const hasTuition = tuitionPerSession > 0 || isFree;
    const totalAccrued = isFree ? 0 : chargedSessions * tuitionPerSession;

    return NextResponse.json({
      course: {
        id: courseId,
        name: courseName,
        section: courseSection,
      },
      student: {
        id: session.userId,
        name: session.name,
        email: session.email,
        picture: session.picture || null,
      },
      stats: {
        totalSessions: sessionList.length,
        completedSessions: completedSessionsCount,
        presentCount,
        absentCount,
        lateCount,
        excusedCount,
        attendanceRate,
      },
      tuition: {
        hasTuition,
        isFree,
        tuitionPerSession,
        currency,
        chargedSessions,
        totalAccrued,
      },
      sessions: mergedSessions,
    });
  } catch (err: any) {
    console.error('Attendance student-view GET error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi tải dữ liệu điểm danh học sinh' }, { status: 500 });
  }
}
