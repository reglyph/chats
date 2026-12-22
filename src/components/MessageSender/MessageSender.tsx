import * as React from 'react';
import type { MessageSenderProps } from './types/common.js';
import { message } from '../../shared/bem/blocks/message.js';

export const MessageSender = React.forwardRef<
  HTMLSpanElement,
  MessageSenderProps
>(({ name, className, ...rest }, ref) => (
  <span dir="auto" {...rest} className={message('sender', className)} ref={ref}>
    {name}
  </span>
));

MessageSender.displayName = 'Message.Sender';
