-- ==============================================================
-- Vietnamese with Ryan - Clean Database Schema for Supabase
-- Core purpose: Internal teacher whitelist & Course templates
-- ==============================================================

-- 1. Users Table (Quản lý danh sách giáo viên & học viên trong hệ thống)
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
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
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
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all access to service role for users" ON users;
CREATE POLICY "Allow all access to service role for users" ON users FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all access to service role for template_courses" ON template_courses;
CREATE POLICY "Allow all access to service role for template_courses" ON template_courses FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all access to service role for template_topics" ON template_topics;
CREATE POLICY "Allow all access to service role for template_topics" ON template_topics FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all access to service role for template_activities" ON template_activities;
CREATE POLICY "Allow all access to service role for template_activities" ON template_activities FOR ALL USING (true);

-- 6. Course Colors (Bảng màu sắc có thể chọn trong khóa học do giáo viên quản lý)
CREATE TABLE IF NOT EXISTS course_colors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    hex TEXT NOT NULL UNIQUE,
    is_default BOOLEAN DEFAULT false,
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE course_colors ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all access to service role for course_colors" ON course_colors;
CREATE POLICY "Allow all access to service role for course_colors" ON course_colors FOR ALL USING (true);

INSERT INTO course_colors (name, hex, is_default, order_index) VALUES
    ('Đỏ thương hiệu (Brand Red)', '#ab2124', true, 1),
    ('Vàng thương hiệu (Brand Yellow)', '#ffc000', false, 2),
    ('Xanh dương Google (Blue)', '#1a73e8', false, 3),
    ('Xanh lá cây (Green)', '#1e8e3e', false, 4),
    ('Tím hoàng gia (Purple)', '#9334e6', false, 5),
    ('Cam rực rỡ (Orange)', '#e37400', false, 6),
    ('Xanh lơ biển (Teal)', '#12b5cb', false, 7),
    ('Hồng phong lan (Pink)', '#e52592', false, 8),
    ('Xám thanh lịch (Slate)', '#5f6368', false, 9)
ON CONFLICT (hex) DO NOTHING;

