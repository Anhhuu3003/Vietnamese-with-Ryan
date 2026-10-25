import { COOKIE_NAME } from '@/lib/auth';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export async function POST() {
  (await cookies()).delete(COOKIE_NAME);
  return NextResponse.json({ success: true });
}

export async function GET(req: Request) {
  (await cookies()).delete(COOKIE_NAME);
  const url = new URL(req.url);
  return NextResponse.redirect(url.origin);
}
