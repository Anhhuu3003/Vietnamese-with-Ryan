import { google } from 'googleapis';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabase, getUsersTableName } from '@/lib/supabase';

export const COOKIE_NAME = 'vwr_session';
const SECRET_KEY = new TextEncoder().encode(
  process.env.AUTH_SECRET || process.env.GOOGLE_CLIENT_SECRET || 'vietnamese-with-ryan-secure-secret-key-at-least-32-chars!'
);

export const GOOGLE_SCOPES = [
  'openid',
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/classroom.courses',
  'https://www.googleapis.com/auth/classroom.rosters',
  'https://www.googleapis.com/auth/classroom.rosters.readonly',
  'https://www.googleapis.com/auth/classroom.coursework.students',
  'https://www.googleapis.com/auth/classroom.topics',
  'https://www.googleapis.com/auth/classroom.courseworkmaterials',
  'https://www.googleapis.com/auth/classroom.profile.emails',
  'https://www.googleapis.com/auth/classroom.profile.photos',
  'https://www.googleapis.com/auth/classroom.announcements',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/spreadsheets',
];

export interface UserSession {
  userId: string;
  email: string;
  name: string;
  picture?: string;
  role: 'teacher' | 'student' | 'admin';
  accessToken: string;
  refreshToken?: string;
  expiryDate?: number;
}

export function getAppUrl(): string {
  let url = process.env.NEXT_PUBLIC_APP_URL?.trim();

  if (!url) {
    if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
      return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
    }
    if (process.env.VERCEL_URL) {
      return `https://${process.env.VERCEL_URL}`;
    }
    return 'http://localhost:3000';
  }

  // Tự động thêm protocol nếu người dùng quên nhập https:// hoặc http://
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = url.includes('localhost') ? `http://${url}` : `https://${url}`;
  }

  // Tự động loại bỏ /api/auth/callback nếu người dùng vô tình dán cả đường dẫn callback
  url = url.replace(/\/api\/auth\/callback\/?$/, '');
  url = url.replace(/\/$/, '');

  return url;
}

export function getOAuth2Client(customRedirectUri?: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const appUrl = getAppUrl();
  const redirectUri = customRedirectUri || `${appUrl}/api/auth/callback`;

  if (!clientId || !clientSecret) {
    throw new Error('GOOGLE_CLIENT_ID hoặc GOOGLE_CLIENT_SECRET chưa được cấu hình trong .env.local');
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export function generateGoogleAuthUrl(state?: string): string {
  const oauth2Client = getOAuth2Client();
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: GOOGLE_SCOPES,
    include_granted_scopes: true,
    state,
  });
}

export async function createSessionToken(session: UserSession): Promise<string> {
  return await new SignJWT({ ...session })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(SECRET_KEY);
}

export async function verifySessionToken(token: string): Promise<UserSession | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY);
    return payload as unknown as UserSession;
  } catch (err) {
    return null;
  }
}

export async function getCurrentSession(): Promise<UserSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return await verifySessionToken(token);
}

export async function getAuthenticatedClient(session: UserSession) {
  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({
    access_token: session.accessToken,
    refresh_token: session.refreshToken,
    expiry_date: session.expiryDate,
  });

  // Check if token is expired or expiring in next 60 seconds
  const isExpiring = session.expiryDate ? Date.now() >= session.expiryDate - 60000 : false;
  if (isExpiring && session.refreshToken) {
    try {
      const refreshed = await oauth2Client.refreshAccessToken();
      const newCredentials = refreshed.credentials;
      oauth2Client.setCredentials(newCredentials);
      
      // Update session payload
      session.accessToken = newCredentials.access_token || session.accessToken;
      if (newCredentials.expiry_date) {
        session.expiryDate = newCredentials.expiry_date;
      }
      if (newCredentials.refresh_token) {
        session.refreshToken = newCredentials.refresh_token;
      }
      
      // Update cookie
      const newToken = await createSessionToken(session);
      const cookieStore = await cookies();
      cookieStore.set(COOKIE_NAME, newToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60,
      });

      // Cập nhật refresh_token mới vào database nếu Google cấp lại refresh_token mới
      if (newCredentials.refresh_token) {
        try {
          const supabase = getSupabase();
          if (supabase) {
            const userTable = await getUsersTableName(supabase);
            await supabase
              .from(userTable)
              .update({
                refresh_token: newCredentials.refresh_token,
                updated_at: new Date().toISOString(),
              })
              .or(`google_id.eq.${session.userId},email.ilike.${session.email}`);
          }
        } catch (dbErr) {
          console.warn('Could not persist updated refresh_token to DB:', dbErr);
        }
      }
    } catch (refreshErr) {
      console.error('Error refreshing Google token:', refreshErr);
    }
  }

  return oauth2Client;
}

/**
 * Khởi tạo OAuth2Client được ủy quyền từ refresh_token đã lưu trong cơ sở dữ liệu.
 * Tự động lấy accessToken mới và lắng nghe sự kiện để cập nhật refresh_token nếu Google thực hiện xoay vòng token.
 */
export async function getClientFromRefreshToken(
  refreshToken: string,
  userIdentifier?: string
) {
  if (!refreshToken?.trim()) {
    throw new Error('Refresh token không hợp lệ hoặc bị trống');
  }

  const oauth2Client = getOAuth2Client();
  oauth2Client.setCredentials({
    refresh_token: refreshToken.trim(),
  });

  // Tự động lưu refresh_token mới vào Supabase nếu có sự kiện làm mới token xoay vòng
  oauth2Client.on('tokens', async (tokens) => {
    if (tokens.refresh_token && userIdentifier) {
      try {
        const supabase = getSupabase();
        if (supabase) {
          const userTable = await getUsersTableName(supabase);
          await supabase
            .from(userTable)
            .update({
              refresh_token: tokens.refresh_token,
              updated_at: new Date().toISOString(),
            })
            .or(`google_id.eq.${userIdentifier},email.ilike.${userIdentifier}`);
        }
      } catch (err) {
        console.warn('Failed to update rotated refresh_token in DB:', err);
      }
    }
  });

  try {
    const refreshed = await oauth2Client.refreshAccessToken();
    oauth2Client.setCredentials(refreshed.credentials);
    return oauth2Client;
  } catch (err: any) {
    console.error('Lỗi khi làm mới token từ refresh_token:', err?.message || err);
    throw new Error(`Không thể cấp quyền từ refresh_token: ${err?.message || 'Token không hợp lệ hoặc đã hết hạn'}`);
  }
}

/**
 * Tìm và khởi tạo OAuth2Client của giáo viên phụ trách khoá học bằng refresh_token từ database.
 * Cho phép học viên đồng bộ điểm hoặc cho phép hệ thống chạy các tiến trình ngầm (background jobs)
 * dưới quyền của giáo viên mà không cần giáo viên phải đăng nhập hay trực tiếp thao tác.
 */
export async function getCourseTeacherAuthClient(
  courseId: string,
  options?: {
    preferredTeacherEmail?: string;
    studentAuth?: any;
  }
): Promise<{
  auth: any;
  teacherEmail: string;
  teacherName?: string;
}> {
  const supabase = getSupabase();
  if (!supabase) {
    throw new Error('Supabase chưa được cấu hình, không thể truy xuất refresh_token của giáo viên');
  }

  const userTable = await getUsersTableName(supabase);

  // 1. Lấy danh sách tất cả giáo viên có refresh_token trong cơ sở dữ liệu
  const { data: teachers, error: teacherErr } = await supabase
    .from(userTable)
    .select('id, email, google_id, name, refresh_token, role, is_active')
    .not('refresh_token', 'is', null)
    .or('role.eq.teacher,role.eq.admin,role.is.null');

  if (teacherErr || !teachers || teachers.length === 0) {
    throw new Error(
      'Không tìm thấy giáo viên nào có refresh_token trong hệ thống. Vui lòng yêu cầu giáo viên của khóa học đăng nhập vào hệ thống ít nhất một lần để cấp quyền đồng bộ.'
    );
  }

  const activeTeachers = teachers.filter(
    (t: any) => t.is_active !== false && t.refresh_token && t.refresh_token.trim().length > 0
  );

  if (activeTeachers.length === 0) {
    throw new Error('Không có tài khoản giáo viên khả dụng có refresh_token hợp lệ để ủy quyền đồng bộ');
  }

  // 2. Thử preferredTeacherEmail nếu được chỉ định
  if (options?.preferredTeacherEmail) {
    const pref = activeTeachers.find(
      (t: any) => t.email && t.email.toLowerCase() === options.preferredTeacherEmail?.toLowerCase()
    );
    if (pref) {
      try {
        const client = await getClientFromRefreshToken(pref.refresh_token, pref.email);
        return { auth: client, teacherEmail: pref.email, teacherName: pref.name };
      } catch (err) {
        console.warn(`Preferred teacher (${pref.email}) refresh_token failed, trying fallback:`, err);
      }
    }
  }

  // 3. Nếu có studentAuth, gọi Google Classroom API để lấy danh sách giáo viên của khóa học
  const targetTeacherEmails: string[] = [];
  const targetTeacherGoogleIds: string[] = [];

  if (options?.studentAuth) {
    try {
      const classroom = google.classroom({ version: 'v1', auth: options.studentAuth });
      const [courseRes, teachersRes] = await Promise.all([
        classroom.courses.get({ id: courseId }).catch(() => null),
        classroom.courses.teachers.list({ courseId, pageSize: 50 }).catch(() => null),
      ]);

      if (courseRes?.data?.ownerId) {
        targetTeacherGoogleIds.push(courseRes.data.ownerId);
      }

      if (teachersRes?.data?.teachers) {
        for (const t of teachersRes.data.teachers) {
          if (t.profile?.emailAddress) {
            targetTeacherEmails.push(t.profile.emailAddress.toLowerCase());
          }
          if (t.userId) {
            targetTeacherGoogleIds.push(t.userId);
          }
        }
      }
    } catch (apiErr) {
      console.warn('Could not query course teachers via studentAuth:', apiErr);
    }
  }

  // Sắp xếp ưu tiên: những giáo viên thực sự dạy khóa học này sẽ được thử trước
  const sortedTeachers = [...activeTeachers].sort((a: any, b: any) => {
    const aMatch =
      (a.email && targetTeacherEmails.includes(a.email.toLowerCase())) ||
      (a.google_id && targetTeacherGoogleIds.includes(a.google_id));
    const bMatch =
      (b.email && targetTeacherEmails.includes(b.email.toLowerCase())) ||
      (b.google_id && targetTeacherGoogleIds.includes(b.google_id));
    if (aMatch && !bMatch) return -1;
    if (!aMatch && bMatch) return 1;
    return 0;
  });

  // 4. Thử lần lượt từng giáo viên cho đến khi tìm thấy người có quyền trên courseId
  let lastError: any = null;
  for (const teacher of sortedTeachers) {
    try {
      const client = await getClientFromRefreshToken(teacher.refresh_token, teacher.email);

      // Kiểm tra quyền trên courseId bằng Google Classroom API
      const testClassroom = google.classroom({ version: 'v1', auth: client });
      await testClassroom.courses.get({ id: courseId });

      // Gọi thành công -> Đây chính là giáo viên có quyền quản lý khóa học!
      return {
        auth: client,
        teacherEmail: teacher.email,
        teacherName: teacher.name,
      };
    } catch (err: any) {
      lastError = err;
      console.warn(`Teacher ${teacher.email} could not access course ${courseId}:`, err?.message || err);
      continue;
    }
  }

  throw new Error(
    `Không tìm thấy giáo viên nào của khóa học (${courseId}) có refresh_token còn hiệu lực: ${
      lastError?.message || 'Lỗi phân quyền giáo viên'
    }`
  );
}
