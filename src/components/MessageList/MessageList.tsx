import * as React from 'react';
import { messageList } from './message-list/message-list.js';
import { ChatScrollbar } from '../ChatScrollbar/index.js';
import { Separator } from '../Separator/index.js';
import { MessageGroup } from '../MessageGroup/index.js';
import { Avatar } from '../Avatar/index.js';
import { Message } from '../Message/index.js';
import { AttachmentCard } from '../Message/AttachmentCard.js';
import { QuotePreview } from '../Message/QuotePreview.js';
import { visibleQuote } from '../Message/visibleQuote.js';
import { ReplyButton } from '../Message/ReplyButton.js';
import { message as bubble } from '../Message/message/message.js';
import { isSafeAttachmentUrl } from '../Message/attachmentUrl.js';
import { formatFileSize as fileSize } from '../Message/file.js';
import { Loader } from '../Loader/index.js';
import { groupMessages } from './groups.js';
import { useViewport } from './useViewport.js';
import type {
  ChatMessage,
  MessageListLabels,
  MessageListProps,
} from './types/common.js';

const defaults: Required<MessageListLabels> = {
  sending: 'Sending',
  sent: 'Sent',
  delivered: 'Delivered',
  seen: 'Seen',
  failed: 'Send failed',
  unknown: 'Confirmation pending',
  retry: 'Retry',
  check: 'Check history',
  reply: 'Reply',
  openQuote: 'Go to original message',
  quoteUnavailable: 'Original message unavailable',
  messageUnavailable: 'Message unavailable',
  openFile: 'Open',
  fileUnavailable: 'File unavailable',
  previewUnavailable: 'Image preview unavailable',
  loading: 'Loading messages',
  empty: 'No messages yet',
  older: 'Load older messages',
  loadingOlder: 'Loading older messages',
  jump: 'New messages',
};

// Preserve the supplied wall time across server and browser time zones.
const clockTime = (iso: string) => iso.slice(11, 16);
const calendarDay = (iso: string) => iso.slice(0, 10);

// Apply the same restrictions to custom renderers and live announcements.
function visibleMessage(
  row: ChatMessage,
  origins?: readonly string[],
): ChatMessage {
  if (row.unavailable) {
    const { id, createdAt, type, separatorBefore } = row;
    return {
      id,
      createdAt,
      type,
      separatorBefore,
      text: '',
      unavailable: true,
    };
  }
  const { attachment, replyTo } = row;
  if (replyTo?.state === 'unavailable')
    row = { ...row, replyTo: visibleQuote(replyTo) };
  if (attachment?.url && !isSafeAttachmentUrl(attachment.url, origins)) {
    return { ...row, attachment: { ...attachment, url: undefined } };
  }
  return row;
}

function timeline(
  props: MessageListProps,
  previous?: {
    messages: readonly ChatMessage[];
    groups: ReturnType<typeof groupMessages>;
    loading?: boolean;
  },
) {
  const { messages, dayKey = calendarDay, trustedAttachmentOrigins } = props;
  const rows = messages.map((row) =>
    visibleMessage(row, trustedAttachmentOrigins),
  );
  const known = new Set(previous?.messages.map((row) => row.id));
  const start = known.size ? messages.findIndex((row) => known.has(row.id)) : 0;
  const added =
    !previous || previous.loading || start < 0
      ? []
      : rows.slice(start).filter((row) => !known.has(row.id));
  return {
    messages,
    dayKey,
    trustedAttachmentOrigins,
    groups: groupMessages(rows, dayKey, previous?.groups),
    loading: props.loading,
    incoming: added.filter((row) => row.type === 'incoming'),
    sent: added.some((row) => row.type === 'outgoing'),
  };
}

const History = React.forwardRef<HTMLDivElement, MessageListProps>(
  (props, ref) => {
    const {
      messages,
      className,
      onScroll,
      onAtEndChange,
      initialAnchor,
      onAnchorChange,
      dayKey = calendarDay,
      formatDay,
      renderBody,
      renderReplyButton,
      renderAttachment,
      renderQuote,
      renderMessage,
      renderMeta,
      renderState,
      renderAvatar,
      formatTime = clockTime,
      formatFileSize = fileSize,
      labels: overrides,
      loading,
      error,
      onRetryLoad,
      hasOlder,
      loadingOlder,
      olderError,
      onLoadOlder,
      onRetry,
      onCheckHistory,
      onReply,
      canReply,
      onOpenQuote,
      trustedAttachmentOrigins,
      ...rest
    } = props;
    const labels = { ...defaults, ...overrides };
    const [history, setHistory] = React.useState(() => timeline(props));
    const { viewport, content, handleScroll, jump, unread } = useViewport(
      {
        messages,
        onScroll,
        onAtEndChange,
        initialAnchor,
        onAnchorChange,
        loading,
        hasOlder,
        onLoadOlder,
        loadingOlder,
        olderError,
      },
      history,
    );
    React.useImperativeHandle(ref, () => viewport.current!, [viewport]);

    // Let React retry with current groups before calling any host renderers.
    if (
      history.messages !== messages ||
      history.dayKey !== dayKey ||
      history.trustedAttachmentOrigins !== trustedAttachmentOrigins ||
      history.loading !== loading
    ) {
      setHistory(timeline(props, history));
      return null;
    }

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

    function fileCard(message: ChatMessage) {
      const { attachment } = message;
      if (!attachment) return null;
      const defaultNode = (
        <AttachmentCard
          key={attachment.url}
          file={attachment}
          size={formatFileSize(attachment.size)}
          openLabel={labels.openFile}
          unavailable={labels.fileUnavailable}
          previewUnavailable={labels.previewUnavailable}
        />
      );
      return renderAttachment
        ? renderAttachment({ message, attachment, defaultNode })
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

      const buttonProps: React.ButtonHTMLAttributes<HTMLButtonElement> = {
        'type': 'button',
        'className': bubble('reply'),
        'title': labels.reply,
        'aria-label': labels.reply,
        'onClick': () => onReply(id),
      };
      const defaultNode = <ReplyButton {...buttonProps} />;
      return renderReplyButton
        ? renderReplyButton({ message, buttonProps, defaultNode })
        : defaultNode;
    }

    function row(message: ChatMessage, first: boolean) {
      const { id, type, author, text, createdAt, delivery } = message;
      const canRetry =
        (delivery === 'failed' && message.retryable !== false) ||
        (delivery === 'unknown' && message.retryable === true);
      const reply = replyButton(message);
      const time = type !== 'system' && (
        <Message.Time dateTime={createdAt}>
          {formatTime(createdAt)}
        </Message.Time>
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
        <Message type={type}>
          {first && author && <Message.Sender name={author.name} />}
          {quotePreview(message)}
          {fileCard(message)}
          <Message.Body>
            {message.unavailable
              ? labels.messageUnavailable
              : renderBody
                ? renderBody({ message, defaultNode: text })
                : text}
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
      return (
        <div
          key={id}
          className={messageList('row')}
          data-message-id={id}
          tabIndex={onOpenQuote ? -1 : undefined}
        >
          {renderMessage
            ? renderMessage({ message, defaultNode })
            : defaultNode}
        </div>
      );
    }

    function state() {
      if (loading)
        return {
          state: 'loading',
          defaultNode: <Loader label={labels.loading} />,
        } as const;
      if (error)
        return {
          state: 'error',
          defaultNode: (
            <>
              <span role="alert">{error}</span>
              {onRetryLoad && (
                <button type="button" onClick={onRetryLoad}>
                  {labels.retry}
                </button>
              )}
            </>
          ),
        } as const;
      if (!messages.length)
        return { state: 'empty', defaultNode: labels.empty } as const;
      if (hasOlder)
        return {
          state: 'older',
          defaultNode: loadingOlder ? (
            <Loader compact label={labels.loadingOlder} />
          ) : (
            <>
              {olderError && <span role="alert">{olderError}</span>}
              {onLoadOlder && (
                <button type="button" onClick={onLoadOlder}>
                  {olderError ? labels.retry : labels.older}
                </button>
              )}
            </>
          ),
        } as const;
      return undefined;
    }
    const status = state();
    const hidden =
      rest.hidden ||
      rest['aria-hidden'] === true ||
      rest['aria-hidden'] === 'true';

    return (
      <>
        <ChatScrollbar
          role="log"
          aria-live="off"
          {...rest}
          ref={viewport}
          className={messageList({}, className)}
          onScroll={handleScroll}
        >
          <div ref={content}>
            {status && (
              <div className={messageList('state')}>
                {renderState ? renderState(status) : status.defaultNode}
              </div>
            )}
            {history.groups.map(({ key, rows, startsDay }) => {
              const first = rows[0];
              const author = first.author;
              const avatar = author && (
                <Avatar
                  decorative
                  name={author.name}
                  src={author.avatarUrl}
                  size={28}
                />
              );
              return (
                <div key={key} className={messageList('group')}>
                  {startsDay && formatDay && (
                    <Separator>{formatDay(first.createdAt)}</Separator>
                  )}
                  {first.separatorBefore != null && (
                    <Separator>{first.separatorBefore}</Separator>
                  )}
                  {first.type === 'system' ? (
                    row(first, true)
                  ) : (
                    <MessageGroup
                      type={first.type}
                      avatar={
                        renderAvatar
                          ? renderAvatar({
                              message: first,
                              defaultNode: avatar,
                            })
                          : avatar
                      }
                    >
                      {rows.map((message, index) => row(message, index === 0))}
                    </MessageGroup>
                  )}
                </div>
              );
            })}
          </div>
        </ChatScrollbar>
        {unread && !hidden && (
          <div className={messageList('shortcut')}>
            <button type="button" onClick={jump}>
              {labels.jump}
            </button>
          </div>
        )}
        <div
          hidden={hidden}
          aria-live="polite"
          aria-relevant="additions"
          style={{
            position: 'absolute',
            width: 1,
            height: 1,
            overflow: 'hidden',
            clipPath: 'inset(50%)',
          }}
        >
          {history.incoming.map((message) => (
            <span key={message.id}>
              {message.unavailable
                ? labels.messageUnavailable
                : message.text || message.attachment?.name}
            </span>
          ))}
        </div>
      </>
    );
  },
);

// Draft edits in the parent do not invalidate stable messages and renderers.
export const MessageList = React.memo(History);
MessageList.displayName = 'MessageList';
