import { useId } from 'react';
import { message } from '../../../../shared/bem/blocks/message.js';
import type { Quote } from '../../../../types/index.js';

interface QuotePreviewProps {
  quote: Quote;
  onOpen?: (id: string) => void;
  openLabel: string;
  unavailable: string;
}

export function QuotePreview({
  quote,
  onOpen,
  openLabel,
  unavailable,
}: QuotePreviewProps) {
  const description = useId();
  const available = quote.state === 'available';
  const content = available ? (
    <span id={description}>
      <strong dir="auto">{quote.author}</strong>{' '}
      <span dir="auto">{quote.excerpt}</span>
    </span>
  ) : (
    unavailable
  );

  return available && onOpen ? (
    <button
      type="button"
      className={message('quote')}
      aria-label={openLabel}
      aria-describedby={description}
      onClick={() => onOpen(quote.id)}
    >
      {content}
    </button>
  ) : (
    <div className={message('quote')}>{content}</div>
  );
}
