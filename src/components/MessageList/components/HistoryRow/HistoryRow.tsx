import * as React from 'react';
import { BodyRenderer } from '../../contexts/BodyRendererContext.js';
import { Message } from '../../../Message/index.js';
import { MessageAttachments } from '../MessageAttachments/MessageAttachments.js';
import { QuotePreview } from '../QuotePreview/QuotePreview.js';
import { replyable } from '../../hooks/useReplies.js';
import type { ChatMessage } from '../../types/common.js';
import type { Renderers } from '../../types/renderers.js';
import { HistoryMeta } from './HistoryMeta.js';
import { DeliveryActions } from './DeliveryActions.js';

interface RowProps {
  message: ChatMessage;
  first: boolean;
  options: Renderers;
}

export const HistoryRow = React.memo(function HistoryRow({
  message,
  first,
  options,
}: RowProps) {
  const bodyId = React.useId();
  const {
    labels,
    renderAttachment,
    renderQuote,
    renderMessage,
    renderMeta,
    formatTime,
    formatFileSize,
    onOpenQuote,
  } = options;
  const { type, author, text, createdAt, delivery } = message;

  function quotePreview() {
    const quote = message.replyTo;

    if (!quote) return null;

    const defaultNode = (
      <QuotePreview
        quote={quote}
        onOpen={onOpenQuote}
        openLabel={labels.openQuote}
        unavailable={labels.quoteUnavailable}
      />
    );

    return renderQuote
      ? renderQuote({ message, quote, defaultNode })
      : defaultNode;
  }

  const formatted = type !== 'system' && formatTime(createdAt);
  const time = type !== 'system' && (
    <Message.Time dateTime={createdAt}>{formatted}</Message.Time>
  );
  const defaultMeta = delivery ? (
    <>
      {time}
      <span>{labels[delivery]}</span>
    </>
  ) : (
    time
  );
  const meta = renderMeta
    ? renderMeta({ message, defaultNode: defaultMeta })
    : defaultMeta;
  const defaultNode = (
    <Message type={type} part="message">
      {first && author && <Message.Sender name={author.name} />}
      {quotePreview()}
      {(message.attachment || !!message.attachments?.length) && (
        <MessageAttachments
          message={message}
          labels={labels}
          formatFileSize={formatFileSize}
          render={renderAttachment}
        />
      )}
      <Message.Body id={text.trim() && replyable(message) ? bodyId : undefined}>
        {message.unavailable ? (
          labels.messageUnavailable
        ) : (
          <BodyRenderer.Consumer>
            {(render) =>
              render ? render({ message, defaultNode: text }) : text
            }
          </BodyRenderer.Consumer>
        )}
      </Message.Body>
      <HistoryMeta
        message={message}
        options={options}
        bodyId={bodyId}
        formatted={formatted}
      >
        {meta}
      </HistoryMeta>
      {(delivery === 'failed' || delivery === 'unknown') && (
        <DeliveryActions message={message} options={options} />
      )}
    </Message>
  );

  return renderMessage ? renderMessage({ message, defaultNode }) : defaultNode;
});
