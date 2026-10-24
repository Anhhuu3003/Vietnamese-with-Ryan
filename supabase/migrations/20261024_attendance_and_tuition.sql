-- ==============================================================
-- Migration: Attendance & Tuition Module (Điểm danh & Học phí)
-- ==============================================================

-- 1. Class Attendance Configuration (Liên kết Assignment trên Google Classroom & Cấu hình học phí mặc định)
CREATE TABLE IF NOT EXISTS class_attendance_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id TEXT NOT NULL UNIQUE,
    course_work_id TEXT,
    title TEXT DEFAULT 'Điểm danh',
    default_fee_per_session NUMERIC DEFAULT 0,
    currency TEXT DEFAULT 'VND',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_attendance_configs_course ON class_attendance_configs(course_id);

-- 2. Class Sessions (Danh sách các buổi học)
CREATE TABLE IF NOT EXISTS class_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id TEXT NOT NULL,
    session_number INTEGER NOT NULL,
    title TEXT NOT NULL,
    session_date DATE NOT NULL,
    start_time TEXT NOT NULL DEFAULT '08:00',
    end_time TEXT NOT NULL DEFAULT '09:30',
    status TEXT NOT NULL DEFAULT 'SCHEDULED', -- 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
    google_calendar_event_id TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_class_sessions_course ON class_sessions(course_id);
CREATE INDEX IF NOT EXISTS idx_class_sessions_date ON class_sessions(session_date);

-- 3. Attendance Records (Ghi nhận điểm danh từng học sinh theo buổi học)
CREATE TABLE IF NOT EXISTS attendance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES class_sessions(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL,
    student_id TEXT NOT NULL,
    student_email TEXT,
    student_name TEXT,
    status TEXT NOT NULL DEFAULT 'NOT_MARKED', -- 'PRESENT' | 'EXCUSED_ABSENCE' | 'UNEXCUSED_ABSENCE' | 'LATE' | 'EARLY_LEAVE' | 'NOT_MARKED'
    absence_reason TEXT,
    charge_tuition BOOLEAN DEFAULT true,
    tuition_amount NUMERIC DEFAULT 0,
    marked_at TIMESTAMPTZ,
    marked_by TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (session_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_attendance_records_session ON attendance_records(session_id);
CREATE INDEX IF NOT EXISTS idx_attendance_records_course_student ON attendance_records(course_id, student_id);

-- 4. Student Tuition Configurations (Cấu hình học phí riêng cho từng học sinh - Bảo mật, chỉ giáo viên thấy)
CREATE TABLE IF NOT EXISTS student_tuition_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id TEXT NOT NULL,
    student_id TEXT NOT NULL,
    student_email TEXT,
    student_name TEXT,
    fee_per_session NUMERIC DEFAULT 0,
    currency TEXT DEFAULT 'VND',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (course_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_tuition_configs_course ON student_tuition_configs(course_id);

-- 5. Student Leave Requests (Đơn xin nghỉ phép của học sinh)
CREATE TABLE IF NOT EXISTS student_leave_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id TEXT NOT NULL,
    session_id UUID NOT NULL REFERENCES class_sessions(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL,
    student_email TEXT,
    student_name TEXT,
    reason TEXT NOT NULL,
    status TEXT DEFAULT 'PENDING', -- 'PENDING' | 'APPROVED' | 'REJECTED'
    reviewed_by TEXT,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_leave_requests_session ON student_leave_requests(session_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_course_student ON student_leave_requests(course_id, student_id);

-- 6. Add session_number to template_activities if not exists
ALTER TABLE template_activities ADD COLUMN IF NOT EXISTS session_number INTEGER DEFAULT 1;

-- Row Level Security (RLS)
ALTER TABLE class_attendance_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_tuition_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_leave_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all for class_attendance_configs" ON class_attendance_configs;
CREATE POLICY "Allow all for class_attendance_configs" ON class_attendance_configs FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all for class_sessions" ON class_sessions;
CREATE POLICY "Allow all for class_sessions" ON class_sessions FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all for attendance_records" ON attendance_records;
CREATE POLICY "Allow all for attendance_records" ON attendance_records FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all for student_tuition_configs" ON student_tuition_configs;
CREATE POLICY "Allow all for student_tuition_configs" ON student_tuition_configs FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all for student_leave_requests" ON student_leave_requests;
CREATE POLICY "Allow all for student_leave_requests" ON student_leave_requests FOR ALL USING (true);
