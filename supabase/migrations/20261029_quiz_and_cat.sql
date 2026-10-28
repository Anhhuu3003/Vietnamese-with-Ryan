-- Migration: Quiz Module, Question Bank, CAT (EduCAT IRT) and Placement Tests
-- Date: 2026-10-29

-- 1. Question Bank Categories (Infinite Hierarchy)
CREATE TABLE IF NOT EXISTS public.quiz_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID REFERENCES public.quiz_categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quiz_categories_parent ON public.quiz_categories(parent_id);

-- 2. Question Bank Questions with CAT (IRT 2PL/3PL) Parameters
CREATE TABLE IF NOT EXISTS public.quiz_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.quiz_categories(id) ON DELETE SET NULL,
  level TEXT NOT NULL CHECK (level IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  qtype TEXT NOT NULL CHECK (qtype IN (
    'multiple_choice',
    'multi_select',
    'true_false',
    'fill_in_blanks',
    'open_ended',
    'passage',
    'drag_and_drop',
    'dropdown',
    'categorize',
    'reorder',
    'match',
    'hot_text',
    'match_table_grid',
    'labeling',
    'hotspot'
  )),
  title TEXT NOT NULL,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  explanation TEXT,
  audio_url TEXT,
  image_url TEXT,
  -- CAT Parameters
  cat_a NUMERIC NOT NULL DEFAULT 1.0, -- Discrimination parameter a
  cat_b NUMERIC NOT NULL DEFAULT 0.0, -- Difficulty parameter b (-3.0 to +3.0)
  cat_c NUMERIC NOT NULL DEFAULT 0.0, -- Guessing parameter c
  times_answered INTEGER NOT NULL DEFAULT 0,
  times_correct INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quiz_questions_category ON public.quiz_questions(category_id);
CREATE INDEX IF NOT EXISTS idx_quiz_questions_level ON public.quiz_questions(level);
CREATE INDEX IF NOT EXISTS idx_quiz_questions_qtype ON public.quiz_questions(qtype);

-- 3. Class Quiz Activities (Multi-Part Quizzes)
CREATE TABLE IF NOT EXISTS public.class_quiz_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id TEXT NOT NULL,
  course_work_id TEXT,
  title TEXT NOT NULL,
  description TEXT,
  parts JSONB NOT NULL DEFAULT '[]'::jsonb,
  time_limit_minutes INTEGER DEFAULT 0,
  passing_score NUMERIC DEFAULT 0,
  config JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_class_quiz_activities_class ON public.class_quiz_activities(class_id);
CREATE INDEX IF NOT EXISTS idx_class_quiz_activities_course_work ON public.class_quiz_activities(course_work_id);

-- 4. Quiz Submissions & Student Results
CREATE TABLE IF NOT EXISTS public.quiz_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id TEXT,
  activity_id TEXT NOT NULL,
  student_id TEXT,
  student_name TEXT,
  student_email TEXT NOT NULL,
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  results JSONB DEFAULT '{}'::jsonb,
  score NUMERIC DEFAULT 0,
  total_points NUMERIC DEFAULT 0,
  estimated_theta NUMERIC DEFAULT 0.0,
  is_graded BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quiz_submissions_activity ON public.quiz_submissions(activity_id);
CREATE INDEX IF NOT EXISTS idx_quiz_submissions_student ON public.quiz_submissions(student_email);

-- 5. Placement Tests (Computerized Adaptive Testing - CAT)
CREATE TABLE IF NOT EXISTS public.placement_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id TEXT,
  student_name TEXT,
  student_email TEXT,
  current_theta NUMERIC DEFAULT 0.0,
  estimated_level TEXT DEFAULT 'B1',
  questions_administered JSONB DEFAULT '[]'::jsonb,
  responses JSONB DEFAULT '[]'::jsonb,
  status TEXT DEFAULT 'in_progress',
  score NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_placement_tests_email ON public.placement_tests(student_email);
CREATE INDEX IF NOT EXISTS idx_placement_tests_status ON public.placement_tests(status);

-- Enable RLS and add public access policies
ALTER TABLE public.quiz_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_quiz_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.placement_tests ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quiz_categories' AND policyname = 'Allow all for anon and authenticated') THEN
    CREATE POLICY "Allow all for anon and authenticated" ON public.quiz_categories FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quiz_questions' AND policyname = 'Allow all for anon and authenticated') THEN
    CREATE POLICY "Allow all for anon and authenticated" ON public.quiz_questions FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'class_quiz_activities' AND policyname = 'Allow all for anon and authenticated') THEN
    CREATE POLICY "Allow all for anon and authenticated" ON public.class_quiz_activities FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quiz_submissions' AND policyname = 'Allow all for anon and authenticated') THEN
    CREATE POLICY "Allow all for anon and authenticated" ON public.quiz_submissions FOR ALL USING (true) WITH CHECK (true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'placement_tests' AND policyname = 'Allow all for anon and authenticated') THEN
    CREATE POLICY "Allow all for anon and authenticated" ON public.placement_tests FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;
