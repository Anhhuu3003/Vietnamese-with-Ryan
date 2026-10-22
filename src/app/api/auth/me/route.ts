import { getCurrentSession } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/supabase';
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
