import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import {
  getCourseDetails,
  getCourseStudents,
  createAttendanceSpreadsheet,
} from '@/lib/google-classroom';
import { formatDate } from '@/lib/date-format';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest, props: { params: Promise<{ courseId: string }> }) {
  const params = await props.params;
  try {
    const session = await getCurrentSession();
    if (!session || session.role === 'student') {
      return NextResponse.json({ error: 'Chỉ giáo viên mới có quyền xuất Google Sheet học phí' }, { status: 403 });
    }

    const auth = await getAuthenticatedClient(session);
    if (!auth) {
      return NextResponse.json({ error: 'Chưa đăng nhập Google' }, { status: 401 });
    }

    const { courseId } = params;
    const body = await req.json();
    const { fromDate, toDate } = body;

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase chưa được cấu hình' }, { status: 500 });
    }

    // 1. Fetch course details
    const course = await getCourseDetails(auth, courseId);
    const courseTitle = `${course.name}${course.section ? ` - ${course.section}` : ''}`;

    // 2. Fetch sessions in range
    let sessionQuery = supabase
      .from('class_attendance_sessions')
      .select('*')
      .eq('class_id', courseId)
      .order('session_date', { ascending: true })
      .order('start_time', { ascending: true });

    if (fromDate) {
      sessionQuery = sessionQuery.gte('session_date', fromDate);
    }
    if (toDate) {
      sessionQuery = sessionQuery.lte('session_date', toDate);
    }

    const { data: sessions, error: sErr } = await sessionQuery;
    if (sErr) throw sErr;

    if (!sessions || sessions.length === 0) {
      return NextResponse.json({ error: 'Không tìm thấy buổi học nào để xuất dữ liệu' }, { status: 400 });
    }

    // 3. Fetch students
    const students = await getCourseStudents(auth, courseId).catch(() => []);

    // 4. Fetch individual student tuition configs
    const { data: tuitionConfigs } = await supabase
      .from('student_tuition_configs')
      .select('*')
      .eq('class_id', courseId);

    const feeMap = new Map((tuitionConfigs || []).map((t) => [t.student_id, Number(t.fee_per_session)]));
    const currencyMap = new Map((tuitionConfigs || []).map((t) => [t.student_id, (t.currency || 'VND').trim().toUpperCase()]));

    // 5. Fetch attendance records for these sessions
    const sessionIds = sessions.map((s) => s.id);
    const { data: records } = await supabase
      .from('attendance_records')
      .select('*')
      .in('session_id', sessionIds);

    // Map: studentId -> sessionId -> record
    const recordMatrix: { [studentId: string]: { [sessionId: string]: any } } = {};
    (records || []).forEach((r) => {
      if (!recordMatrix[r.student_id]) recordMatrix[r.student_id] = {};
      recordMatrix[r.student_id][r.session_id] = r;
    });

    // Helper status label
    const formatStatus = (rec?: any) => {
      if (!rec || rec.status === 'NOT_MARKED') return '-';
      switch (rec.status) {
        case 'PRESENT': return 'Có mặt';
        case 'EXCUSED_ABSENCE': return `Vắng${rec.absence_reason ? ` (${rec.absence_reason})` : ''}`;
        case 'UNEXCUSED_ABSENCE': return `Vắng${rec.absence_reason ? ` (${rec.absence_reason})` : ''}`;
        case 'LATE': return 'Đi trễ';
        case 'EARLY_LEAVE': return 'Về sớm';
        default: return rec.status;
      }
    };

    // 6. Build Google Sheet 2D Rows Array
    const sheetTitle = `Điểm danh & Học phí - ${courseTitle} (${formatDate(new Date())})`;

    const rows: (string | number)[][] = [];

    // Header info rows
    rows.push([`BÁO CÁO ĐIỂM DANH & HỌC PHÍ - ${courseTitle.toUpperCase()}`]);
    rows.push([
      `Khoảng ngày: ${fromDate ? formatDate(fromDate) : 'Tất cả'} đến ${toDate ? formatDate(toDate) : 'Tất cả'} | Tổng số buổi: ${sessions.length} buổi`
    ]);
    rows.push([]);

    // Table Header Row
    const headerRow: string[] = ['STT', 'Họ và tên', 'Email'];
    sessions.forEach((s) => {
      headerRow.push(`B${s.session_number} (${formatDate(s.session_date)})`);
    });
    headerRow.push('Có mặt', 'Vắng', 'Trễ/Về sớm', 'Buổi tính phí', 'Tiền tệ', 'Mức phí / buổi', 'Tổng học phí');
    rows.push(headerRow);

    // Data rows
    let grandTotalFee = 0;
    let grandTotalChargedSessions = 0;

    students.forEach((std, idx) => {
      const studentFee = feeMap.has(std.id) ? (feeMap.get(std.id) || 0) : 0;
      const studentCurrency = currencyMap.get(std.id) || 'VND';
      let presentCount = 0;
      let absentCount = 0;
      let lateCount = 0;
      let chargedCount = 0;
      let totalFee = 0;

      const row: (string | number)[] = [
        idx + 1,
        std.fullName || 'Học sinh',
        std.email || '',
      ];

      sessions.forEach((s) => {
        const rec = recordMatrix[std.id]?.[s.id];
        row.push(formatStatus(rec));

        if (rec) {
          if (rec.status === 'PRESENT') presentCount += 1;
          else if (rec.status === 'EXCUSED_ABSENCE' || rec.status === 'UNEXCUSED_ABSENCE') absentCount += 1;
          else if (rec.status === 'LATE' || rec.status === 'EARLY_LEAVE') lateCount += 1;

          if (rec.charge_tuition) {
            chargedCount += 1;
            totalFee += (Number(rec.tuition_amount) || studentFee);
          }
        }
      });

      grandTotalFee += totalFee;
      grandTotalChargedSessions += chargedCount;

      row.push(presentCount, absentCount, lateCount, chargedCount, studentCurrency, studentFee, totalFee);
      rows.push(row);
    });

    // Summary Row
    const summaryRow: (string | number)[] = ['TỔNG CỘNG', '', ''];
    sessions.forEach(() => summaryRow.push(''));
    summaryRow.push('', '', '', grandTotalChargedSessions, '', '', grandTotalFee);
    rows.push(summaryRow);

    // 7. Create Google Sheet
    const { spreadsheetUrl } = await createAttendanceSpreadsheet(auth, {
      title: sheetTitle,
      rows,
    });

    return NextResponse.json({
      success: true,
      spreadsheetUrl,
    });
  } catch (err: any) {
    console.error('Export sheet error:', err);
    return NextResponse.json({ error: err.message || 'Lỗi xuất Google Sheet' }, { status: 500 });
  }
}
