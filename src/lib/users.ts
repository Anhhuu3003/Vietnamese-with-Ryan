import { getSupabase } from '@/lib/supabase';

export interface ClassroomStudentInput {
  id?: string;
  email?: string | null;
  fullName?: string | null;
  photoUrl?: string | null;
}

/**
 * Ensures all students retrieved from Google Classroom exist in the central `users` table.
 * This guarantees foreign key integrity when saving tuition or attendance records.
 */
export async function ensureStudentsInUsers(students: ClassroomStudentInput[]): Promise<void> {
  if (!students || students.length === 0) return;

  const supabase = getSupabase();
  if (!supabase) return;

  const validStudents = students.filter((s) => Boolean(s.id));
  if (validStudents.length === 0) return;

  // Find which ones already exist in users
  const googleIds = validStudents.map((s) => s.id!);
  const { data: existingUsers } = await supabase
    .from('users')
    .select('google_id, email, name')
    .in('google_id', googleIds);

  const existingMap = new Map((existingUsers || []).map((u) => [u.google_id, u]));

  const upsertRows = validStudents.map((s) => {
    const existing = existingMap.get(s.id!);
    const email = s.email || existing?.email || `${s.id}@classroom.student`;
    const name = s.fullName || existing?.name || (s.email ? s.email.split('@')[0] : 'Học sinh');

    return {
      google_id: s.id!,
      email,
      name,
      avatar_url: s.photoUrl || null,
      role: 'student',
      is_active: true,
      updated_at: new Date().toISOString(),
    };
  });

  try {
    const { error } = await supabase
      .from('users')
      .upsert(upsertRows, { onConflict: 'google_id' });

    if (error) {
      console.warn('ensureStudentsInUsers notice:', error.message);
    }
  } catch (err: any) {
    console.warn('ensureStudentsInUsers error:', err.message);
  }
}
