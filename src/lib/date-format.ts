/**
 * Universal Date and Time Formatting Utilities
 * Strictly enforces:
 * - Date format: dd/mm/yyyy (e.g., 24/10/2026)
 * - Time format: hh:mm (e.g., 08:30, 23:59)
 */

export interface DateParts {
  year?: number | null;
  month?: number | null;
  day?: number | null;
}

export interface TimeParts {
  hours?: number | null;
  minutes?: number | null;
  seconds?: number | null;
}

/**
 * Format any date value into "dd/mm/yyyy".
 * Accepts: Date, ISO string ("2026-10-24T..."), date string ("2026-10-24"), or { year, month, day }
 */
export function formatDate(
  value: string | number | Date | DateParts | null | undefined
): string {
  if (value === null || value === undefined || value === '') return '';

  // 1. Google Classroom Date format: { year, month, day }
  if (typeof value === 'object' && !(value instanceof Date)) {
    const parts = value as DateParts;
    if (parts.year && parts.month && parts.day) {
      const d = String(parts.day).padStart(2, '0');
      const m = String(parts.month).padStart(2, '0');
      const y = String(parts.year);
      return `${d}/${m}/${y}`;
    }
  }

  // 2. String representation
  if (typeof value === 'string') {
    const trimmed = value.trim();
    // YYYY-MM-DD pattern
    const ymdMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(trimmed);
    if (ymdMatch) {
      const [, y, m, d] = ymdMatch;
      return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
    }

    // DD/MM/YYYY pattern already
    const dmyMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(trimmed);
    if (dmyMatch) {
      const [, d, m, y] = dmyMatch;
      return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
    }
  }

  // 3. Fallback to Date object parsing
  const dateObj = value instanceof Date ? value : new Date(value as any);
  if (isNaN(dateObj.getTime())) return '';

  const d = String(dateObj.getDate()).padStart(2, '0');
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const y = String(dateObj.getFullYear());
  return `${d}/${m}/${y}`;
}

/**
 * Format any time value into "hh:mm".
 * Accepts: "08:00", "08:00:00", Date, ISO string, or { hours, minutes }
 */
export function formatTime(
  value: string | Date | TimeParts | null | undefined
): string {
  if (value === null || value === undefined || value === '') return '';

  // 1. Google Classroom Time format: { hours, minutes }
  if (typeof value === 'object' && !(value instanceof Date)) {
    const parts = value as TimeParts;
    if (parts.hours !== undefined && parts.hours !== null) {
      const h = String(parts.hours).padStart(2, '0');
      const m = String(parts.minutes ?? 0).padStart(2, '0');
      return `${h}:${m}`;
    }
  }

  // 2. String representation like "HH:MM" or "HH:MM:SS"
  if (typeof value === 'string') {
    const trimmed = value.trim();
    const timeMatch = /^(\d{1,2}):(\d{1,2})/.exec(trimmed);
    if (timeMatch) {
      const [, h, m] = timeMatch;
      return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`;
    }
  }

  // 3. Date or ISO string
  const dateObj = value instanceof Date ? value : new Date(value as any);
  if (isNaN(dateObj.getTime())) return '';

  const h = String(dateObj.getHours()).padStart(2, '0');
  const m = String(dateObj.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Combine formatted date (dd/mm/yyyy) and time (hh:mm).
 */
export function formatDateTime(
  value: string | Date | null | undefined,
  separator = ' • '
): string {
  if (!value) return '';
  const dateStr = formatDate(value);
  const timeStr = formatTime(value);
  if (dateStr && timeStr) return `${dateStr}${separator}${timeStr}`;
  return dateStr || timeStr || '';
}
