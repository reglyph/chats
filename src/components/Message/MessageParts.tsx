import * as React from 'react';
import { useChatSettings } from '../ChatContainer/settings.js';
import { message } from './message/message.js';
import type {
  MessageBodyProps,
  MessageMetaProps,
  MessageSenderProps,
  MessageTimeProps,
} from './types/common.js';

export const MessageSender = React.forwardRef<
  HTMLSpanElement,
  MessageSenderProps
>(({ name, className, ...rest }, ref) => (
  <span dir="auto" {...rest} className={message('sender', className)} ref={ref}>
    {name}
  </span>
));

MessageSender.displayName = 'Message.Sender';

export const MessageBody = React.forwardRef<HTMLDivElement, MessageBodyProps>(
  ({ className, ...rest }, ref) => (
    <div
      dir="auto"
      {...rest}
      className={message('body', className)}
      ref={ref}
    />
  ),
);

MessageBody.displayName = 'Message.Body';

export const MessageMeta = React.forwardRef<HTMLDivElement, MessageMetaProps>(
  ({ className, ...rest }, ref) => (
    <div {...rest} className={message('meta', className)} ref={ref} />
  ),
);

MessageMeta.displayName = 'Message.Meta';

export const MessageTime = React.forwardRef<HTMLTimeElement, MessageTimeProps>(
  ({ className, dateTime, children, title, ...rest }, ref) => {
    const { clock } = useChatSettings();
    return (
      <time
        {...rest}
        dateTime={dateTime}
        title={title ?? clock.tooltip(dateTime)}
        className={message('time', className)}
        ref={ref}
      >
        {children === undefined ? clock.time(dateTime) : children}
      </time>
    );
  },
);

MessageTime.displayName = 'Message.Time';
