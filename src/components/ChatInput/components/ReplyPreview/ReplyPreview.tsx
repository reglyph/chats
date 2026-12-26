import * as React from 'react';
import { useComposerContext } from '../../contexts/ComposerContext.js';
import { chatInput } from '../../chat-input/chat-input.js';
import type { ChatInputProps } from '../../types/common.js';
import { RemoveButton } from '../RemoveButton/RemoveButton.js';
import { visibleQuote } from '../../../../shared/quotes/visibleQuote.js';
import type { Quote } from '../../../../types/quote.js';

interface ReplyPreviewProps {
  onRemove?: () => void;
  replyTo: Quote;
  render?: ChatInputProps['renderReply'];
}

export const ReplyPreview = React.memo(function ReplyPreview({
  replyTo,
  render,
  onRemove,
}: ReplyPreviewProps) {
  const { field, replyId, labels, locked } = useComposerContext();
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
      <div id={replyId} role="status" className={chatInput('quote')}>
        {render
          ? render({ replyTo: visibleQuote(replyTo), defaultNode })
          : defaultNode}
      </div>
      <RemoveButton
        label={labels.cancelReply}
        disabled={locked}
        onRemove={
          onRemove &&
          (() => {
            field.current?.focus({ preventScroll: true });
            onRemove();
          })
        }
      />
    </div>
  );
});
