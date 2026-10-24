-- ==============================================================
-- Migration: Class Extension Activities Registry & Class Naming Sync
-- ==============================================================

-- 1. Synchronize table naming: rename course_session_work to class_session_work
DO $$
BEGIN
    IF EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'course_session_work'
    ) AND NOT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'class_session_work'
    ) THEN
        ALTER TABLE course_session_work RENAME TO class_session_work;
    END IF;
END $$;

-- If class_session_work does not exist yet, create it
CREATE TABLE IF NOT EXISTS class_session_work (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id TEXT NOT NULL,
    course_work_id TEXT NOT NULL,
    session_number INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE (course_id, course_work_id)
);

CREATE INDEX IF NOT EXISTS idx_class_session_work_course ON class_session_work(course_id);
CREATE INDEX IF NOT EXISTS idx_class_session_work_cw ON class_session_work(course_work_id);

-- Clean up old legacy name if any view/table remained
DROP VIEW IF EXISTS course_session_work CASCADE;
DROP TABLE IF EXISTS course_session_work CASCADE;

-- 2. Class Extension Activities Registry
-- Stores all custom-developed modules (e.g. ATTENDANCE, QUIZ, ASSIGNMENTS+)
-- and links them directly to Google Classroom course_work_id.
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

CREATE INDEX IF NOT EXISTS idx_class_ext_activities_class_id ON class_extension_activities(class_id);
CREATE INDEX IF NOT EXISTS idx_class_ext_activities_cw_id ON class_extension_activities(course_work_id);
CREATE INDEX IF NOT EXISTS idx_class_ext_activities_module_type ON class_extension_activities(module_type);

-- Row Level Security
ALTER TABLE class_extension_activities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow all for class_extension_activities" ON class_extension_activities;
CREATE POLICY "Allow all for class_extension_activities" ON class_extension_activities FOR ALL USING (true);

-- 3. Backfill existing attendance assignments into class_extension_activities
INSERT INTO class_extension_activities (class_id, course_work_id, module_type, title, config)
SELECT 
    course_id AS class_id,
    course_work_id,
    'ATTENDANCE' AS module_type,
    COALESCE(title, 'Điểm danh / Attendance'),
    jsonb_build_object('default_fee_per_session', default_fee_per_session, 'currency', currency)
FROM class_attendance_configs
WHERE course_work_id IS NOT NULL AND course_work_id <> ''
ON CONFLICT (class_id, course_work_id) DO UPDATE 
SET title = EXCLUDED.title,
    config = EXCLUDED.config,
    updated_at = now();
