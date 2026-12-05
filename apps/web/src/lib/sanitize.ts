import DOMPurify from 'dompurify';

/**
 * Sanitize HTML from the database before rendering via dangerouslySetInnerHTML.
 *
 * Allowed:
 *   - Formatting: p, br, strong, em, u, s, code, pre, blockquote
 *   - Lists: ul, ol, li
 *   - Links: a (with href, target, rel)
 *   - Headings: h1–h6 (TipTap StarterKit can emit them if you enable)
 *
 * Everything else (script, iframe, on* handlers, style) is stripped.
 */
const CONFIG = {
  ALLOWED_TAGS: [
    'p',
    'br',
    'strong',
    'b',
    'em',
    'i',
    'u',
    's',
    'code',
    'pre',
    'blockquote',
    'ul',
    'ol',
    'li',
    'a',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
  ],
  ALLOWED_ATTR: ['href', 'target', 'rel'],
  // Prevent `javascript:` URLs
  ALLOWED_URI_REGEXP:
    /^(?:(?:https?|mailto):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i,
} satisfies Parameters<typeof DOMPurify.sanitize>[1];

/**
 * Sanitize HTML. Returns '' if the input is empty.
 *
 * DOMPurify.sanitize can return TrustedHTML if `RETURN_TRUSTED_TYPE: true`
 * is set on the config — we don't set it, but TS unions the return type
 * anyway. Coerce to string for downstream safety.
 */
export function sanitizeHtml(input: string | null | undefined): string {
  if (!input) return '';
  return String(DOMPurify.sanitize(input, CONFIG));
}

/**
 * Whether a string looks like HTML (has any tag) vs plain text.
 * Used by RichTextView to decide between `dangerouslySetInnerHTML`
 * (HTML) and a `<p>` with `whitespace-pre-line` (legacy plain text).
 */
export function looksLikeHtml(input: string | null | undefined): boolean {
  if (!input) return false;
  return /<[a-z][\s\S]*>/i.test(input);
}