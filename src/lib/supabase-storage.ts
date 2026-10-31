import { getSupabase } from './supabase';

const DEFAULT_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'media';

export function getSupabaseStorageBucket(): string {
  return DEFAULT_BUCKET;
}

/**
 * Parses a Supabase Storage URL or relative storage path into { bucket, path }.
 * Supports formats:
 * - https://<project>.supabase.co/storage/v1/object/public/<bucket>/<path>
 * - https://<project>.supabase.co/storage/v1/object/authenticated/<bucket>/<path>
 * - /storage/v1/object/public/<bucket>/<path>
 * - bucket/path
 */
export function extractSupabaseStorageInfo(
  urlOrPath: string | null | undefined
): { bucket: string; path: string } | null {
  if (!urlOrPath || typeof urlOrPath !== 'string') return null;
  const trimmed = urlOrPath.trim();
  if (!trimmed) return null;

  // Ignore data or blob URLs or R2 URLs
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:') || trimmed.includes('/api/r2')) {
    return null;
  }

  // Check for Supabase storage URL pattern
  const supabaseStorageRegex = /\/storage\/v1\/object\/(?:public|authenticated|sign)\/([^/]+)\/(.+)$/;
  const match = trimmed.match(supabaseStorageRegex);
  if (match) {
    const bucket = decodeURIComponent(match[1]);
    let path = decodeURIComponent(match[2]);
    // Strip query parameters if any (e.g. ?t=...)
    path = path.split('?')[0];
    return { bucket, path };
  }

  // If path is formatted as "bucket/path" where bucket is known or matches DEFAULT_BUCKET
  if (trimmed.startsWith(`${DEFAULT_BUCKET}/`)) {
    return {
      bucket: DEFAULT_BUCKET,
      path: trimmed.substring(DEFAULT_BUCKET.length + 1),
    };
  }

  return null;
}

/**
 * Uploads a file buffer to Supabase Storage.
 */
export async function uploadToSupabaseStorage(
  buffer: Buffer | Uint8Array,
  path: string,
  contentType: string,
  bucketName: string = DEFAULT_BUCKET
): Promise<{ path: string; url: string }> {
  const supabase = getSupabase();
  if (!supabase) {
    throw new Error('Supabase client is not configured');
  }

  const { error } = await supabase.storage
    .from(bucketName)
    .upload(path, buffer, {
      contentType,
      upsert: true,
    });

  if (error) {
    console.error(`Error uploading to Supabase Storage (${bucketName}/${path}):`, error);
    throw error;
  }

  const { data: publicData } = supabase.storage.from(bucketName).getPublicUrl(path);

  return {
    path,
    url: publicData.publicUrl,
  };
}

/**
 * Deletes a file path from a Supabase Storage bucket.
 */
export async function deleteFromSupabaseStorage(
  path: string,
  bucketName: string = DEFAULT_BUCKET
): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;

  try {
    const { error } = await supabase.storage.from(bucketName).remove([path]);
    if (error) {
      console.warn(`Failed to delete from Supabase storage (${bucketName}/${path}):`, error.message);
      return false;
    }
    return true;
  } catch (err: any) {
    console.warn(`Supabase storage removal error:`, err?.message || err);
    return false;
  }
}

/**
 * Deletes a media file from Supabase Storage by its full URL or storage path.
 */
export async function deleteMediaFromSupabase(
  urlOrPath: string | null | undefined
): Promise<boolean> {
  const info = extractSupabaseStorageInfo(urlOrPath);
  if (!info) return false;
  return deleteFromSupabaseStorage(info.path, info.bucket);
}
