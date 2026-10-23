import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Feature retired: course colors feature removed in favor of unified brand red/yellow
export async function GET() {
  return NextResponse.json({ colors: [] });
}
