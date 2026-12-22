import * as React from 'react';
import type { MessageBodyProps } from './types/common.js';
import { message } from '../../shared/bem/blocks/message.js';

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
