import { getClassroomClient } from '@/lib/google-classroom';

/**
 * Helper to recalculate publish/due dates of coursework mapped to session numbers
 * when sessions are created, cancelled, rescheduled, or restored.
 * Adjusts coursework to SCHEDULED state with scheduledTime matching the target session date/time.
 */
export async function recalculateCourseWorkPublishDates(auth: any, courseId: string, supabase: any) {
  try {
    // 1. Fetch all mapped coursework from template_coursework_settings
    const { data: mappings, error: mapErr } = await supabase
      .from('template_coursework_settings')
      .select('course_work_id, session_number')
      .eq('class_id', courseId)
      .not('session_number', 'is', null);

    if (mapErr || !mappings || mappings.length === 0) return;

    // 2. Fetch all active (NON-CANCELLED) sessions ordered by date
    const { data: activeSessions, error: sessErr } = await supabase
      .from('class_attendance_sessions')
      .select('session_number, session_date, start_time, end_time')
      .eq('class_id', courseId)
      .neq('status', 'CANCELLED')
      .order('session_date', { ascending: true })
      .order('start_time', { ascending: true });

    if (sessErr || !activeSessions || activeSessions.length === 0) return;

    const classroom = getClassroomClient(auth);

    // 3. For each mapped coursework, map to the N-th active session (1-indexed)
    for (const item of mappings) {
      const targetActiveSession = activeSessions[item.session_number - 1];
      if (targetActiveSession && targetActiveSession.session_date) {
        const [yearStr, monthStr, dayStr] = targetActiveSession.session_date.split('-');
        const [hourStr, minStr] = (targetActiveSession.end_time || '23:59').split(':');

        const year = parseInt(yearStr, 10);
        const month = parseInt(monthStr, 10);
        const day = parseInt(dayStr, 10);
        const hours = parseInt(hourStr, 10) || 23;
        const minutes = parseInt(minStr, 10) || 59;

        // Session start time for scheduled publishing
        const sessionStartTime = targetActiveSession.start_time || '08:00';
        const [sHourStr, sMinStr] = sessionStartTime.split(':');
        const sHour = parseInt(sHourStr, 10) || 8;
        const sMin = parseInt(sMinStr, 10) || 0;

        // Format to ISO 8601 with +07:00 (Vietnam time)
        const scheduledDateIso = new Date(
          `${targetActiveSession.session_date}T${String(sHour).padStart(2, '0')}:${String(sMin).padStart(2, '0')}:00+07:00`
        ).toISOString();

        // Google Classroom requires scheduledTime to be strictly in the future (at least ~1 min ahead)
        const isFuture = new Date(scheduledDateIso).getTime() > Date.now() + 60000;

        if (isFuture) {
          try {
            await classroom.courses.courseWork.patch({
              courseId,
              id: item.course_work_id,
              updateMask: 'scheduledTime,dueDate,dueTime',
              requestBody: {
                scheduledTime: scheduledDateIso,
                dueDate: { year, month, day },
                dueTime: { hours, minutes },
              },
            });
            continue;
          } catch (schedErr: any) {
            console.warn(
              'Schedule coursework notice (may already be published):',
              item.course_work_id,
              schedErr?.message
            );
          }
        }

        // Fallback: update dueDate and dueTime only
        try {
          await classroom.courses.courseWork.patch({
            courseId,
            id: item.course_work_id,
            updateMask: 'dueDate,dueTime',
            requestBody: {
              dueDate: { year, month, day },
              dueTime: { hours, minutes },
            },
          });
        } catch (patchErr: any) {
          console.warn('Recalculate coursework date patch notice:', item.course_work_id, patchErr?.message);
        }
      }
    }
  } catch (err: any) {
    console.warn('recalculateCourseWorkPublishDates error:', err?.message);
  }
}

/**
 * Synchronizes session numbers for a course, skipping CANCELLED sessions in the numbering sequence.
 * Active (SCHEDULED, COMPLETED) sessions are numbered 1, 2, 3... in chronological order.
 * Cancelled sessions are assigned session_number = 0 so they do not consume a sequence number.
 */
export async function syncSessionNumbers(courseId: string, supabase: any) {
  try {
    const { data: allSessions, error } = await supabase
      .from('class_attendance_sessions')
      .select('id, status, session_number, session_date, start_time')
      .eq('class_id', courseId)
      .order('session_date', { ascending: true })
      .order('start_time', { ascending: true });

    if (error || !allSessions || allSessions.length === 0) return;

    let activeIndex = 0;
    for (const s of allSessions) {
      if (s.status !== 'CANCELLED') {
        activeIndex += 1;
        if (s.session_number !== activeIndex) {
          await supabase
            .from('class_attendance_sessions')
            .update({ session_number: activeIndex })
            .eq('id', s.id);
        }
      } else {
        if (s.session_number !== 0) {
          await supabase
            .from('class_attendance_sessions')
            .update({ session_number: 0 })
            .eq('id', s.id);
        }
      }
    }
  } catch (err: any) {
    console.warn('syncSessionNumbers error:', err?.message);
  }
}
