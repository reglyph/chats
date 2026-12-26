import * as React from 'react';
import { BodyRenderer } from '../../contexts/BodyRendererContext.js';
import { messageList } from '../../message-list/message-list.js';
import { Message } from '../../../Message/index.js';
import { MessageAttachments } from '../MessageAttachments/MessageAttachments.js';
import { QuotePreview } from '../QuotePreview/QuotePreview.js';
import { excerpt } from '../../../../shared/quotes/excerpt.js';
import { ReplyButton } from '../ReplyButton/ReplyButton.js';
import { ReplyActions, replyable } from '../../hooks/useReplies.js';
import { message as bubble } from '../../../../shared/bem/blocks/message.js';

import type {
  ChatMessage,
  MessageListLabels,
  MessageListProps,
} from '../../types/common.js';

export type Renderers = Pick<
  MessageListProps,
  | 'renderReplyButton'
  | 'renderAttachment'
  | 'renderQuote'
  | 'renderMessage'
  | 'renderMeta'
  | 'renderAvatar'
  | 'formatTime'
  | 'formatFileSize'
  | 'onRetry'
  | 'onCheckHistory'
  | 'canReply'
  | 'onOpenQuote'
> & {
  labels: Required<MessageListLabels>;
  formatTime: NonNullable<MessageListProps['formatTime']>;
  formatFileSize: NonNullable<MessageListProps['formatFileSize']>;
};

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
    renderReplyButton,
    renderAttachment,
    renderQuote,
    renderMessage,
    renderMeta,
    formatTime,
    formatFileSize,
    onRetry,
    onCheckHistory,
    canReply,
    onOpenQuote,
  } = options;
  function quotePreview(message: ChatMessage) {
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

  function replyButton(actions: ReplyActions | null) {
    if (!actions || !replyable(message) || canReply?.(message) === false)
      return null;

    const files = message.text.trim() ? '' : excerpt('', message);
    const contextId = bodyId + '-context';
    const buttonProps = {
      'type': 'button' as const,
      'data-rg-reply': '',
      'disabled': actions.disabled,
      'tabIndex': actions.skipReplies ? -1 : undefined,
      'className': bubble('reply'),
      'title': labels.reply,
      'aria-label': labels.reply,
      'aria-describedby':
        files || message.text.trim() ? `${contextId} ${bodyId}` : contextId,
      'onClick': (event: React.MouseEvent<HTMLButtonElement>) =>
        actions.onReply(message, event),
    };
    const defaultNode = <ReplyButton {...buttonProps} />;
    const button = renderReplyButton
      ? renderReplyButton({ message, buttonProps, defaultNode })
      : defaultNode;
    if (!button) return button;
    return (
      <>
        <span id={contextId} hidden>
          {author?.name || (type === 'outgoing' ? labels.you : '')}{' '}
          {typeof formatted === 'string' || typeof formatted === 'number'
            ? formatted
            : createdAt}
        </span>
        {files && (
          <span id={bodyId} hidden>
            {files}
          </span>
        )}
        {button}
      </>
    );
  }

  const { id, type, author, text, createdAt, delivery } = message;
  const canRetry =
    (delivery === 'failed' && message.retryable !== false) ||
    (delivery === 'unknown' && message.retryable === true);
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
      {quotePreview(message)}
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
      <ReplyActions.Consumer>
        {(actions) => {
          const reply = replyButton(actions);
          if ((meta == null || meta === false) && !reply) return null;
          return (
            <Message.Meta>
              {meta}
              {reply}
            </Message.Meta>
          );
        }}
      </ReplyActions.Consumer>
      {canRetry && onRetry && (
        <button
          type="button"
          className={messageList('action')}
          onClick={() => onRetry(id)}
        >
          {labels.retry}
        </button>
      )}
      {delivery === 'unknown' && onCheckHistory && (
        <button
          type="button"
          className={messageList('action')}
          onClick={() => onCheckHistory(id)}
        >
          {labels.check}
        </button>
      )}
    </Message>
  );

  return renderMessage ? renderMessage({ message, defaultNode }) : defaultNode;
});
