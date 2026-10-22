const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// 1. Load .env.local
const envPath = path.resolve(__dirname, '../.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://kwtpciqiezjelhsfiwod.supabase.co';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const projectRef = supabaseUrl.replace('https://', '').split('.')[0] || 'kwtpciqiezjelhsfiwod';
const dbPassword = process.env.DATABASE_PASSWORD || process.env.SUPABASE_DB_PASSWORD || process.env.DB_PASSWORD || '';
const managementToken = process.env.SUPABASE_ACCESS_TOKEN || '';

const tablesToCheck = [
  'teachers',
  'template_courses',
  'template_topics',
  'template_activities',
  'student_activity_logs',
];

async function checkExistingTables(client) {
  const missing = [];
  const existing = [];
  for (const table of tablesToCheck) {
    const { error } = await client.from(table).select('*').limit(1);
    if (!error || error.code !== 'PGRST205') {
      existing.push(table);
    } else {
      missing.push(table);
    }
  }
  return { existing, missing };
}

async function runSqlViaPostgres(sql, password) {
  const { Client } = require('pg');
  // Try direct connection or pooler connection
  const host = `db.${projectRef}.supabase.co`;
  console.log(`Connecting to Postgres database at ${host}:5432...`);
  
  const client = new Client({
    host,
    port: 5432,
    database: 'postgres',
    user: 'postgres',
    password: password,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000,
  });

  await client.connect();
  console.log('Connected to PostgreSQL successfully. Executing schema.sql...');
  await client.query(sql);
  await client.end();
  console.log('Schema executed successfully via Postgres!');
}

async function runSqlViaManagementApi(sql, token) {
  console.log(`Calling Supabase Management API for project ${projectRef}...`);
  const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: sql }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Management API error: ${res.status} ${errText}`);
  }
  console.log('Schema executed successfully via Management API!');
}

async function main() {
  console.log('====================================================');
  console.log('   Vietnamese with Ryan - Supabase Schema Sync      ');
  console.log('====================================================');
  console.log(`Project URL: ${supabaseUrl}`);
  console.log(`Project Ref: ${projectRef}`);

  if (!serviceRoleKey) {
    console.error('Error: SUPABASE_SERVICE_ROLE_KEY is not defined in .env.local');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  console.log('\nChecking current table status in Supabase...');
  const { existing, missing } = await checkExistingTables(supabase);

  console.log(`- Tables ready (${existing.length}):`, existing.length > 0 ? existing.join(', ') : 'None');
  if (missing.length > 0) {
    console.log(`- Tables missing (${missing.length}):`, missing.join(', '));
  }

  if (missing.length === 0) {
    console.log(`\nAll ${tablesToCheck.length} tables are already created and operational! No migration needed.`);
    return;
  }

  const schemaFile = path.resolve(__dirname, '../supabase/schema.sql');
  if (!fs.existsSync(schemaFile)) {
    console.error('Error: supabase/schema.sql file not found.');
    process.exit(1);
  }
  const schemaSql = fs.readFileSync(schemaFile, 'utf8');

  // Try PostgreSQL direct execution if password provided
  if (dbPassword) {
    console.log('\nFound Database Password. Applying schema directly...');
    try {
      await runSqlViaPostgres(schemaSql, dbPassword);
      console.log('Verifying table status after schema migration...');
      const verification = await checkExistingTables(supabase);
      if (verification.missing.length === 0) {
        console.log('Verification SUCCESS! All 7 tables are now active.');
        return;
      }
    } catch (err) {
      console.error('Failed to execute via Postgres:', err.message);
    }
  }

  // Try Management API if token provided
  if (managementToken) {
    console.log('\nFound Supabase Access Token. Applying schema via Management API...');
    try {
      await runSqlViaManagementApi(schemaSql, managementToken);
      console.log('Waiting 2 seconds for PostgREST schema cache to refresh...');
      await new Promise((r) => setTimeout(r, 2000));
      console.log('Verifying table status after schema migration...');
      const verification = await checkExistingTables(supabase);
      if (verification.missing.length === 0) {
        console.log('Verification SUCCESS! All 7 tables are now active.');
        return;
      }
    } catch (err) {
      console.error('Failed to execute via Management API:', err.message);
    }
  }

  // If no password or token provided yet
  console.log('\n----------------------------------------------------');
  console.log('ACTION REQUIRED: Schema needs to be created on Supabase');
  console.log('----------------------------------------------------');
  console.log('You can apply the schema automatically using either method:');
  console.log('\n[Option 1: Quick Paste in Supabase Dashboard (10 seconds)]');
  console.log(`1. Open: https://supabase.com/dashboard/project/${projectRef}/sql/new`);
  console.log('2. Copy contents of `supabase/schema.sql` and paste into the query editor');
  console.log('3. Click "Run" button');
  console.log('\n[Option 2: Automatic via Database Password]');
  console.log('Add your Database Password to `.env.local`:');
  console.log('DATABASE_PASSWORD=your_database_password');
  console.log('Then run: npm run db:sync\n');
}

main().catch((e) => {
  console.error('Sync failed:', e);
  process.exit(1);
});
