import { NextRequest, NextResponse } from 'next/server';
import { getSupabase, getUsersTableName } from '@/lib/supabase';
import { getCurrentSession } from '@/lib/auth';
import { google } from 'googleapis';
import { getOAuth2Client } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Missing profile ID' }, { status: 400 });
    }

    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase not configured' }, { status: 500 });
    }

    const userTable = await getUsersTableName(supabase);

    // Look up by google_id, id (UUID), or email
    const decodedId = decodeURIComponent(id).trim();
    const { data: user, error: findErr } = await supabase
      .from(userTable)
      .select('id, google_id, name, email, avatar_url, role, is_active, created_at, updated_at')
      .or(`google_id.eq.${decodedId},email.eq.${decodedId.toLowerCase()}`)
      .maybeSingle();

    if (findErr || !user) {
      // Also try UUID match if valid UUID format
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(decodedId);
      if (isUuid) {
        const { data: userByUuid } = await supabase
          .from(userTable)
          .select('id, google_id, name, email, avatar_url, role, is_active, created_at, updated_at')
          .eq('id', decodedId)
          .maybeSingle();

        if (userByUuid) {
          return respondWithProfile(req, userByUuid);
        }
      }

      return NextResponse.json({ error: 'User profile not found' }, { status: 404 });
    }

    return respondWithProfile(req, user);
  } catch (err: any) {
    console.error('Error fetching profile:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}

async function respondWithProfile(req: NextRequest, user: any) {
  // If user is a teacher, let's also find courses they teach from the viewer's session
  let courses: any[] = [];
  try {
    const session = await getCurrentSession();
    if (session?.accessToken) {
      const oauth2Client = getOAuth2Client();
      oauth2Client.setCredentials({ access_token: session.accessToken });
      const classroom = google.classroom({ version: 'v1', auth: oauth2Client });

      const res = await classroom.courses.list({
        courseStates: ['ACTIVE'],
        pageSize: 50,
      });

      const allCourses = res.data.courses || [];
      // Filter courses where this user is owner or teacher
      courses = allCourses
        .filter((c) => {
          if (c.ownerId === user.google_id) return true;
          return false;
        })
        .map((c) => ({
          id: c.id,
          name: c.name,
          section: c.section,
          descriptionHeading: c.descriptionHeading,
          alternateLink: c.alternateLink,
        }));
    }
  } catch (courseErr) {
    console.warn('Could not list teacher courses for profile:', courseErr);
  }

  return NextResponse.json({
    user: {
      id: user.id,
      google_id: user.google_id,
      name: user.name,
      email: user.email,
      avatar_url: user.avatar_url,
      role: user.role,
      is_active: user.is_active,
      created_at: user.created_at,
    },
    courses,
  });
}
