import * as React from 'react';
import { messageList } from './message-list/message-list.js';
import { ChatScrollbar } from '../ChatScrollbar/index.js';
import { Separator } from '../Separator/index.js';
import { MessageGroup } from '../MessageGroup/index.js';
import { Avatar } from '../Avatar/index.js';
import { Message } from '../Message/index.js';
import { Loader } from '../Loader/index.js';
import { groupMessages } from './groups.js';
import { useViewport } from './useViewport.js';
import type {
  ChatMessage,
  MessageListLabels,
  MessageListProps,
} from './types/common.js';

const defaults: MessageListLabels = {
  sending: 'Sending',
  sent: 'Sent',
  delivered: 'Delivered',
  seen: 'Seen',
  failed: 'Send failed',
  unknown: 'Confirmation pending',
  retry: 'Retry',
  check: 'Check history',
  loading: 'Loading messages',
  empty: 'No messages yet',
  older: 'Load older messages',
  loadingOlder: 'Loading older messages',
  jump: 'New messages',
};

// Preserve the supplied wall time across server and browser time zones.
const clockTime = (iso: string) => iso.slice(11, 16);
const calendarDay = (iso: string) => iso.slice(0, 10);

function timeline(
  props: MessageListProps,
  previous?: {
    messages: readonly ChatMessage[];
    groups: ReturnType<typeof groupMessages>;
    loading?: boolean;
  },
) {
  const { messages, dayKey = calendarDay } = props;
  const known = new Set(previous?.messages.map((row) => row.id));
  const start = known.size ? messages.findIndex((row) => known.has(row.id)) : 0;
  const added =
    !previous || previous.loading || start < 0
      ? []
      : messages.slice(start).filter((row) => !known.has(row.id));
  return {
    messages,
    dayKey,
    groups: groupMessages(messages, dayKey, previous?.groups),
    loading: props.loading,
    incoming: added.filter((row) => row.type === 'incoming'),
    sent: added.some((row) => row.type === 'outgoing'),
  };
}

export const MessageList = React.forwardRef<HTMLDivElement, MessageListProps>(
  (props, ref) => {
    const {
      messages,
      className,
      onScroll,
      onAtEndChange,
      dayKey = calendarDay,
      formatDay,
      renderBody,
      renderMessage,
      renderMeta,
      renderState,
      renderAvatar,
      formatTime = clockTime,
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
      ...rest
    } = props;
    const labels = { ...defaults, ...overrides };
    const [history, setHistory] = React.useState(() => timeline(props));
    const { viewport, content, handleScroll, jump, unread } = useViewport(
      {
        messages,
        onScroll,
        onAtEndChange,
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
      history.loading !== loading
    ) {
      setHistory(timeline(props, history));
      return null;
    }

    function row(message: ChatMessage, first: boolean) {
      const { id, type, author, text, createdAt, delivery } = message;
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
          <Message.Body>
            {renderBody ? renderBody({ message, defaultNode: text }) : text}
          </Message.Body>
          {meta != null && meta !== false && (
            <Message.Meta>{meta}</Message.Meta>
          )}
          {delivery === 'failed' && message.retryable !== false && onRetry && (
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
        <div key={id} className={messageList('row')} data-message-id={id}>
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
        {unread && (
          <div className={messageList('shortcut')}>
            <button type="button" onClick={jump}>
              {labels.jump}
            </button>
          </div>
        )}
        <div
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
            <span key={message.id}>{message.text}</span>
          ))}
        </div>
      </>
    );
  },
);

MessageList.displayName = 'MessageList';
