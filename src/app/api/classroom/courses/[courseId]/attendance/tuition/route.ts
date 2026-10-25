import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { getCourseStudents } from '@/lib/google-classroom';
import { ensureStudentsInUsers } from '@/lib/users';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    // STRICT SECURITY: Students cannot see tuition
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Không có quyền truy cập dữ liệu học phí' }, { status: 403 });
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

    // 1. Fetch students from Google Classroom & ensure they exist in central users table
    let classroomStudents: any[] = [];
    try {
      classroomStudents = await getCourseStudents(auth, courseId);
      await ensureStudentsInUsers(classroomStudents);
    } catch (gcErr: any) {
      console.warn('getCourseStudents warning in tuition GET:', gcErr.message);
    }

    // 2. Fetch custom tuition configs with users relationship (individual per-student fee)
    const { data: tuitionConfigs } = await supabase
      .from('student_tuition_configs')
      .select('*')
      .eq('class_id', courseId);

    const currency = (tuitionConfigs || []).find((t: any) => t.currency && t.currency.trim())?.currency?.trim() || 'VND';
    const customFeeMap = new Map((tuitionConfigs || []).map((t) => [t.student_id, t]));

    // 3. Fetch attendance records to compute accrued tuition
    const { data: records } = await supabase
      .from('attendance_records')
      .select('student_id, student_name, student_email, charge_tuition, tuition_amount, status')
      .eq('class_id', courseId);

    // Group attendance counts and accrued fee by student
    const studentAccrued: { [studentId: string]: { chargedSessions: number; attendedCount: number } } = {};
    (records || []).forEach((r) => {
      if (!studentAccrued[r.student_id]) {
        studentAccrued[r.student_id] = { chargedSessions: 0, attendedCount: 0 };
      }
      if (r.status === 'PRESENT') {
        studentAccrued[r.student_id].attendedCount += 1;
      }
      // Rule: "Lúc nào cũng tính học phí, các trạng thái điểm danh không được ảnh hưởng đến switch này"
      // charge_tuition is true unless explicitly set to false
      if (r.charge_tuition !== false) {
        studentAccrued[r.student_id].chargedSessions += 1;
      }
    });

    // Unified student list: Google Classroom students + DB students
    const studentMap = new Map<string, { id: string; fullName: string; email: string; photoUrl: string | null }>();

    classroomStudents.forEach((s) => {
      if (s.id) {
        studentMap.set(s.id, {
          id: s.id,
          fullName: s.fullName || 'Học sinh',
          email: s.email || '',
          photoUrl: s.photoUrl || null,
        });
      }
    });

    // Merge from attendance_records (if any student wasn't in Classroom list)
    (records || []).forEach((r: any) => {
      if (r.student_id && !studentMap.has(r.student_id)) {
        studentMap.set(r.student_id, {
          id: r.student_id,
          fullName: r.student_name || 'Học sinh',
          email: r.student_email || '',
          photoUrl: null,
        });
      }
    });

    // Merge from student_tuition_configs
    (tuitionConfigs || []).forEach((t: any) => {
      if (t.student_id && !studentMap.has(t.student_id)) {
        studentMap.set(t.student_id, {
          id: t.student_id,
          fullName: t.student_name || 'Học sinh',
          email: t.student_email || '',
          photoUrl: null,
        });
      }
    });

    const studentTuitionList = Array.from(studentMap.values()).map((s) => {
      const custom = customFeeMap.get(s.id);
      const feePerSession = custom ? Number(custom.fee_per_session) : 0;
      const accrued = studentAccrued[s.id] || { chargedSessions: 0, attendedCount: 0 };
      const computedTotalTuition = accrued.chargedSessions * feePerSession;
      const studentCurrency = custom?.currency ? String(custom.currency).trim().toUpperCase() : 'VND';

      return {
        // Support both snake_case and camelCase for 100% frontend compatibility
        student_id: s.id,
        studentId: s.id,
        student_name: s.fullName || 'Học sinh',
        name: s.fullName || 'Học sinh',
        student_email: s.email || '',
        email: s.email || '',
        avatar_url: s.photoUrl || null,
        avatarUrl: s.photoUrl || null,
        fee_per_session: feePerSession,
        feePerSession: feePerSession,
        has_custom_fee: Boolean(custom),
        hasCustomFee: Boolean(custom),
        charged_sessions: accrued.chargedSessions,
        chargedSessions: accrued.chargedSessions,
        total_charged_sessions: accrued.chargedSessions,
        totalChargedSessions: accrued.chargedSessions,
        attended_count: accrued.attendedCount,
        attendedCount: accrued.attendedCount,
        total_tuition: computedTotalTuition,
        totalTuition: computedTotalTuition,
        currency: studentCurrency,
        notes: custom?.notes || '',
      };
    });

    return NextResponse.json({
      currency,
      students: studentTuitionList,
    });
  } catch (err: any) {
    console.error('Tuition GET error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi tải cấu hình học phí' }, { status: 500 });
  }
}

export async function POST(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Không có quyền thay đổi học phí' }, { status: 403 });
    }

    const { courseId } = params;
    const body = await req.json();
    const {
      studentFees,
      customFees,
    } = body;

    const incomingStudentFees = studentFees || customFees || [];

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // Upsert individual student fees (normalized in class_student_tuition with users FK)
    if (Array.isArray(incomingStudentFees) && incomingStudentFees.length > 0) {
      await ensureStudentsInUsers(
        incomingStudentFees.map((sf: any) => ({
          id: sf.studentId || sf.student_id,
          email: sf.studentEmail || sf.student_email || `${sf.studentId || sf.student_id}@student.class`,
          fullName: sf.studentName || sf.student_name || 'Học sinh',
        }))
      );

      const rows = incomingStudentFees
        .map((sf: any) => {
          const sId = sf.studentId || sf.student_id;
          const feeVal = sf.feePerSession !== undefined ? sf.feePerSession : sf.fee_per_session;
          const studentCurrency = sf.currency ? String(sf.currency).trim().toUpperCase() : 'VND';
          return {
            class_id: courseId,
            student_id: sId,
            fee_per_session: Number(feeVal) || 0,
            currency: studentCurrency || 'VND',
            notes: sf.notes || null,
            updated_at: new Date().toISOString(),
          };
        })
        .filter((r) => Boolean(r.student_id));

      if (rows.length > 0) {
        const { error: upsertErr } = await supabase
          .from('class_student_tuition')
          .upsert(rows, { onConflict: 'class_id,student_id' });

        if (upsertErr) throw upsertErr;

        // Synchronize tuition_amount for students with updated fees
        for (const r of rows) {
          await supabase
            .from('class_attendance_records')
            .update({
              tuition_amount: r.fee_per_session,
              updated_at: new Date().toISOString(),
            })
            .eq('class_id', courseId)
            .eq('student_id', r.student_id);
        }
      }
    }

    return NextResponse.json({
      success: true,
    });
  } catch (err: any) {
    console.error('Tuition POST error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi lưu học phí' }, { status: 500 });
  }
}
