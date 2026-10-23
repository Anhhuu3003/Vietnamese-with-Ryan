import { createClient, SupabaseClient } from '@supabase/supabase-js';

export function getSupabaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ''
  ).trim();
}

export function getSupabaseKey(): string {
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_KEY ||
    ''
  ).trim();
}

export function checkIsSupabaseConfigured(): boolean {
  const url = getSupabaseUrl();
  const key = getSupabaseKey();
  return Boolean(
    url &&
    key &&
    url.startsWith('https://') &&
    !url.includes('your-project')
  );
}

// Keep export for backwards-compatibility
export const isSupabaseConfigured = checkIsSupabaseConfigured();

let supabaseInstance: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!checkIsSupabaseConfigured()) {
    return null;
  }
  const url = getSupabaseUrl();
  const key = getSupabaseKey();
  if (!supabaseInstance) {
    supabaseInstance = createClient(url, key, {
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
    users: boolean;
    teachers?: boolean;
    course_colors?: boolean;
    template_courses?: boolean;
    template_topics?: boolean;
    template_activities?: boolean;
  };
  missingTables: string[];
  allTablesReady: boolean;
  error?: string;
}

/**
 * Resolves whether the active database table is named 'users' or 'teachers' (fallback)
 */
export async function getUsersTableName(client: any): Promise<'users' | 'teachers'> {
  try {
    const { error } = await client.from('users').select('id').limit(1);
    if (!error || error.code !== 'PGRST205') {
      return 'users';
    }
  } catch {}
  return 'teachers';
}

/**
 * Checks connectivity and verifies whether the expected schema tables exist
 */
export async function checkDatabaseHealth(): Promise<DatabaseStatus> {
  const status: DatabaseStatus = {
    connected: false,
    url: getSupabaseUrl(),
    tables: {
      users: false,
    },
    missingTables: [],
    allTablesReady: false,
  };

  const client = getSupabase();
  if (!client) {
    status.error = 'Supabase chưa được cấu hình biến môi trường';
    return status;
  }

  try {
    const activeUserTable = await getUsersTableName(client);
    const { error: userErr } = await client.from(activeUserTable).select('id').limit(1);
    if (!userErr) {
      status.tables.users = true;
    } else {
      status.tables.users = false;
      status.missingTables.push('users');
    }

    const { error: colorErr } = await client.from('course_colors').select('id').limit(1);
    if (!colorErr) {
      status.tables.course_colors = true;
    } else {
      status.tables.course_colors = false;
      status.missingTables.push('course_colors');
    }

    status.connected = true;
    status.allTablesReady = status.missingTables.length === 0;
  } catch (err: any) {
    status.error = err.message || 'Lỗi kết nối Supabase';
  }

  return status;
}
