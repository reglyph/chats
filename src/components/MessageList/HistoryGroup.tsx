import * as React from 'react';
import { BodyRenderer } from './bodyRenderer.js';
import { messageList } from './message-list/message-list.js';
import { Separator } from '../Separator/index.js';
import { MessageGroup } from '../MessageGroup/index.js';
import { Avatar } from '../Avatar/index.js';
import { Message } from '../Message/index.js';
import { MessageAttachments } from '../Message/MessageAttachments.js';
import { QuotePreview } from '../Message/QuotePreview.js';
import { ReplyButton } from '../Message/ReplyButton.js';
import { message as bubble } from '../Message/message/message.js';

import type {
  ChatMessage,
  MessageListLabels,
  MessageListProps,
} from './types/common.js';
import type { Group } from './groups.js';

type Renderers = Pick<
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
  | 'onReply'
  | 'canReply'
  | 'onOpenQuote'
> & {
  labels: Required<MessageListLabels>;
  skipReplies: boolean;
  formatTime: NonNullable<MessageListProps['formatTime']>;
  formatFileSize: NonNullable<MessageListProps['formatFileSize']>;
};

interface RowProps {
  message: ChatMessage;
  first: boolean;
  options: Renderers;
}

const RowContent = React.memo(function RowContent({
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
    onReply,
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

  function replyButton(message: ChatMessage) {
    const { id, type, delivery } = message;
    if (
      !onReply ||
      type === 'system' ||
      message.unavailable ||
      delivery === 'sending' ||
      delivery === 'failed' ||
      delivery === 'unknown' ||
      canReply?.(message) === false
    )
      return null;

    const buttonProps = {
      'type': 'button' as const,
      'data-rg-reply': '',
      'tabIndex': options.skipReplies ? -1 : undefined,
      'className': bubble('reply'),
      'title': labels.reply,
      'aria-label': labels.reply,
      'aria-describedby': message.text ? bodyId : undefined,
      'onClick': () => onReply(id),
    };
    const defaultNode = <ReplyButton {...buttonProps} />;
    return renderReplyButton
      ? renderReplyButton({ message, buttonProps, defaultNode })
      : defaultNode;
  }

  const { id, type, author, text, createdAt, delivery } = message;
  const canRetry =
    (delivery === 'failed' && message.retryable !== false) ||
    (delivery === 'unknown' && message.retryable === true);
  const reply = replyButton(message);
  const time = type !== 'system' && (
    <Message.Time dateTime={createdAt}>{formatTime(createdAt)}</Message.Time>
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
      <Message.Body id={reply && text ? bodyId : undefined}>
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
      {((meta != null && meta !== false) || reply) && (
        <Message.Meta>
          {meta}
          {reply}
        </Message.Meta>
      )}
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

interface GroupProps {
  group: Group;
  options: Renderers;
  day: React.ReactNode;
  animation: MessageListProps['messageAnimation'];
}

export const HistoryGroup = React.memo(function HistoryGroup({
  group,
  options,
  day,
  animation,
}: GroupProps) {
  const { rows } = group;
  const first = rows[0];
  const { author } = first;
  const avatar = author && (
    <Avatar decorative name={author.name} src={author.avatarUrl} size={28} />
  );
  function row(message: ChatMessage, index: number) {
    return (
      <div
        key={message.id}
        className={messageList('row')}
        data-message-id={message.id}
        data-animation={
          animation &&
          group.arrivals?.has(message.id) &&
          message.type !== 'system'
            ? animation
            : undefined
        }
        tabIndex={options.onOpenQuote ? -1 : undefined}
      >
        <RowContent message={message} first={index === 0} options={options} />
      </div>
    );
  }
  return (
    <div className={messageList('group')}>
      {day != null && <Separator>{day}</Separator>}
      {first.separatorBefore != null && (
        <Separator>{first.separatorBefore}</Separator>
      )}
      {first.type === 'system' ? (
        row(first, 0)
      ) : (
        <MessageGroup
          type={first.type}
          avatar={
            options.renderAvatar
              ? options.renderAvatar({ message: first, defaultNode: avatar })
              : avatar
          }
        >
          {rows.map(row)}
        </MessageGroup>
      )}
    </div>
  );
});
