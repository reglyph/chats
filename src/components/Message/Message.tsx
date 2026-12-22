import * as React from 'react';
import { MessageSender } from '../MessageSender/index.js';
import { MessageBody } from '../MessageBody/index.js';
import { MessageMeta } from '../MessageMeta/index.js';
import { MessageTime } from '../MessageTime/index.js';
import { message } from '../../shared/bem/blocks/message.js';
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
