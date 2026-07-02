/**
 * URL sanitization for links and images.
 *
 * Rendering untrusted Markdown can expose users to unsafe URL schemes such as
 * `javascript:` or `data:`. Only an allowlist of schemes is permitted; relative
 * URLs (no scheme) are allowed.
 */

const ALLOWED_SCHEMES = ['http', 'https', 'mailto', 'tel'];

// Matches a leading URI scheme, e.g. "javascript:" or "https:". Control
// characters are stripped first so obfuscated schemes cannot slip through.
const SCHEME_RE = /^([a-z][a-z0-9+.-]*):/i;

/**
 * Returns `true` when `url` is safe to open or load.
 *
 * - Relative URLs (no scheme) are considered safe.
 * - Absolute URLs are safe only when their scheme is in the allowlist.
 */
export function isSafeUri(url: string | undefined | null): boolean {
  if (url == null) {
    return false;
  }

  // Strip whitespace and ASCII control characters that could hide a scheme
  // (e.g. "java\nscript:alert(1)").
  // eslint-disable-next-line no-control-regex
  const cleaned = url.replace(/[\u0000-\u001f\u007f\s]/g, '').trim();

  if (cleaned.length === 0) {
    return false;
  }

  const match = SCHEME_RE.exec(cleaned);
  if (!match) {
    // No scheme -> relative URL -> safe.
    return true;
  }

  const scheme = match[1]!.toLowerCase();
  return ALLOWED_SCHEMES.includes(scheme);
}
