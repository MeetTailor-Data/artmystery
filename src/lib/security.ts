/**
 * Shared client-side security helpers for escaping HTML, neutralizing CSV
 * formulas, validating image URLs, and generating stronger order IDs.
 */

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;',
};

/** Escapes untrusted text before interpolating it into HTML strings. */
export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"'`]/g, (ch) => HTML_ESCAPE_MAP[ch] || ch);
}

/**
 * Formats a value as a quoted CSV cell and neutralizes spreadsheet formula
 * injection (=, +, -, @, tab, CR).
 */
export function csvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Allows only safe raster image sources: relative root paths, http(s) URLs,
 * and base64 raster data URLs (explicitly excluding SVG and HTML data URLs).
 */
export function isSafeImageUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/images/') || (trimmed.startsWith('/') && !trimmed.startsWith('//'))) {
    return true;
  }
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Returns the trimmed URL if it passes validation, otherwise an empty string. */
export function safeImageUrl(url: string | undefined | null): string {
  return isSafeImageUrl(url) ? url!.trim() : '';
}

/** Generates a harder-to-guess order ID using Web Crypto when available. */
export function generateOrderId(): string {
  const timestamp = Date.now().toString().slice(-6);
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let randomPart = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length; i++) {
      randomPart += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    randomPart = Math.random().toString(36).substring(2, 8).toUpperCase();
  }
  return `MT-${timestamp}-${randomPart}`;
}
