-- ==============================================================
-- Migration: Rename teachers table to users & add role support
-- ==============================================================

DO $$
BEGIN
  -- If table teachers exists and table users does not, rename it
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'teachers') 
     AND NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'users') THEN
    ALTER TABLE teachers RENAME TO users;
  END IF;
END $$;

-- Ensure users table exists with proper structure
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

-- Indices for performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Allow full access to service role
DROP POLICY IF EXISTS "Allow all access to service role for users" ON users;
CREATE POLICY "Allow all access to service role for users" ON users FOR ALL USING (true);
