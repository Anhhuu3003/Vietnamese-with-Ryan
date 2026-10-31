import { NextRequest, NextResponse } from 'next/server';
import { uploadToSupabaseStorage } from '@/lib/supabase-storage';
import { deleteMediaUrl, deleteMediaUrls } from '@/lib/media-storage';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const bucket = (formData.get('bucket') as string) || 'media';
    const folder = (formData.get('folder') as string) || 'general';

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Sanitize filename and create unique path
    const extension = file.name.split('.').pop()?.toLowerCase() || 'bin';
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8);
    const safeBaseName = file.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .substring(0, 30);
    const path = `${folder}/${timestamp}_${randomStr}_${safeBaseName}.${extension}`;

    const contentType = file.type || 'application/octet-stream';
    const result = await uploadToSupabaseStorage(buffer, path, contentType, bucket);

    return NextResponse.json({
      success: true,
      path: result.path,
      url: result.url,
    });
  } catch (error: any) {
    console.error('Supabase Storage upload error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to upload to Supabase Storage' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    let urlOrPath = searchParams.get('url') || searchParams.get('path');

    // Support JSON body with url, urls, path, paths
    if (!urlOrPath && req.headers.get('content-type')?.includes('application/json')) {
      try {
        const body = await req.json();
        if (body.url) urlOrPath = body.url;
        else if (body.path) urlOrPath = body.path;
        else if (Array.isArray(body.urls) || Array.isArray(body.paths)) {
          const list = ((body.urls || body.paths) as string[]).filter(Boolean);
          const count = await deleteMediaUrls(list);
          return NextResponse.json({ success: true, count });
        }
      } catch {}
    }

    if (!urlOrPath) {
      return NextResponse.json({ error: 'Missing url or path parameter' }, { status: 400 });
    }

    const ok = await deleteMediaUrl(urlOrPath);
    return NextResponse.json({ success: true, deleted: ok, item: urlOrPath });
  } catch (error: any) {
    console.error('Storage delete error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete file from storage' },
      { status: 500 }
    );
  }
}
