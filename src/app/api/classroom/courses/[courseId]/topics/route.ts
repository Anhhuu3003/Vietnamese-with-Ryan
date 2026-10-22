import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { createTopic, getCourseTopics } from '@/lib/google-classroom';
import { getSupabase } from '@/lib/supabase';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { courseId: string } }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId } = params;
    const auth = await getAuthenticatedClient(session);
    const result = await getCourseTopics(auth, courseId);

    // Sync topics to Supabase if configured
    let supabaseSynced = false;
    const supabase = getSupabase();
    if (supabase && result.topics.length > 0) {
      try {
        const { error } = await supabase.from('topics').upsert(
          result.topics.map((t) => ({
            id: t.id,
            course_id: courseId,
            name: t.name,
            synced_at: new Date().toISOString(),
          })),
          { onConflict: 'id' }
        );
        if (!error) {
          supabaseSynced = true;
        }
      } catch (dbErr) {
        console.warn('Supabase topics sync warning:', dbErr);
      }
    }

    return NextResponse.json({
      topics: result.topics,
      count: result.topics.length,
      needReauth: result.needReauth,
      supabaseSynced,
    });
  } catch (error: any) {
    console.error('Fetch topics error:', error);
    return NextResponse.json(
      { error: 'Lỗi tải danh sách chủ đề', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { courseId: string } }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 });
    }

    const { courseId } = params;
    const body = await req.json();
    const { name } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Tên chủ đề không được để trống' }, { status: 400 });
    }

    const auth = await getAuthenticatedClient(session);
    const created = await createTopic(auth, courseId, name.trim());

    // Sync newly created topic to Supabase
    const supabase = getSupabase();
    if (supabase && created && created.id) {
      try {
        await supabase.from('topics').upsert({
          id: created.id,
          course_id: courseId,
          name: created.name || name.trim(),
          synced_at: new Date().toISOString(),
        });
      } catch (dbErr) {
        console.warn('Supabase single topic sync warning:', dbErr);
      }
    }

    return NextResponse.json({ success: true, topic: created });
  } catch (error: any) {
    console.error('Create topic error:', error);
    return NextResponse.json(
      { error: 'Không thể tạo chủ đề trên Google Classroom', details: error.message },
      { status: 500 }
    );
  }
}
