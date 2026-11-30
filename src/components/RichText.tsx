import { useMemo } from 'react';
import { renderRichMarkdown } from '../utils/markdown';

interface RichTextProps {
  content: string;
  inline?: boolean;
  className?: string;
}

export function RichText({ content, inline = false, className = '' }: RichTextProps) {
  const html = useMemo(() => renderRichMarkdown(content, inline), [content, inline]);

  if (inline) {
    return (
      <span
        className={`rich-text rich-text-inline ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <div
      className={`rich-text ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
