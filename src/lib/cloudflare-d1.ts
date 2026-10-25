interface D1QueryResult<T = any> {
  success: boolean;
  errors: { code: number; message: string }[];
  messages: string[];
  result: Array<{
    meta: {
      changed_db: boolean;
      changes: number;
      duration: number;
      last_row_id: number;
      rows_read: number;
      rows_written: number;
    };
    results: T[];
    success: boolean;
  }> | null;
}

const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID || '860d98c5f7c55f310dfa24ede53076b8';
const CLOUDFLARE_D1_DATABASE_ID = process.env.CLOUDFLARE_D1_DATABASE_ID || '8db3116a-6c39-427f-9a11-0515cc59546a';
const CLOUDFLARE_D1_API_TOKEN = process.env.CLOUDFLARE_D1_API_TOKEN || '';

/**
 * Executes a SQL query against Cloudflare D1 Database via REST API
 */
export async function queryD1<T = any>(sql: string, params: any[] = []): Promise<{ data: T[] | null; error: string | null }> {
  if (!CLOUDFLARE_D1_API_TOKEN) {
    return { data: null, error: 'CLOUDFLARE_D1_API_TOKEN is not configured' };
  }

  const url = `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/d1/database/${CLOUDFLARE_D1_DATABASE_ID}/query`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${CLOUDFLARE_D1_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ sql, params }),
      cache: 'no-store',
    });

    const json: D1QueryResult<T> = await res.json();

    if (!json.success || !json.result || json.result.length === 0) {
      const errMsg = json.errors?.[0]?.message || `D1 HTTP ${res.status}`;
      return { data: null, error: errMsg };
    }

    return { data: json.result[0].results || [], error: null };
  } catch (err: any) {
    return { data: null, error: err.message || 'Failed to query Cloudflare D1' };
  }
}

/**
 * Initializes tables in Cloudflare D1
 */
export async function initD1Tables(): Promise<{ success: boolean; message: string }> {
  const ddlStatements = [
    `CREATE TABLE IF NOT EXISTS flashcard_topics (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      parent_id TEXT,
      description TEXT,
      icon TEXT,
      sort_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS flashcard_words (
      id TEXT PRIMARY KEY,
      term TEXT NOT NULL,
      topic_id TEXT NOT NULL,
      level TEXT NOT NULL DEFAULT 'A1',
      meaning TEXT NOT NULL,
      example TEXT,
      image_url TEXT,
      audio_north_url TEXT,
      audio_central_url TEXT,
      audio_south_url TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS flashcard_student_notebooks (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      student_name TEXT,
      student_email TEXT NOT NULL,
      class_id TEXT,
      activity_id TEXT,
      word_id TEXT NOT NULL,
      box INTEGER NOT NULL DEFAULT 1,
      next_review_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      last_reviewed_at TEXT,
      consecutive_correct INTEGER NOT NULL DEFAULT 0,
      total_reviews INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (student_email, word_id, activity_id)
    );`,
    `CREATE TABLE IF NOT EXISTS flashcard_review_logs (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL,
      student_email TEXT,
      word_id TEXT NOT NULL,
      activity_id TEXT,
      action TEXT NOT NULL,
      from_box INTEGER NOT NULL,
      to_box INTEGER NOT NULL,
      reviewed_at TEXT DEFAULT CURRENT_TIMESTAMP
    );`,
  ];

  for (const sql of ddlStatements) {
    const { error } = await queryD1(sql);
    if (error) {
      return { success: false, message: error };
    }
  }

  return { success: true, message: 'D1 Tables initialized successfully' };
}
