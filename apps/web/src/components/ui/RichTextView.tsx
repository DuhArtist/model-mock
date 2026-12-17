import { cn } from '@/lib/utils';
import { sanitizeHtml, looksLikeHtml } from '@/lib/sanitize';

export interface RichTextViewProps {
  html: string | null | undefined;
  className?: string;
  /** Tighter paragraph spacing + line-height for poetry / spoken word. */
  tight?: boolean;
}

export function RichTextView({ html, className, tight = false }: RichTextViewProps) {
  if (!html || html.trim() === '') return null;

  if (!looksLikeHtml(html)) {
    const paragraphs = html
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter((p) => p !== '');

    return (
      <div className={cn(tight ? 'space-y-0' : 'space-y-3', className)}>
        {paragraphs.map((para, i) => (
          <p
            key={i}
            dangerouslySetInnerHTML={{
              __html: para.replace(/\n/g, '<br>'),
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'prose prose-sm max-w-none',
        tight ? 'prose-p:my-0' : 'prose-p:my-1',
        tight ? 'prose-p:leading-tight' : 'prose-p:leading-relaxed',
        'prose-ul:my-2 prose-ol:my-2',
        'prose-a:text-foreground prose-a:underline',
        'text-muted-foreground',
        tight ? 'space-y-0' : 'space-y-3',
        className,
      )}
      dangerouslySetInnerHTML={{
        __html: sanitizeHtml(html).replace(/<p>(?:<br\s*\/?>)?\s*<\/p>/gi, ''),
      }}
    />
  );
}