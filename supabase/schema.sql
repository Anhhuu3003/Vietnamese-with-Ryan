-- ==============================================================
-- Vietnamese with Ryan - Database Schema for Supabase
-- ==============================================================

-- 1. Teachers / Users Table
CREATE TABLE IF NOT EXISTS teachers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    google_id TEXT UNIQUE NOT NULL,
    email TEXT NOT NULL,
    name TEXT,
    avatar_url TEXT,
    refresh_token TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Index for quick lookup by Google ID
CREATE INDEX IF NOT EXISTS idx_teachers_google_id ON teachers(google_id);

-- 2. Courses Table (Đồng bộ từ Google Classroom)
CREATE TABLE IF NOT EXISTS courses (
    id TEXT PRIMARY KEY, -- Google Classroom Course ID
    teacher_google_id TEXT NOT NULL,
    name TEXT NOT NULL,
    section TEXT,
    description_heading TEXT,
    room TEXT,
    enrollment_code TEXT,
    alternate_link TEXT,
    course_state TEXT DEFAULT 'ACTIVE',
    theme_color TEXT, -- Màu chủ đề tuỳ chỉnh của khoá học (HEX: e.g. #ab2124)
    synced_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_courses_teacher ON courses(teacher_google_id);

-- 3. Students Table (Danh sách học sinh theo lớp)
CREATE TABLE IF NOT EXISTS students (
    id TEXT NOT NULL, -- Google User ID
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT NOT NULL,
    photo_url TEXT,
    synced_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (id, course_id)
);

CREATE INDEX IF NOT EXISTS idx_students_course_id ON students(course_id);

-- 4. Topics Table (Chủ đề phân nhóm)
CREATE TABLE IF NOT EXISTS topics (
    id TEXT PRIMARY KEY, -- Google Topic ID
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    synced_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_topics_course_id ON topics(course_id);

-- 5. Course Works / Activities (Bài tập, câu hỏi, trắc nghiệm)
CREATE TABLE IF NOT EXISTS course_works (
    id TEXT PRIMARY KEY, -- Google CourseWork ID
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    topic_id TEXT,
    title TEXT NOT NULL,
    description TEXT,
    max_points NUMERIC DEFAULT 100,
    work_type TEXT DEFAULT 'ASSIGNMENT',
    state TEXT DEFAULT 'PUBLISHED',
    alternate_link TEXT,
    due_date TIMESTAMPTZ,
    synced_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_course_works_course_id ON course_works(course_id);
CREATE INDEX IF NOT EXISTS idx_course_works_topic_id ON course_works(topic_id);

-- 6. Course Work Materials (Tài liệu học tập)
CREATE TABLE IF NOT EXISTS materials (
    id TEXT PRIMARY KEY, -- Google Material ID
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    topic_id TEXT,
    title TEXT NOT NULL,
    description TEXT,
    alternate_link TEXT,
    synced_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_materials_course_id ON materials(course_id);
CREATE INDEX IF NOT EXISTS idx_materials_topic_id ON materials(topic_id);

-- 7. Student Submissions & Grades (Điểm số đồng bộ Google Classroom)
CREATE TABLE IF NOT EXISTS student_submissions (
    id TEXT PRIMARY KEY, -- Google Submission ID
    course_work_id TEXT NOT NULL REFERENCES course_works(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    state TEXT,
    draft_grade NUMERIC,
    assigned_grade NUMERIC,
    alternate_link TEXT,
    synced_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_submissions_course_work ON student_submissions(course_work_id);
CREATE INDEX IF NOT EXISTS idx_submissions_user_id ON student_submissions(user_id);

-- Enable Row Level Security (RLS)
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_works ENABLE ROW LEVEL SECURITY;
ALTER TABLE materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_submissions ENABLE ROW LEVEL SECURITY;

-- Default policies allowing access with service role or public read/write for now
CREATE POLICY "Allow all access to service role for teachers" ON teachers FOR ALL USING (true);
CREATE POLICY "Allow all access to service role for courses" ON courses FOR ALL USING (true);
CREATE POLICY "Allow all access to service role for students" ON students FOR ALL USING (true);
CREATE POLICY "Allow all access to service role for topics" ON topics FOR ALL USING (true);
CREATE POLICY "Allow all access to service role for course_works" ON course_works FOR ALL USING (true);
CREATE POLICY "Allow all access to service role for materials" ON materials FOR ALL USING (true);
CREATE POLICY "Allow all access to service role for student_submissions" ON student_submissions FOR ALL USING (true);
