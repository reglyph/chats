import * as React from 'react';
import { messageList } from './message-list/message-list.js';
import { Message } from '../Message/index.js';
import type { ChatMessage, MessageListProps } from './types/common.js';

// Preserve the supplied wall time across server and browser time zones.
function clockTime(createdAt: string) {
  return createdAt.slice(11, 16);
}

function renderRow(
  message: ChatMessage,
  {
    formatTime = clockTime,
    renderBody,
    renderMeta,
    renderMessage,
  }: Pick<
    MessageListProps,
    'formatTime' | 'renderBody' | 'renderMeta' | 'renderMessage'
  >,
) {
  const { type, author, text, createdAt } = message;
  const time = type !== 'system' && (
    <Message.Time dateTime={createdAt}>{formatTime(createdAt)}</Message.Time>
  );
  const meta = renderMeta ? renderMeta({ message, defaultNode: time }) : time;
  const defaultNode = (
    <Message type={type}>
      {author && <Message.Sender name={author.name} />}
      <Message.Body>
        {renderBody ? renderBody({ message, defaultNode: text }) : text}
      </Message.Body>
      {meta != null && meta !== false && <Message.Meta>{meta}</Message.Meta>}
    </Message>
  );

  return renderMessage ? renderMessage({ message, defaultNode }) : defaultNode;
}

export const MessageList = React.forwardRef<HTMLDivElement, MessageListProps>(
  (props, ref) => {
    const {
      messages,
      className,
      onScroll,
      renderBody,
      renderMessage,
      renderMeta,
      formatTime,
      ...rest
    } = props;
    const renderers = { formatTime, renderBody, renderMeta, renderMessage };
    const viewport = React.useRef<HTMLDivElement>(null);
    const followEnd = React.useRef(true);
    const last = messages[messages.length - 1];

    React.useImperativeHandle(ref, () => viewport.current!, []);
    React.useEffect(() => {
      const node = viewport.current;
      if (node && (followEnd.current || last?.type === 'outgoing')) {
        node.scrollTop = node.scrollHeight;
        followEnd.current = true;
      }
    }, [last?.id, last?.type]);

    return (
      <div
        role="log"
        aria-label="Messages"
        aria-relevant="additions"
        tabIndex={0}
        {...rest}
        ref={viewport}
        className={messageList({}, className)}
        onScroll={(event) => {
          onScroll?.(event);
          const { scrollHeight, clientHeight, scrollTop } = event.currentTarget;
          followEnd.current = scrollHeight - clientHeight - scrollTop <= 48;
        }}
      >
        {messages.map((message, index) => (
          <div
            key={message.id}
            className={messageList('row', {
              separated: index > 0 && messages[index - 1].type !== message.type,
            })}
          >
            {renderRow(message, renderers)}
          </div>
        ))}
      </div>
    );
  },
);

MessageList.displayName = 'MessageList';
