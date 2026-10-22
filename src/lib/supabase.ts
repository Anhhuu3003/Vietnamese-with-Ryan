import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseKey && 
  supabaseUrl.startsWith('https://') && 
  !supabaseUrl.includes('your-project')
);

let supabaseInstance: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) {
    return null;
  }
  if (!supabaseInstance) {
    supabaseInstance = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
      },
    });
  }
  return supabaseInstance;
}

export interface DatabaseStatus {
  connected: boolean;
  url: string;
  tables: {
    teachers: boolean;
    courses: boolean;
    students: boolean;
    topics: boolean;
    course_works: boolean;
    materials: boolean;
    student_submissions: boolean;
  };
  missingTables: string[];
  allTablesReady: boolean;
  error?: string;
}

/**
 * Checks connectivity and verifies whether the expected schema tables exist
 */
export async function checkDatabaseHealth(): Promise<DatabaseStatus> {
  const status: DatabaseStatus = {
    connected: false,
    url: supabaseUrl,
    tables: {
      teachers: false,
      courses: false,
      students: false,
      topics: false,
      course_works: false,
      materials: false,
      student_submissions: false,
    },
    missingTables: [],
    allTablesReady: false,
  };

  const client = getSupabase();
  if (!client) {
    status.error = 'Supabase chưa được cấu hình biến môi trường';
    return status;
  }

  const tableList = [
    'teachers',
    'courses',
    'students',
    'topics',
    'course_works',
    'materials',
    'student_submissions',
  ] as const;

  try {
    for (const tbl of tableList) {
      const { error } = await client.from(tbl).select('*').limit(1);
      if (!error || error.code !== 'PGRST205') {
        // PGRST205 means table not found in schema cache
        status.tables[tbl] = true;
      } else {
        status.tables[tbl] = false;
        status.missingTables.push(tbl);
      }
    }
    status.connected = true;
    status.allTablesReady = status.missingTables.length === 0;
  } catch (err: any) {
    status.error = err.message || 'Lỗi kết nối Supabase';
  }

  return status;
}
