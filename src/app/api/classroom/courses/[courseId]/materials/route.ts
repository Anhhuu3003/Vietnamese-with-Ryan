import { getAuthenticatedClient, getCurrentSession } from '@/lib/auth';
import { createMaterialItem, getCourseMaterials } from '@/lib/google-classroom';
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
    const result = await getCourseMaterials(auth, courseId);

    // Sync materials to Supabase if configured
    let supabaseSynced = false;
    const supabase = getSupabase();
    if (supabase && result.materials.length > 0) {
      try {
        const { error } = await supabase.from('materials').upsert(
          result.materials.map((m) => ({
            id: m.id,
            course_id: courseId,
            topic_id: m.topicId || null,
            title: m.title,
            description: m.description,
            alternate_link: m.alternateLink,
            synced_at: new Date().toISOString(),
          })),
          { onConflict: 'id' }
        );
        if (!error) {
          supabaseSynced = true;
        }
      } catch (dbErr) {
        console.warn('Supabase materials sync warning:', dbErr);
      }
    }

    return NextResponse.json({
      materials: result.materials,
      count: result.materials.length,
      needReauth: result.needReauth,
      supabaseSynced,
    });
  } catch (error: any) {
    console.error('Fetch materials error:', error);
    return NextResponse.json(
      { error: 'Lỗi tải danh sách tài liệu', details: error.message },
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
    const { title, description, topicId, link } = body;

    if (!title || !title.trim()) {
      return NextResponse.json({ error: 'Tiêu đề tài liệu không được để trống' }, { status: 400 });
    }

    const auth = await getAuthenticatedClient(session);
    const created = await createMaterialItem(auth, courseId, {
      title: title.trim(),
      description: description || '',
      topicId: topicId || undefined,
      link: link || undefined,
    });

    // Sync created material to Supabase
    const supabase = getSupabase();
    if (supabase && created && created.id) {
      try {
        await supabase.from('materials').upsert({
          id: created.id,
          course_id: courseId,
          topic_id: created.topicId || null,
          title: created.title || title.trim(),
          description: created.description || description || '',
          alternate_link: created.alternateLink || link || null,
          synced_at: new Date().toISOString(),
        });
      } catch (dbErr) {
        console.warn('Supabase single material sync warning:', dbErr);
      }
    }

    return NextResponse.json({ success: true, material: created });
  } catch (error: any) {
    console.error('Create material error:', error);
    return NextResponse.json(
      { error: 'Không thể tạo tài liệu trên Google Classroom', details: error.message },
      { status: 500 }
    );
  }
}
