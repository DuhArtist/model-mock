import { cn } from '@/lib/utils';
import { sanitizeHtml, looksLikeHtml } from '@/lib/sanitize';

export interface RichTextViewProps {
  html: string | null | undefined;
  className?: string;
}

/**
 * Render sanitized HTML from a database field.
 *
 * Behavior:
 *   - null/empty → renders nothing
 *   - plain text (no tags) → <p className="whitespace-pre-line">…</p>
 *     so legacy fields with `\n` still preserve line breaks
 *   - HTML → sanitized + rendered via dangerouslySetInnerHTML
 *
 * Styling: relies on Tailwind's `prose` typography plugin. If you
 * haven't installed `@tailwindcss/typography`, the base classes still
 * render fine — paragraphs, lists, and links get the browser's
 * defaults, just without the typographic polish. Add the plugin later
 * if you want prettier spacing.
 */
export function RichTextView({ html, className }: RichTextViewProps) {
  if (!html || html.trim() === '') return null;

  if (!looksLikeHtml(html)) {
    return (
      <p className={cn('whitespace-pre-line', className)}>
        {html}
      </p>
    );
  }

  return (
    <div
      className={cn(
        'prose prose-sm max-w-none',
        'prose-p:my-2 prose-p:leading-relaxed',
        'prose-ul:my-2 prose-ol:my-2',
        'prose-a:text-foreground prose-a:underline',
        'text-muted-foreground',
        className,
      )}
      dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }}
    />
  );
}