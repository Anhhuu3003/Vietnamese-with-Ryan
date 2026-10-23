import { COOKIE_NAME, createSessionToken, getAppUrl, getOAuth2Client, UserSession } from '@/lib/auth';
import { getSupabase, getUsersTableName } from '@/lib/supabase';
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

  // Parse chosen role from OAuth state parameter
  let selectedRole: 'teacher' | 'student' = 'student';
  try {
    const stateParam = searchParams.get('state');
    if (stateParam) {
      const parsed = JSON.parse(stateParam);
      if (parsed.role === 'teacher' || parsed.role === 'student') {
        selectedRole = parsed.role;
      }
    }
  } catch (stateErr) {
    console.warn('Could not parse OAuth state, defaulting to student:', stateErr);
  }

  try {
    const oauth2Client = getOAuth2Client();
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Retrieve user profile from Google
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const userInfoRes = await oauth2.userinfo.get();
    const userInfo = userInfoRes.data;

    if (!userInfo.id || !userInfo.email) {
      throw new Error('Không thể lấy thông tin người dùng từ Google');
    }

    const supabase = getSupabase();
    if (!supabase) {
      console.error('Supabase is not configured; cannot verify user database.');
      return NextResponse.redirect(`${appUrl}?error=supabase_not_configured`);
    }

    const userTable = await getUsersTableName(supabase);
    const userEmail = userInfo.email.trim().toLowerCase();

    // =========================================================================
    // BRANCH 1: TEACHER LOGIN VERIFICATION
    // - Email must exist in users table with role 'teacher' or 'admin'
    // =========================================================================
    if (selectedRole === 'teacher') {
      let { data: teacher, error: findErr } = await supabase
        .from(userTable)
        .select('*')
        .ilike('email', userEmail)
        .maybeSingle();

      // Fallback: check case-insensitively across table
      if (!teacher && !findErr) {
        const { data: allUsers } = await supabase.from(userTable).select('*');
        if (allUsers && allUsers.length > 0) {
          teacher = allUsers.find(
            (u: any) => u.email && u.email.trim().toLowerCase() === userEmail
          ) || null;
        }
      }

      if (findErr) {
        console.error('Supabase error while querying teacher whitelist:', findErr);
        return NextResponse.redirect(
          `${appUrl}?error=database_error&detail=${encodeURIComponent(findErr.message || 'Lỗi truy vấn cơ sở dữ liệu')}`
        );
      }

      const isTeacherRole = teacher && (teacher.role === 'teacher' || teacher.role === 'admin' || !teacher.role);
      if (!teacher || teacher.is_active === false || !isTeacherRole) {
        console.warn(`Unauthorized teacher login attempt: ${userEmail}`);
        return NextResponse.redirect(
          `${appUrl}?error=unauthorized_teacher&email=${encodeURIComponent(userEmail)}`
        );
      }

      // Auto-fill or update teacher metadata from Google profile
      const resolvedName = userInfo.name || teacher.name || userEmail.split('@')[0];
      const resolvedAvatar = userInfo.picture || teacher.avatar_url || null;
      const resolvedRefreshToken = tokens.refresh_token || teacher.refresh_token || null;

      const updatePayload: Record<string, any> = {
        updated_at: new Date().toISOString(),
      };
      if (!teacher.google_id || teacher.google_id !== userInfo.id) {
        updatePayload.google_id = userInfo.id;
      }
      if (resolvedName && teacher.name !== resolvedName) {
        updatePayload.name = resolvedName;
      }
      if (resolvedAvatar && teacher.avatar_url !== resolvedAvatar) {
        updatePayload.avatar_url = resolvedAvatar;
      }
      if (tokens.refresh_token && teacher.refresh_token !== tokens.refresh_token) {
        updatePayload.refresh_token = tokens.refresh_token;
      }
      if (!teacher.role) {
        updatePayload.role = 'teacher';
      }
      if (teacher.is_active === null || teacher.is_active === undefined) {
        updatePayload.is_active = true;
      }

      if (Object.keys(updatePayload).length > 1) {
        await supabase.from(userTable).update(updatePayload).eq('id', teacher.id);
      }

      const session: UserSession = {
        userId: userInfo.id,
        email: userEmail,
        name: resolvedName,
        picture: resolvedAvatar || undefined,
        role: teacher.role === 'admin' ? 'admin' : 'teacher',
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
        maxAge: 7 * 24 * 60 * 60,
      });
      return response;
    }

    // =========================================================================
    // BRANCH 2: STUDENT LOGIN VERIFICATION
    // - Must be enrolled in at least 1 course taught by a registered teacher
    // =========================================================================
    // 1. Fetch registered active teachers from database
    const { data: teacherRecords, error: teachersQueryErr } = await supabase
      .from(userTable)
      .select('email, google_id, role, is_active')
      .or('role.eq.teacher,role.eq.admin,role.is.null');

    if (teachersQueryErr) {
      console.error('Failed to query teachers list for student verification:', teachersQueryErr);
      return NextResponse.redirect(
        `${appUrl}?error=database_error&detail=${encodeURIComponent(teachersQueryErr.message)}`
      );
    }

    const registeredTeacherEmails = new Set<string>();
    const registeredTeacherGoogleIds = new Set<string>();

    if (teacherRecords) {
      for (const t of teacherRecords) {
        if (t.is_active !== false) {
          if (t.email) registeredTeacherEmails.add(t.email.trim().toLowerCase());
          if (t.google_id) registeredTeacherGoogleIds.add(t.google_id.trim());
        }
      }
    }

    // 2. Fetch courses where user is enrolled as student
    const classroom = google.classroom({ version: 'v1', auth: oauth2Client });
    const coursesRes = await classroom.courses.list({
      studentId: 'me',
      courseStates: ['ACTIVE'],
    });
    const studentCourses = coursesRes.data.courses || [];

    if (studentCourses.length === 0) {
      console.warn(`Student login rejected: user has no active Google Classroom courses: ${userEmail}`);
      return NextResponse.redirect(
        `${appUrl}?error=student_no_classes&email=${encodeURIComponent(userEmail)}`
      );
    }

    // 3. Verify that at least 1 course has at least 1 registered teacher
    let isEnrolledWithSystemTeacher = false;
    for (const c of studentCourses) {
      if (!c.id) continue;

      // Check ownerId
      if (c.ownerId && registeredTeacherGoogleIds.has(c.ownerId.trim())) {
        isEnrolledWithSystemTeacher = true;
        break;
      }

      // Check teachers of course
      try {
        const teachersRes = await classroom.courses.teachers.list({
          courseId: c.id,
          pageSize: 50,
        });
        const cTeachers = teachersRes.data.teachers || [];
        const hasTeacher = cTeachers.some((t) => {
          const tEmail = t.profile?.emailAddress?.trim().toLowerCase();
          const tId = t.userId?.trim();
          return (tEmail && registeredTeacherEmails.has(tEmail)) || (tId && registeredTeacherGoogleIds.has(tId));
        });

        if (hasTeacher) {
          isEnrolledWithSystemTeacher = true;
          break;
        }
      } catch (checkErr) {
        console.warn(`Could not inspect teachers for course ${c.id}:`, checkErr);
      }
    }

    if (!isEnrolledWithSystemTeacher) {
      console.warn(`Student login rejected: not enrolled in any course with registered teacher: ${userEmail}`);
      return NextResponse.redirect(
        `${appUrl}?error=student_not_enrolled_in_system_courses&email=${encodeURIComponent(userEmail)}`
      );
    }

    // 4. Save/update student in database
    let { data: existingUser } = await supabase
      .from(userTable)
      .select('*')
      .ilike('email', userEmail)
      .maybeSingle();

    const resolvedName = userInfo.name || existingUser?.name || userEmail.split('@')[0];
    const resolvedAvatar = userInfo.picture || existingUser?.avatar_url || null;
    const resolvedRefreshToken = tokens.refresh_token || existingUser?.refresh_token || null;

    if (!existingUser) {
      await supabase.from(userTable).insert({
        email: userEmail,
        google_id: userInfo.id,
        name: resolvedName,
        avatar_url: resolvedAvatar,
        refresh_token: resolvedRefreshToken,
        role: 'student',
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    } else {
      const upd: Record<string, any> = {
        updated_at: new Date().toISOString(),
      };
      if (!existingUser.google_id || existingUser.google_id !== userInfo.id) {
        upd.google_id = userInfo.id;
      }
      if (resolvedName && existingUser.name !== resolvedName) {
        upd.name = resolvedName;
      }
      if (resolvedAvatar && existingUser.avatar_url !== resolvedAvatar) {
        upd.avatar_url = resolvedAvatar;
      }
      if (tokens.refresh_token && existingUser.refresh_token !== tokens.refresh_token) {
        upd.refresh_token = tokens.refresh_token;
      }
      if (!existingUser.role) {
        upd.role = 'student';
      }
      await supabase.from(userTable).update(upd).eq('id', existingUser.id);
    }

    const session: UserSession = {
      userId: userInfo.id,
      email: userEmail,
      name: resolvedName,
      picture: resolvedAvatar || undefined,
      role: 'student',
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
      maxAge: 7 * 24 * 60 * 60,
    });
    return response;
  } catch (err: any) {
    console.error('Google Auth Callback Error:', err);
    return NextResponse.redirect(
      `${appUrl}?error=${encodeURIComponent(err.message || 'auth_callback_failed')}`
    );
  }
}
