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
    teachers: boolean;
    template_courses?: boolean;
    template_topics?: boolean;
    template_activities?: boolean;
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
    url: getSupabaseUrl(),
    tables: {
      teachers: false,
    },
    missingTables: [],
    allTablesReady: false,
  };

  const client = getSupabase();
  if (!client) {
    status.error = 'Supabase chưa được cấu hình biến môi trường';
    return status;
  }

  // Required core tables
  const coreTables = ['teachers'] as const;

  try {
    for (const tbl of coreTables) {
      const { error } = await client.from(tbl).select('*').limit(1);
      if (!error || error.code !== 'PGRST205') {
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
