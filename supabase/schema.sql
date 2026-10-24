-- ==============================================================
-- Vietnamese with Ryan - Clean Master Database Schema for Supabase
-- Material Design 3 Architecture & Normalized Relational Database
-- ==============================================================

-- 1. Users Table (Quản lý toàn bộ tài khoản giáo viên & học sinh trong hệ thống)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    google_id TEXT UNIQUE,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    avatar_url TEXT,
    refresh_token TEXT,
    role TEXT DEFAULT 'student', -- 'admin' | 'teacher' | 'student'
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- --------------------------------------------------------------
-- 2. LỚP HỌC MẪU (CLASS TEMPLATES)
-- --------------------------------------------------------------

-- 2a. Template Classes (Khung mẫu lớp học)
CREATE TABLE IF NOT EXISTS template_classes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    code TEXT,
    section TEXT,
    description_heading TEXT,
    description TEXT,
    theme_color TEXT DEFAULT '#ab2124',
    grade_categories JSONB DEFAULT '[]'::jsonb,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    is_public BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2b. Template Topics (Chủ đề trong lớp học mẫu)
CREATE TABLE IF NOT EXISTS template_topics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_course_id UUID NOT NULL REFERENCES template_classes(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_template_topics_course ON template_topics(template_course_id);

-- 2c. Template Activities (Hoạt động / Bài tập trong lớp học mẫu)
CREATE TABLE IF NOT EXISTS template_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_course_id UUID NOT NULL REFERENCES template_classes(id) ON DELETE CASCADE,
    template_topic_id UUID REFERENCES template_topics(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT,
    work_type TEXT DEFAULT 'ASSIGNMENT', -- 'ASSIGNMENT' | 'QUESTION' | 'MATERIAL' | 'MOD_ACTIVITY'
    max_points NUMERIC DEFAULT 100,
    grade_category_name TEXT,
    due_days_offset INTEGER DEFAULT 7,
    session_number INTEGER DEFAULT 1,
    mod_type TEXT,
    content_payload JSONB DEFAULT '{}'::jsonb,
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_template_activities_course ON template_activities(template_course_id);
CREATE INDEX IF NOT EXISTS idx_template_activities_topic ON template_activities(template_topic_id);

-- 2d. Template Coursework Settings (Cấu hình giờ nộp, danh mục điểm và số thứ tự buổi học cho bài tập)
CREATE TABLE IF NOT EXISTS template_coursework_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id TEXT NOT NULL,
    course_work_id TEXT NOT NULL,
    session_number INTEGER,
    grade_category_id TEXT,
    grade_category_name TEXT,
    is_due_time_cleared BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (class_id, course_work_id)
);

CREATE INDEX IF NOT EXISTS idx_template_cw_settings_cw ON template_coursework_settings(course_work_id);

-- --------------------------------------------------------------
-- 3. CÁC MODULE MỞ RỘNG & LỚP HỌC (CLASS EXTENSIONS & ATTENDANCE)
-- Tuân thủ quy tắc tiền tố class_ theo Material Design 3 guidelines
-- --------------------------------------------------------------

-- 3a. Class Extension Activities (Registry trung tâm cho các module mở rộng như ATTENDANCE, QUIZ)
CREATE TABLE IF NOT EXISTS class_extension_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id TEXT NOT NULL,
    course_work_id TEXT NOT NULL,
    module_type TEXT NOT NULL, -- 'ATTENDANCE', 'QUIZ', etc.
    title TEXT,
    description TEXT,
    config JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (class_id, course_work_id)
);

CREATE INDEX IF NOT EXISTS idx_class_ext_activities_class ON class_extension_activities(class_id);
CREATE INDEX IF NOT EXISTS idx_class_ext_activities_cw ON class_extension_activities(course_work_id);

-- 3b. Class Attendance Sessions (Buổi học thuộc hoạt động điểm danh lớp học)
CREATE TABLE IF NOT EXISTS class_attendance_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    activity_id UUID REFERENCES class_extension_activities(id) ON DELETE CASCADE,
    class_id TEXT NOT NULL,
    session_number INTEGER NOT NULL,
    title TEXT NOT NULL,
    session_date DATE NOT NULL,
    start_time TEXT NOT NULL DEFAULT '08:00',
    end_time TEXT NOT NULL DEFAULT '09:30',
    status TEXT NOT NULL DEFAULT 'SCHEDULED', -- 'SCHEDULED' | 'COMPLETED' | 'CANCELLED'
    google_calendar_event_id TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_class_att_sessions_activity ON class_attendance_sessions(activity_id);
CREATE INDEX IF NOT EXISTS idx_class_att_sessions_class ON class_attendance_sessions(class_id);
CREATE INDEX IF NOT EXISTS idx_class_att_sessions_date ON class_attendance_sessions(session_date);

-- 3c. Class Attendance Records (Bản ghi điểm danh từng học sinh theo buổi học)
CREATE TABLE IF NOT EXISTS class_attendance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES class_attendance_sessions(id) ON DELETE CASCADE,
    class_id TEXT NOT NULL,
    student_id TEXT NOT NULL REFERENCES users(google_id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'NOT_MARKED', -- 'PRESENT' | 'EXCUSED_ABSENCE' | 'LATE' | 'EARLY_LEAVE' | 'NOT_MARKED'
    absence_reason TEXT,
    charge_tuition BOOLEAN DEFAULT true,
    tuition_amount NUMERIC DEFAULT 0,
    marked_at TIMESTAMPTZ,
    marked_by TEXT REFERENCES users(google_id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (session_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_class_attendance_records_session ON class_attendance_records(session_id);
CREATE INDEX IF NOT EXISTS idx_class_attendance_records_class_student ON class_attendance_records(class_id, student_id);

-- 3d. Class Student Tuition (Mỗi học sinh có mức học phí riêng biệt)
CREATE TABLE IF NOT EXISTS class_student_tuition (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id TEXT NOT NULL,
    student_id TEXT NOT NULL REFERENCES users(google_id) ON DELETE CASCADE,
    fee_per_session NUMERIC DEFAULT 0,
    currency TEXT DEFAULT 'VND',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (class_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_class_student_tuition_class ON class_student_tuition(class_id);

-- 3e. Class Leave Requests (Đơn xin nghỉ phép của học sinh)
CREATE TABLE IF NOT EXISTS class_leave_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id TEXT NOT NULL,
    session_id UUID NOT NULL REFERENCES class_attendance_sessions(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL REFERENCES users(google_id) ON DELETE CASCADE,
    reason TEXT NOT NULL,
    status TEXT DEFAULT 'PENDING', -- 'PENDING' | 'APPROVED' | 'REJECTED'
    reviewed_by TEXT REFERENCES users(google_id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_class_leave_requests_session ON class_leave_requests(session_id);
CREATE INDEX IF NOT EXISTS idx_class_leave_requests_class_student ON class_leave_requests(class_id, student_id);

-- 3f. Class Activity Attempts (Ghi nhận lượt làm bài & điểm của học sinh)
CREATE TABLE IF NOT EXISTS class_activity_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    class_id TEXT NOT NULL,
    course_work_id TEXT NOT NULL,
    student_id TEXT REFERENCES users(google_id) ON DELETE CASCADE,
    activity_type TEXT DEFAULT 'quiz',
    score NUMERIC,
    max_score NUMERIC DEFAULT 100,
    synced_to_classroom BOOLEAN DEFAULT false,
    synced_at TIMESTAMPTZ,
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_class_activity_attempts_cw ON class_activity_attempts(course_work_id);
CREATE INDEX IF NOT EXISTS idx_class_activity_attempts_student ON class_activity_attempts(student_id);

-- --------------------------------------------------------------
-- 4. BACKWARD COMPATIBLE VIEWS (Tương thích ngược 100% với code cũ)
-- --------------------------------------------------------------

CREATE OR REPLACE VIEW student_tuition_configs WITH (security_invoker = true) AS
SELECT 
    t.id,
    t.class_id AS course_id,
    t.class_id,
    t.student_id,
    u.email AS student_email,
    u.name AS student_name,
    u.avatar_url,
    t.fee_per_session,
    t.currency,
    t.notes,
    t.created_at,
    t.updated_at
FROM class_student_tuition t
LEFT JOIN users u ON u.google_id = t.student_id;

CREATE OR REPLACE VIEW attendance_records WITH (security_invoker = true) AS
SELECT 
    ar.id,
    ar.session_id,
    ar.class_id AS course_id,
    ar.class_id,
    ar.student_id,
    u.email AS student_email,
    u.name AS student_name,
    u.avatar_url,
    ar.status,
    ar.absence_reason,
    ar.charge_tuition,
    ar.tuition_amount,
    ar.marked_at,
    ar.marked_by,
    ar.created_at,
    ar.updated_at
FROM class_attendance_records ar
LEFT JOIN users u ON u.google_id = ar.student_id;

CREATE OR REPLACE VIEW student_leave_requests WITH (security_invoker = true) AS
SELECT 
    lr.id,
    lr.class_id AS course_id,
    lr.class_id,
    lr.session_id,
    lr.student_id,
    u.email AS student_email,
    u.name AS student_name,
    u.avatar_url,
    lr.reason,
    lr.status,
    lr.reviewed_by,
    lr.reviewed_at,
    lr.created_at
FROM class_leave_requests lr
LEFT JOIN users u ON u.google_id = lr.student_id;

CREATE OR REPLACE VIEW class_coursework_settings WITH (security_invoker = true) AS
SELECT * FROM template_coursework_settings;

CREATE OR REPLACE VIEW class_activity_logs WITH (security_invoker = true) AS
SELECT * FROM class_activity_attempts;

CREATE OR REPLACE VIEW template_courses WITH (security_invoker = true) AS
SELECT * FROM template_classes;

CREATE OR REPLACE VIEW class_session_work WITH (security_invoker = true) AS
SELECT 
    id,
    class_id AS course_id,
    class_id,
    course_work_id,
    session_number,
    created_at
FROM template_coursework_settings
WHERE session_number IS NOT NULL;

CREATE OR REPLACE VIEW class_sessions WITH (security_invoker = true) AS
SELECT * FROM class_attendance_sessions;


