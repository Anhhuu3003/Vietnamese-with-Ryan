import { COOKIE_NAME, getCurrentSession } from '@/lib/auth';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getCurrentSession();

  if (!session) {
    return NextResponse.json({
      authenticated: false,
      user: null,
      supabaseConfigured: isSupabaseConfigured,
    });
  }

  // Verify that the user exists in the teachers whitelist table
  const supabase = getSupabase();
  let teacherProfile: any = null;
  if (supabase) {
    try {
      const userEmail = session.email.trim().toLowerCase();
      let { data: teacher, error } = await supabase
        .from('teachers')
        .select('*')
        .ilike('email', userEmail)
        .maybeSingle();

      // Fallback: check if the email in database has accidental whitespace
      if (!teacher && !error) {
        const { data: allTeachers } = await supabase.from('teachers').select('*');
        if (allTeachers && allTeachers.length > 0) {
          teacher = allTeachers.find(
            (t) => t.email && t.email.trim().toLowerCase() === userEmail
          ) || null;
        }
      }

      if (error || !teacher || teacher.is_active === false) {
        // Revoke session cookie
        cookies().delete(COOKIE_NAME);
        return NextResponse.json({
          authenticated: false,
          user: null,
          unauthorizedTeacher: true,
          email: session.email,
          supabaseConfigured: isSupabaseConfigured,
        });
      }

      teacherProfile = teacher;

      // Auto-fill missing fields in database if teacher was added directly with only email
      const missingFields: Record<string, any> = {};
      if (!teacher.google_id && session.userId) {
        missingFields.google_id = session.userId;
      }
      if (!teacher.name && session.name) {
        missingFields.name = session.name;
      }
      if (!teacher.avatar_url && session.picture) {
        missingFields.avatar_url = session.picture;
      }
      if (!teacher.refresh_token && session.refreshToken) {
        missingFields.refresh_token = session.refreshToken;
      }
      if (!teacher.role) {
        missingFields.role = 'teacher';
      }

      if (Object.keys(missingFields).length > 0) {
        missingFields.updated_at = new Date().toISOString();
        const { error: updErr } = await supabase
          .from('teachers')
          .update(missingFields)
          .eq('id', teacher.id);
        if (updErr) {
          console.warn('Could not auto-fill teacher in /api/auth/me:', updErr);
        } else {
          console.log(`Auto-filled missing profile fields for teacher: ${userEmail}`);
        }
      }
    } catch (e) {
      console.warn('Teacher check error in /api/auth/me:', e);
    }
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      userId: session.userId,
      email: session.email,
      name: teacherProfile?.name || session.name,
      picture: teacherProfile?.avatar_url || session.picture,
      role: teacherProfile?.role || 'teacher',
    },
    hasRefreshToken: Boolean(session.refreshToken),
    supabaseConfigured: isSupabaseConfigured,
  });
}
