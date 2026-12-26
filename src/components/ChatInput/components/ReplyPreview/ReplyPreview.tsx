import { chatInput } from '../../chat-input/chat-input.js';
import type { PreviewProps } from '../../types/preview.js';
import type { ChatInputProps } from '../../types/common.js';
import { RemoveButton } from '../RemoveButton/RemoveButton.js';
import { visibleQuote } from '../../../../shared/quotes/visibleQuote.js';
import type { Quote } from '../../../../types/quote.js';

interface ReplyPreviewProps extends PreviewProps {
  replyTo: Quote;
  render?: ChatInputProps['renderReply'];
}

export function ReplyPreview({
  id,
  replyTo,
  labels,
  render,
  disabled,
  onRemove,
}: ReplyPreviewProps) {
  const defaultNode =
    replyTo.state === 'available' ? (
      <>
        <strong className={chatInput('summary')}>
          {labels.replyingTo(replyTo.author)}
        </strong>{' '}
        <span className={chatInput('summary')} dir="auto">
          {replyTo.excerpt}
        </span>
      </>
    ) : (
      labels.unavailable
    );

  return (
    <div className={chatInput('preview')}>
      <div id={id} role="status" className={chatInput('quote')}>
        {render
          ? render({ replyTo: visibleQuote(replyTo), defaultNode })
          : defaultNode}
      </div>
      <RemoveButton
        label={labels.cancelReply}
        disabled={disabled}
        onRemove={onRemove}
      />
    </div>
  );
}
