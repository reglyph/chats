import * as React from 'react';
import {
  MessageBody,
  MessageMeta,
  MessageSender,
  MessageTime,
} from './MessageParts.js';
import { message } from './message/message.js';
import type { MessageProps } from './types/common.js';

const MessageRoot = React.forwardRef<HTMLDivElement, MessageProps>(
  ({ type, className, ...rest }, ref) => (
    <div {...rest} className={message({ type }, className)} ref={ref} />
  ),
);

MessageRoot.displayName = 'Message';

export const Message = Object.assign(MessageRoot, {
  Sender: MessageSender,
  Body: MessageBody,
  Meta: MessageMeta,
  Time: MessageTime,
});
