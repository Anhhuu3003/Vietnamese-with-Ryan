-- ==============================================================
-- Vietnamese with Ryan - Clean Database Schema for Supabase
-- Core purpose: Internal teacher whitelist & Course templates
-- ==============================================================

-- 1. Teachers Whitelist (Quản lý danh sách giáo viên nội bộ được cấp quyền)
CREATE TABLE IF NOT EXISTS teachers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    google_id TEXT UNIQUE,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    avatar_url TEXT,
    refresh_token TEXT,
    role TEXT DEFAULT 'teacher', -- 'admin' | 'teacher'
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_teachers_email ON teachers(email);
CREATE INDEX IF NOT EXISTS idx_teachers_google_id ON teachers(google_id);

-- --------------------------------------------------------------
-- ĐỀ XUẤT CÁC BẢNG QUẢN LÝ KHÓA HỌC MẪU (COURSE TEMPLATES)
-- --------------------------------------------------------------

-- 2. Template Courses (Khóa học mẫu dựng sẵn nội dung)
CREATE TABLE IF NOT EXISTS template_courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,                     -- Ví dụ: 'Tiếng Việt Sơ cấp A1 - 10 Tuần'
    code TEXT,                               -- Ví dụ: 'VWR-A1'
    section TEXT,                            -- Ví dụ: '10 Tuần - 30 Buổi'
    description_heading TEXT,                -- Đề cương tóm tắt
    description TEXT,                        -- Mục tiêu & mô tả chi tiết khóa học
    theme_color TEXT DEFAULT '#ab2124',      -- Màu chủ đề chuẩn của khóa
    grade_categories JSONB DEFAULT '[]'::jsonb, -- Thang điểm mẫu: [{"name": "Homework", "weight": 40}, {"name": "Quizzes", "weight": 60}]
    created_by UUID REFERENCES teachers(id) ON DELETE SET NULL,
    is_public BOOLEAN DEFAULT true,          -- Dùng chung nội bộ hay riêng tư
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Template Topics (Chủ đề bài giảng mẫu theo tuần / bài)
CREATE TABLE IF NOT EXISTS template_topics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_course_id UUID NOT NULL REFERENCES template_courses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,                      -- Ví dụ: 'Chủ đề 1: Chào hỏi & Đại từ xưng hô'
    order_index INTEGER DEFAULT 0,           -- Thứ tự hiển thị 1, 2, 3...
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_template_topics_course ON template_topics(template_course_id);

-- 4. Template Activities (Hoạt động / Bài tập / Tài liệu mẫu dựng sẵn)
CREATE TABLE IF NOT EXISTS template_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_course_id UUID NOT NULL REFERENCES template_courses(id) ON DELETE CASCADE,
    template_topic_id UUID REFERENCES template_topics(id) ON DELETE SET NULL,
    title TEXT NOT NULL,                     -- Ví dụ: 'Trắc nghiệm: 20 từ vựng Chào hỏi'
    description TEXT,                        -- Hướng dẫn học sinh
    work_type TEXT DEFAULT 'ASSIGNMENT',     -- 'ASSIGNMENT' | 'QUESTION' | 'MATERIAL' | 'MOD_ACTIVITY'
    max_points NUMERIC DEFAULT 100,          -- Thang điểm tối đa
    grade_category_name TEXT,                -- Tương ứng với nhóm điểm trong grade_categories
    due_days_offset INTEGER DEFAULT 7,       -- Số ngày hạn nộp tính từ khi tạo khóa học
    mod_type TEXT,                           -- 'quiz' | 'flashcard' | 'speaking' | 'dialogue'
    content_payload JSONB DEFAULT '{}'::jsonb, -- Dữ liệu câu hỏi, đáp án, link tài liệu...
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_template_activities_course ON template_activities(template_course_id);
CREATE INDEX IF NOT EXISTS idx_template_activities_topic ON template_activities(template_topic_id);

-- 5. Student Activity Logs (Ghi nhận bài làm & đồng bộ điểm các hoạt động /mod/...)
CREATE TABLE IF NOT EXISTS student_activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id TEXT NOT NULL,                 -- Google Classroom Course ID
    course_work_id TEXT NOT NULL,            -- Google Classroom CourseWork ID
    student_google_id TEXT,
    student_email TEXT,
    student_name TEXT,
    activity_type TEXT DEFAULT 'quiz',       -- 'quiz', 'speaking', etc.
    score NUMERIC,                           -- Điểm làm được trên web
    max_score NUMERIC DEFAULT 100,
    synced_to_classroom BOOLEAN DEFAULT false,
    synced_at TIMESTAMPTZ,
    details JSONB DEFAULT '{}'::jsonb,       -- Chi tiết bài làm: câu đúng/sai, thời gian hoàn thành
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_work ON student_activity_logs(course_work_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_student ON student_activity_logs(student_email);

-- Row Level Security (RLS)
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all access to service role for teachers" ON teachers;
CREATE POLICY "Allow all access to service role for teachers" ON teachers FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all access to service role for template_courses" ON template_courses;
CREATE POLICY "Allow all access to service role for template_courses" ON template_courses FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all access to service role for template_topics" ON template_topics;
CREATE POLICY "Allow all access to service role for template_topics" ON template_topics FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all access to service role for template_activities" ON template_activities;
CREATE POLICY "Allow all access to service role for template_activities" ON template_activities FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all access to service role for student_activity_logs" ON student_activity_logs;
CREATE POLICY "Allow all access to service role for student_activity_logs" ON student_activity_logs FOR ALL USING (true);
