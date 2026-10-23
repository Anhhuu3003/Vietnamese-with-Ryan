import { generateGoogleAuthUrl } from '@/lib/auth';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return NextResponse.json(
        {
          error: 'Missing Google OAuth Credentials',
          message: 'Vui lòng cung cấp GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET trong file .env.local',
        },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(req.url);
    const role = searchParams.get('role') === 'teacher' ? 'teacher' : 'student';
    const state = JSON.stringify({ role });

    const authUrl = generateGoogleAuthUrl(state);
    return NextResponse.redirect(authUrl);
  } catch (error: any) {
    console.error('Google Auth Init Error:', error);
    return NextResponse.json(
      { error: 'Lỗi khởi tạo đăng nhập Google', details: error.message },
      { status: 500 }
    );
  }
}
