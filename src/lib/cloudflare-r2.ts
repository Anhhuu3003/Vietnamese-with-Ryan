import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';

const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID || '860d98c5f7c55f310dfa24ede53076b8';
const R2_BUCKET = process.env.CLOUDFLARE_R2_BUCKET || 'vietnamese-with-ryan';
const R2_ACCESS_KEY_ID = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID || 'fb518fb5fbb9d3c78e0a0eafc21205de';
const R2_SECRET_ACCESS_KEY = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY || '7c1fc85f068a4f2eaf24a6126897c27b42b546081abb27aa49652713b04f394f';

let s3ClientInstance: S3Client | null = null;

export function getR2Client(): S3Client {
  if (!s3ClientInstance) {
    s3ClientInstance = new S3Client({
      region: 'auto',
      endpoint: `https://${CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: R2_ACCESS_KEY_ID,
        secretAccessKey: R2_SECRET_ACCESS_KEY,
      },
    });
  }
  return s3ClientInstance;
}

export async function uploadToR2(
  buffer: Buffer | Uint8Array,
  key: string,
  contentType: string
): Promise<string> {
  const client = getR2Client();
  await client.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    })
  );
  return key;
}

export async function deleteFromR2(key: string): Promise<void> {
  const client = getR2Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
    })
  );
}

export async function getR2Object(key: string, range?: string) {
  const client = getR2Client();
  return client.send(
    new GetObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
      Range: range,
    })
  );
}

export async function getR2ObjectHead(key: string) {
  const client = getR2Client();
  return client.send(
    new HeadObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
    })
  );
}

export function formatR2Url(key: string | null | undefined): string {
  if (!key) return '';
  if (key.startsWith('http://') || key.startsWith('https://')) return key;
  return `/api/r2?key=${encodeURIComponent(key)}`;
}

/**
 * Extracts the storage key from an R2 URL, API proxy URL, or key string.
 */
export function extractR2Key(urlOrKey: string | null | undefined): string | null {
  if (!urlOrKey || typeof urlOrKey !== 'string') return null;
  const trimmed = urlOrKey.trim();
  if (!trimmed) return null;

  // Ignore data URLs or blob URLs
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return null;

  // Case 1: Proxy URL e.g. /api/r2?key=flashcards%2Fimages%2F... or http://.../api/r2?key=...
  if (trimmed.includes('/api/r2?') || trimmed.includes('/api/r2&')) {
    try {
      const parsed = new URL(trimmed, 'https://dummy.local');
      const key = parsed.searchParams.get('key');
      if (key) return decodeURIComponent(key);
    } catch {}
  }

  // Case 2: Full Cloudflare R2 / S3 URL
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      let pathname = parsed.pathname.replace(/^\/+/, '');
      const bucketName = process.env.CLOUDFLARE_R2_BUCKET || 'vietnamese-with-ryan';
      if (pathname.startsWith(`${bucketName}/`)) {
        pathname = pathname.substring(bucketName.length + 1);
      }
      return decodeURIComponent(pathname);
    } catch {}
  }

  // Case 3: Relative path key e.g. "flashcards/images/...", "quiz-audio/...", "tiptap/..."
  if (trimmed.includes('/') && !trimmed.startsWith('http')) {
    return trimmed;
  }

  return null;
}

/**
 * Deletes a file from R2 using either its key or full/proxy URL.
 */
export async function deleteMediaFromR2(urlOrKey: string | null | undefined): Promise<boolean> {
  const key = extractR2Key(urlOrKey);
  if (!key) return false;
  try {
    await deleteFromR2(key);
    return true;
  } catch (err: any) {
    console.warn(`Failed to delete object from R2 (${key}):`, err?.message || err);
    return false;
  }
}

