import { checkDatabaseHealth } from '@/lib/supabase';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const health = await checkDatabaseHealth();
    return NextResponse.json(health);
  } catch (err: any) {
    return NextResponse.json(
      { connected: false, error: err.message || 'Lỗi kiểm tra Supabase' },
      { status: 500 }
    );
  }
}
