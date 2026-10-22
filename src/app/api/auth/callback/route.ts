import { COOKIE_NAME, createSessionToken, getOAuth2Client, UserSession } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { google } from 'googleapis';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin).replace(/\/$/, '');

  if (error) {
    return NextResponse.redirect(`${appUrl}?error=${encodeURIComponent(error)}`);
  }

  if (!code) {
    return NextResponse.redirect(`${appUrl}?error=missing_code`);
  }

  try {
    const oauth2Client = getOAuth2Client();
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Retrieve user profile
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const userInfoRes = await oauth2.userinfo.get();
    const userInfo = userInfoRes.data;

    if (!userInfo.id || !userInfo.email) {
      throw new Error('Không thể lấy thông tin người dùng từ Google');
    }

    const session: UserSession = {
      userId: userInfo.id,
      email: userInfo.email,
      name: userInfo.name || 'Giáo viên',
      picture: userInfo.picture || undefined,
      accessToken: tokens.access_token || '',
      refreshToken: tokens.refresh_token || undefined,
      expiryDate: tokens.expiry_date || undefined,
    };

    // If Supabase is configured, upsert into 'teachers' table
    const supabase = getSupabase();
    if (supabase) {
      try {
        await supabase.from('teachers').upsert(
          {
            google_id: userInfo.id,
            email: userInfo.email,
            name: userInfo.name || 'Giáo viên',
            avatar_url: userInfo.picture || null,
            refresh_token: tokens.refresh_token || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'google_id' }
        );
      } catch (dbErr) {
        console.warn('Supabase teacher upsert warning:', dbErr);
      }
    }

    const sessionToken = await createSessionToken(session);

    const response = NextResponse.redirect(`${appUrl}?login=success`);
    response.cookies.set(COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return response;
  } catch (err: any) {
    console.error('Google Auth Callback Error:', err);
    return NextResponse.redirect(
      `${appUrl}?error=${encodeURIComponent(err.message || 'auth_callback_failed')}`
    );
  }
}
