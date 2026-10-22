import { google } from 'googleapis';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

export const COOKIE_NAME = 'vwr_session';
const SECRET_KEY = new TextEncoder().encode(
  process.env.AUTH_SECRET || process.env.GOOGLE_CLIENT_SECRET || 'vietnamese-with-ryan-secure-secret-key-at-least-32-chars!'
);

export const GOOGLE_SCOPES = [
  'openid',
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/classroom.courses.readonly',
  'https://www.googleapis.com/auth/classroom.rosters.readonly',
  'https://www.googleapis.com/auth/classroom.coursework.students',
  'https://www.googleapis.com/auth/classroom.topics',
  'https://www.googleapis.com/auth/classroom.courseworkmaterials',
  'https://www.googleapis.com/auth/classroom.profile.emails',
  'https://www.googleapis.com/auth/classroom.profile.photos',
  'https://www.googleapis.com/auth/classroom.announcements',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.file',
];

export interface UserSession {
  userId: string;
  email: string;
  name: string;
  picture?: string;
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

export function generateGoogleAuthUrl(): string {
  const oauth2Client = getOAuth2Client();
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: GOOGLE_SCOPES,
    include_granted_scopes: true,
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
  const cookieStore = cookies();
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
      cookies().set(COOKIE_NAME, newToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60,
      });
    } catch (refreshErr) {
      console.error('Error refreshing Google token:', refreshErr);
    }
  }

  return oauth2Client;
}
