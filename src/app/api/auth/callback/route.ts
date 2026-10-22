import { COOKIE_NAME, createSessionToken, getAppUrl, getOAuth2Client, UserSession } from '@/lib/auth';
import { getSupabase } from '@/lib/supabase';
import { google } from 'googleapis';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  const appUrl = getAppUrl();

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

    // Strict verification: Teacher MUST already exist in the teachers table
    const supabase = getSupabase();
    if (!supabase) {
      console.error('Supabase is not configured; cannot verify teacher whitelist.');
      return NextResponse.redirect(
        `${appUrl}?error=supabase_not_configured`
      );
    }

    const userEmail = userInfo.email.trim().toLowerCase();

    // Find teacher in whitelist by email (case-insensitive)
    let { data: teacher, error: findErr } = await supabase
      .from('teachers')
      .select('*')
      .ilike('email', userEmail)
      .maybeSingle();

    // Fallback: check if the email in database has accidental whitespace
    if (!teacher && !findErr) {
      const { data: allTeachers } = await supabase.from('teachers').select('*');
      if (allTeachers && allTeachers.length > 0) {
        teacher = allTeachers.find(
          (t) => t.email && t.email.trim().toLowerCase() === userEmail
        ) || null;
      }
    }

    if (findErr) {
      console.error('Supabase error while querying teacher whitelist:', findErr);
      return NextResponse.redirect(
        `${appUrl}?error=database_error&detail=${encodeURIComponent(findErr.message || 'Lỗi truy vấn cơ sở dữ liệu')}`
      );
    }

    if (!teacher || teacher.is_active === false) {
      console.warn(`Unauthorized login attempt by non-teacher or inactive teacher: ${userInfo.email}`);
      return NextResponse.redirect(
        `${appUrl}?error=unauthorized_teacher&email=${encodeURIComponent(userInfo.email)}`
      );
    }

    // Auto-fill missing fields (Google ID, name, avatar, refresh token, etc.) from Google profile
    const resolvedName = userInfo.name || teacher.name || userInfo.email.split('@')[0];
    const resolvedAvatar = userInfo.picture || teacher.avatar_url || null;
    const resolvedRefreshToken = tokens.refresh_token || teacher.refresh_token || null;

    const updatePayload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    // Auto-fill Google ID
    if (!teacher.google_id || teacher.google_id !== userInfo.id) {
      updatePayload.google_id = userInfo.id;
    }

    // Auto-fill or update display name
    if (resolvedName && teacher.name !== resolvedName) {
      updatePayload.name = resolvedName;
    }

    // Auto-fill or update avatar URL
    if (resolvedAvatar && teacher.avatar_url !== resolvedAvatar) {
      updatePayload.avatar_url = resolvedAvatar;
    }

    // Auto-fill or update refresh token if provided
    if (tokens.refresh_token && teacher.refresh_token !== tokens.refresh_token) {
      updatePayload.refresh_token = tokens.refresh_token;
    }

    // Ensure is_active is true if null/undefined
    if (teacher.is_active === null || teacher.is_active === undefined) {
      updatePayload.is_active = true;
    }

    // Ensure default role is 'teacher' if null/empty
    if (!teacher.role) {
      updatePayload.role = 'teacher';
    }

    // Clean up email formatting if there was accidental whitespace
    if (teacher.email !== userEmail) {
      updatePayload.email = userEmail;
    }

    // Perform the update if there are changes to save
    if (Object.keys(updatePayload).length > 1 || (Object.keys(updatePayload).length === 1 && !updatePayload.updated_at)) {
      const { error: updErr } = await supabase
        .from('teachers')
        .update(updatePayload)
        .eq('id', teacher.id);

      if (updErr) {
        console.error('Failed to auto-fill teacher profile in database:', updErr);
      } else {
        console.log(`Successfully auto-filled teacher profile for: ${userEmail}`);
      }
    }

    const session: UserSession = {
      userId: userInfo.id,
      email: userInfo.email,
      name: resolvedName || 'Giáo viên',
      picture: resolvedAvatar || undefined,
      accessToken: tokens.access_token || '',
      refreshToken: resolvedRefreshToken || undefined,
      expiryDate: tokens.expiry_date || undefined,
    };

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
