import { extractR2Key, deleteMediaFromR2 } from './cloudflare-r2';
import { extractSupabaseStorageInfo, deleteMediaFromSupabase } from './supabase-storage';

/**
 * Checks if a given URL or key belongs to Cloudflare R2.
 */
export function isR2Media(urlOrKey: string | null | undefined): boolean {
  return extractR2Key(urlOrKey) !== null;
}

/**
 * Checks if a given URL belongs to Supabase Storage.
 */
export function isSupabaseMedia(urlOrKey: string | null | undefined): boolean {
  return extractSupabaseStorageInfo(urlOrKey) !== null;
}

/**
 * Intelligently deletes a media file from its respective storage:
 * - Cloudflare R2 (for Question Bank, Flashcards, or R2 assets)
 * - Supabase Storage (for other modules)
 */
export async function deleteMediaUrl(urlOrKey: string | null | undefined): Promise<boolean> {
  if (!urlOrKey || typeof urlOrKey !== 'string') return false;
  const trimmed = urlOrKey.trim();
  if (!trimmed) return false;

  // 1. Try Cloudflare R2
  if (isR2Media(trimmed)) {
    return await deleteMediaFromR2(trimmed);
  }

  // 2. Try Supabase Storage
  if (isSupabaseMedia(trimmed)) {
    return await deleteMediaFromSupabase(trimmed);
  }

  // External URLs (e.g. YouTube, Unsplash, Google Drive) or data URLs: no-op
  return false;
}

/**
 * Deletes multiple media URLs concurrently, deduplicating the list first.
 */
export async function deleteMediaUrls(
  urlsOrKeys: Array<string | null | undefined>
): Promise<number> {
  const unique = Array.from(
    new Set(
      urlsOrKeys
        .map((u) => (typeof u === 'string' ? u.trim() : ''))
        .filter((u) => Boolean(u) && !u.startsWith('data:') && !u.startsWith('blob:'))
    )
  );

  if (unique.length === 0) return 0;

  const results = await Promise.allSettled(unique.map((url) => deleteMediaUrl(url)));
  const successfulCount = results.filter((r) => r.status === 'fulfilled' && r.value === true).length;
  return successfulCount;
}

/**
 * Extracts all media URLs from HTML rich text, Markdown, or raw text.
 * Finds src="...", href="...", and markdown ![]() URLs that match R2 or Supabase storage.
 */
export function extractMediaUrlsFromText(text: string | null | undefined): string[] {
  if (!text || typeof text !== 'string') return [];
  const urls: string[] = [];

  // Match src="..." or src='...'
  const srcRegex = /src=["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;
  while ((match = srcRegex.exec(text)) !== null) {
    if (match[1]) urls.push(match[1]);
  }

  // Match Markdown image syntax ![alt](url)
  const mdImgRegex = /!\[.*?\]\((https?:\/\/[^\s)]+|\/api\/r2[^\s)]+)\)/gi;
  while ((match = mdImgRegex.exec(text)) !== null) {
    if (match[1]) urls.push(match[1]);
  }

  // Match standalone /api/r2?key=... links inside href or attributes
  const r2Regex = /(?:href=["']|url=["']|\()(\/api\/r2\?key=[^"'\s)]+)/gi;
  while ((match = r2Regex.exec(text)) !== null) {
    if (match[1]) urls.push(match[1]);
  }

  return urls.filter((u) => isR2Media(u) || isSupabaseMedia(u));
}

/**
 * Recursively scans any question object, payload, or content structure
 * and extracts all media URLs/keys stored in Cloudflare R2 or Supabase Storage.
 */
export function extractAllQuestionMedia(question: any): string[] {
  if (!question || typeof question !== 'object') return [];

  const foundUrls: string[] = [];

  function scan(val: any) {
    if (!val) return;

    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (isR2Media(trimmed) || isSupabaseMedia(trimmed)) {
        foundUrls.push(trimmed);
      }
      // Scan for embedded media tags in HTML/Rich Text strings
      if (val.includes('<img') || val.includes('<audio') || val.includes('<video') || val.includes('/api/r2')) {
        foundUrls.push(...extractMediaUrlsFromText(val));
      }
      return;
    }

    if (Array.isArray(val)) {
      for (const item of val) {
        scan(item);
      }
      return;
    }

    if (typeof val === 'object') {
      for (const key of Object.keys(val)) {
        scan(val[key]);
      }
    }
  }

  scan(question);

  return Array.from(new Set(foundUrls));
}

/**
 * Compares old media list with new media list.
 * Any media that was present in oldMedia but is missing from newMedia (replaced or removed)
 * is deleted from storage immediately.
 */
export async function cleanupReplacedMedia(
  oldMedia: Array<string | null | undefined>,
  newMedia: Array<string | null | undefined>
): Promise<number> {
  const newSet = new Set(
    newMedia
      .map((u) => (typeof u === 'string' ? u.trim() : ''))
      .filter(Boolean)
  );

  const removedUrls = oldMedia
    .map((u) => (typeof u === 'string' ? u.trim() : ''))
    .filter((u) => Boolean(u) && !newSet.has(u));

  if (removedUrls.length === 0) return 0;

  return await deleteMediaUrls(removedUrls);
}
