import { COOKIE_NAME, getCurrentSession } from '@/lib/auth';
import { getSupabase, getUsersTableName, isSupabaseConfigured } from '@/lib/supabase';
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

  // Verify that the user exists in the database
  const supabase = getSupabase();
  let userProfile: any = null;
  if (supabase) {
    try {
      const userTable = await getUsersTableName(supabase);
      const userEmail = session.email.trim().toLowerCase();
      let { data: user, error } = await supabase
        .from(userTable)
        .select('*')
        .ilike('email', userEmail)
        .maybeSingle();

      // Fallback: check case-insensitively across table
      if (!user && !error) {
        const { data: allUsers } = await supabase.from(userTable).select('*');
        if (allUsers && allUsers.length > 0) {
          user = allUsers.find(
            (u: any) => u.email && u.email.trim().toLowerCase() === userEmail
          ) || null;
        }
      }

      // Check teacher authorization if session role is teacher
      const isTeacherSession = session.role === 'teacher' || session.role === 'admin';
      const isTeacherUser = user && (user.role === 'teacher' || user.role === 'admin' || !user.role);

      if (error || !user || user.is_active === false || (isTeacherSession && !isTeacherUser)) {
        // Revoke session cookie
        (await cookies()).delete(COOKIE_NAME);
        return NextResponse.json({
          authenticated: false,
          user: null,
          unauthorizedTeacher: isTeacherSession,
          email: session.email,
          supabaseConfigured: isSupabaseConfigured,
        });
      }

      userProfile = user;

      // Auto-fill missing fields in database if user was added directly with only email
      const missingFields: Record<string, any> = {};
      if (!user.google_id && session.userId) {
        missingFields.google_id = session.userId;
      }
      if (!user.name && session.name) {
        missingFields.name = session.name;
      }
      if (!user.avatar_url && session.picture) {
        missingFields.avatar_url = session.picture;
      }
      if (!user.refresh_token && session.refreshToken) {
        missingFields.refresh_token = session.refreshToken;
      }

      if (Object.keys(missingFields).length > 0) {
        missingFields.updated_at = new Date().toISOString();
        await supabase
          .from(userTable)
          .update(missingFields)
          .eq('id', user.id);
      }
    } catch (e) {
      console.warn('User profile check error in /api/auth/me:', e);
    }
  }

  const effectiveRole = session.role || userProfile?.role || 'student';

  return NextResponse.json({
    authenticated: true,
    user: {
      userId: session.userId,
      email: session.email,
      name: userProfile?.name || session.name,
      picture: userProfile?.avatar_url || session.picture,
      role: effectiveRole,
    },
    hasRefreshToken: Boolean(session.refreshToken),
    supabaseConfigured: isSupabaseConfigured,
  });
}
