-- ==============================================================
-- Migration: Normalize Schema, Add Foreign Keys, Remove Redundancies
-- ==============================================================

-- 1. Ensure users table has a UNIQUE constraint on google_id
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'users_google_id_key' OR conname = 'users_google_id_unique'
    ) THEN
        ALTER TABLE users ADD CONSTRAINT users_google_id_unique UNIQUE (google_id);
    END IF;
END $$;

-- 2. Backfill all students from child tables into users table
INSERT INTO users (google_id, email, name, role, is_active)
SELECT 
    student_id AS google_id, 
    MAX(COALESCE(student_email, student_id || '@placeholder.email')) AS email, 
    MAX(COALESCE(student_name, 'Học sinh')) AS name, 
    'student' AS role, 
    true AS is_active
FROM (
    SELECT student_id, student_email, student_name FROM attendance_records WHERE student_id IS NOT NULL
    UNION ALL
    SELECT student_id, student_email, student_name FROM student_tuition_configs WHERE student_id IS NOT NULL
    UNION ALL
    SELECT student_id, student_email, student_name FROM student_leave_requests WHERE student_id IS NOT NULL
    UNION ALL
    SELECT student_google_id AS student_id, student_email, student_name FROM student_activity_logs WHERE student_google_id IS NOT NULL
) s
GROUP BY student_id
ON CONFLICT (google_id) DO UPDATE 
SET name = COALESCE(EXCLUDED.name, users.name),
    email = CASE 
        WHEN users.email LIKE '%@placeholder.email' AND EXCLUDED.email NOT LIKE '%@placeholder.email' 
        THEN EXCLUDED.email 
        ELSE users.email 
    END;

-- 3. Merge class_session_work into class_coursework_settings
ALTER TABLE class_coursework_settings ADD COLUMN IF NOT EXISTS session_number INTEGER;

DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'class_session_work') THEN
        INSERT INTO class_coursework_settings (class_id, course_work_id, session_number)
        SELECT course_id AS class_id, course_work_id, session_number
        FROM class_session_work
        ON CONFLICT (class_id, course_work_id) DO UPDATE SET session_number = EXCLUDED.session_number;

        DROP TABLE class_session_work CASCADE;
    END IF;
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'course_session_work') THEN
        DROP TABLE course_session_work CASCADE;
    END IF;
END $$;

-- 4. Standardize table naming with class_ prefix according to architecture rules
-- 4a. Rename student_tuition_configs -> class_student_tuition
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'student_tuition_configs') 
       AND NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'class_student_tuition') THEN
        ALTER TABLE student_tuition_configs RENAME TO class_student_tuition;
    END IF;
END $$;

-- Ensure class_id column exists on class_student_tuition (alias course_id to class_id if needed)
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'class_student_tuition' AND column_name = 'course_id')
       AND NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'class_student_tuition' AND column_name = 'class_id') THEN
        ALTER TABLE class_student_tuition RENAME COLUMN course_id TO class_id;
    END IF;
END $$;

-- 4b. Rename attendance_records -> class_attendance_records
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'attendance_records') 
       AND NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'class_attendance_records') THEN
        ALTER TABLE attendance_records RENAME TO class_attendance_records;
    END IF;
END $$;

DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'class_attendance_records' AND column_name = 'course_id')
       AND NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'class_attendance_records' AND column_name = 'class_id') THEN
        ALTER TABLE class_attendance_records RENAME COLUMN course_id TO class_id;
    END IF;
END $$;

-- 4c. Rename student_leave_requests -> class_leave_requests
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'student_leave_requests') 
       AND NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'class_leave_requests') THEN
        ALTER TABLE student_leave_requests RENAME TO class_leave_requests;
    END IF;
END $$;

DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'class_leave_requests' AND column_name = 'course_id')
       AND NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'class_leave_requests' AND column_name = 'class_id') THEN
        ALTER TABLE class_leave_requests RENAME COLUMN course_id TO class_id;
    END IF;
END $$;

-- 4d. Rename student_activity_logs -> class_activity_logs
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'student_activity_logs') 
       AND NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'class_activity_logs') THEN
        ALTER TABLE student_activity_logs RENAME TO class_activity_logs;
    END IF;
END $$;

DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'class_activity_logs' AND column_name = 'course_id')
       AND NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'class_activity_logs' AND column_name = 'class_id') THEN
        ALTER TABLE class_activity_logs RENAME COLUMN course_id TO class_id;
    END IF;
    IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'class_activity_logs' AND column_name = 'student_google_id')
       AND NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'class_activity_logs' AND column_name = 'student_id') THEN
        ALTER TABLE class_activity_logs RENAME COLUMN student_google_id TO student_id;
    END IF;
END $$;

-- 4e. Drop redundant class_attendance_configs table (individual tuition in class_student_tuition)
DROP TABLE IF EXISTS class_attendance_configs CASCADE;

-- 4f. Rename class_sessions -> class_attendance_sessions & link to class_extension_activities
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'class_sessions')
       AND NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'class_attendance_sessions') THEN
        ALTER TABLE class_sessions RENAME TO class_attendance_sessions;
    END IF;
END $$;

DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'class_attendance_sessions' AND column_name = 'course_id')
       AND NOT EXISTS (SELECT FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'class_attendance_sessions' AND column_name = 'class_id') THEN
        ALTER TABLE class_attendance_sessions RENAME COLUMN course_id TO class_id;
    END IF;
END $$;

ALTER TABLE class_attendance_sessions ADD COLUMN IF NOT EXISTS activity_id UUID REFERENCES class_extension_activities(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_class_att_sessions_activity ON class_attendance_sessions(activity_id);
CREATE INDEX IF NOT EXISTS idx_class_att_sessions_class ON class_attendance_sessions(class_id);
CREATE INDEX IF NOT EXISTS idx_class_att_sessions_date ON class_attendance_sessions(session_date);

-- 5. Add Foreign Key Constraints to establish relationships to users
DO $$
BEGIN
    -- class_student_tuition -> users(google_id)
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_class_student_tuition_student') THEN
        ALTER TABLE class_student_tuition 
        ADD CONSTRAINT fk_class_student_tuition_student 
        FOREIGN KEY (student_id) REFERENCES users(google_id) ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    -- class_attendance_records -> users(google_id)
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_class_attendance_records_student') THEN
        ALTER TABLE class_attendance_records 
        ADD CONSTRAINT fk_class_attendance_records_student 
        FOREIGN KEY (student_id) REFERENCES users(google_id) ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    -- class_attendance_records -> users(google_id) for marked_by
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_class_attendance_records_marked_by') THEN
        ALTER TABLE class_attendance_records 
        ADD CONSTRAINT fk_class_attendance_records_marked_by 
        FOREIGN KEY (marked_by) REFERENCES users(google_id) ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    -- class_leave_requests -> users(google_id)
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_class_leave_requests_student') THEN
        ALTER TABLE class_leave_requests 
        ADD CONSTRAINT fk_class_leave_requests_student 
        FOREIGN KEY (student_id) REFERENCES users(google_id) ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    -- class_leave_requests -> users(google_id) for reviewed_by
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_class_leave_requests_reviewed_by') THEN
        ALTER TABLE class_leave_requests 
        ADD CONSTRAINT fk_class_leave_requests_reviewed_by 
        FOREIGN KEY (reviewed_by) REFERENCES users(google_id) ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    -- class_activity_logs -> users(google_id)
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_class_activity_logs_student') THEN
        ALTER TABLE class_activity_logs 
        ADD CONSTRAINT fk_class_activity_logs_student 
        FOREIGN KEY (student_id) REFERENCES users(google_id) ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- 6. Drop redundant denormalized columns from child tables (name & email are now fetched directly from users)
ALTER TABLE class_student_tuition DROP COLUMN IF EXISTS student_name;
ALTER TABLE class_student_tuition DROP COLUMN IF EXISTS student_email;

ALTER TABLE class_attendance_records DROP COLUMN IF EXISTS student_name;
ALTER TABLE class_attendance_records DROP COLUMN IF EXISTS student_email;

ALTER TABLE class_leave_requests DROP COLUMN IF EXISTS student_name;
ALTER TABLE class_leave_requests DROP COLUMN IF EXISTS student_email;

ALTER TABLE class_activity_logs DROP COLUMN IF EXISTS student_name;
ALTER TABLE class_activity_logs DROP COLUMN IF EXISTS student_email;

-- 7. Remove legacy color tables and obsolete tables
DROP VIEW IF EXISTS course_colors CASCADE;
DROP TABLE IF EXISTS class_colors CASCADE;
DROP TABLE IF EXISTS course_colors CASCADE;
DROP TABLE IF EXISTS class_activity_orders CASCADE;

-- 7b. Rename class_activity_logs -> class_activity_attempts
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'class_activity_logs' AND table_type = 'BASE TABLE') THEN
        ALTER TABLE class_activity_logs RENAME TO class_activity_attempts;
    END IF;
END $$;

-- 7c. Rename class_coursework_settings -> template_coursework_settings
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'class_coursework_settings' AND table_type = 'BASE TABLE') THEN
        ALTER TABLE class_coursework_settings RENAME TO template_coursework_settings;
    END IF;
END $$;

-- 7d. Rename template_courses -> template_classes
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'template_courses' AND table_type = 'BASE TABLE') THEN
        ALTER TABLE template_courses RENAME TO template_classes;
    END IF;
END $$;

-- 8. Create Views for 100% Backward Compatibility
-- 8a. student_tuition_configs view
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

-- 8b. attendance_records view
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

-- 8c. student_leave_requests view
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

-- 8d. class_session_work view (backed by template_coursework_settings)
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

-- 8e. class_sessions view (backward compatibility for class_attendance_sessions)
CREATE OR REPLACE VIEW class_sessions WITH (security_invoker = true) AS
SELECT * FROM class_attendance_sessions;

-- 8f. class_coursework_settings view (backward compatibility for template_coursework_settings)
CREATE OR REPLACE VIEW class_coursework_settings WITH (security_invoker = true) AS
SELECT * FROM template_coursework_settings;

-- 8g. class_activity_logs view (backward compatibility for class_activity_attempts)
CREATE OR REPLACE VIEW class_activity_logs WITH (security_invoker = true) AS
SELECT * FROM class_activity_attempts;

-- 8h. template_courses view (backward compatibility for template_classes)
CREATE OR REPLACE VIEW template_courses WITH (security_invoker = true) AS
SELECT * FROM template_classes;

-- 9. Enable RLS on all newly named tables
ALTER TABLE class_student_tuition ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_activity_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE template_coursework_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all for class_student_tuition" ON class_student_tuition;
CREATE POLICY "Allow all for class_student_tuition" ON class_student_tuition FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all for class_attendance_records" ON class_attendance_records;
CREATE POLICY "Allow all for class_attendance_records" ON class_attendance_records FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all for class_leave_requests" ON class_leave_requests;
CREATE POLICY "Allow all for class_leave_requests" ON class_leave_requests FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all for class_activity_attempts" ON class_activity_attempts;
CREATE POLICY "Allow all for class_activity_attempts" ON class_activity_attempts FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all for template_classes" ON template_classes;
CREATE POLICY "Allow all for template_classes" ON template_classes FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all for template_coursework_settings" ON template_coursework_settings;
CREATE POLICY "Allow all for template_coursework_settings" ON template_coursework_settings FOR ALL USING (true);
