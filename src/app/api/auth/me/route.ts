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
  if (supabase) {
    try {
      const { data: teacher, error } = await supabase
        .from('teachers')
        .select('id, is_active')
        .ilike('email', session.email.trim())
        .maybeSingle();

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
    } catch (e) {
      console.warn('Teacher check error in /api/auth/me:', e);
    }
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      userId: session.userId,
      email: session.email,
      name: session.name,
      picture: session.picture,
    },
    hasRefreshToken: Boolean(session.refreshToken),
    supabaseConfigured: isSupabaseConfigured,
  });
}
