import { NextRequest, NextResponse } from 'next/server';
import {
  getR2Object,
  uploadToR2,
  getR2ObjectHead,
  formatR2Url,
  deleteMediaFromR2,
} from '@/lib/cloudflare-r2';
import { Readable } from 'stream';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const key = searchParams.get('key');

    if (!key) {
      return NextResponse.json({ error: 'Missing key parameter' }, { status: 400 });
    }

    const rangeHeader = req.headers.get('range');

    const s3Response = await getR2Object(key, rangeHeader || undefined);

    if (!s3Response.Body) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Convert AWS SDK Stream to Web ReadableStream
    const stream = s3Response.Body.transformToWebStream();

    const headers = new Headers();
    if (s3Response.ContentType) {
      headers.set('Content-Type', s3Response.ContentType);
    }
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');

    if (s3Response.ContentRange) {
      headers.set('Content-Range', s3Response.ContentRange);
      headers.set('Content-Length', String(s3Response.ContentLength || 0));
      return new NextResponse(stream as any, {
        status: 206,
        headers,
      });
    }

    if (s3Response.ContentLength) {
      headers.set('Content-Length', String(s3Response.ContentLength));
    }

    return new NextResponse(stream as any, {
      status: 200,
      headers,
    });
  } catch (error: any) {
    console.error('R2 Get error:', error);
    if (error.name === 'NoSuchKey' || error.$metadata?.httpStatusCode === 404) {
      return NextResponse.json({ error: 'Object not found' }, { status: 404 });
    }
    return NextResponse.json({ error: error.message || 'Failed to retrieve file from R2' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string) || 'flashcards';

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Sanitize filename and create unique key
    const extension = file.name.split('.').pop()?.toLowerCase() || 'bin';
    const timestamp = Date.now();
    const randomStr = Math.random().toString(36).substring(2, 8);
    const safeBaseName = file.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .substring(0, 30);
    const key = `${folder}/${timestamp}_${randomStr}_${safeBaseName}.${extension}`;

    const contentType = file.type || 'application/octet-stream';
    await uploadToR2(buffer, key, contentType);

    return NextResponse.json({
      success: true,
      key,
      url: formatR2Url(key),
    });
  } catch (error: any) {
    console.error('R2 Upload error:', error);
    return NextResponse.json({ error: error.message || 'Failed to upload to R2' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    let keyOrUrl = searchParams.get('key') || searchParams.get('url');

    // Also support JSON payload with key, url, or array of keys/urls
    if (!keyOrUrl && req.headers.get('content-type')?.includes('application/json')) {
      try {
        const body = await req.json();
        if (body.key) keyOrUrl = body.key;
        else if (body.url) keyOrUrl = body.url;
        else if (Array.isArray(body.keys) || Array.isArray(body.urls)) {
          const list = ((body.keys || body.urls) as string[]).filter(Boolean);
          let deletedCount = 0;
          for (const item of list) {
            const ok = await deleteMediaFromR2(item);
            if (ok) deletedCount++;
          }
          return NextResponse.json({ success: true, count: deletedCount });
        }
      } catch {}
    }

    if (!keyOrUrl) {
      return NextResponse.json({ error: 'Missing key or url parameter' }, { status: 400 });
    }

    const ok = await deleteMediaFromR2(keyOrUrl);
    return NextResponse.json({ success: true, deleted: ok, item: keyOrUrl });
  } catch (error: any) {
    console.error('R2 Delete error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete file from R2' },
      { status: 500 }
    );
  }
}
