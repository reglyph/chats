import * as React from 'react';
import type { MessageMetaProps } from './types/common.js';
import { message } from '../../shared/bem/blocks/message.js';

export const MessageMeta = React.forwardRef<HTMLDivElement, MessageMetaProps>(
  ({ className, ...rest }, ref) => (
    <div {...rest} className={message('meta', className)} ref={ref} />
  ),
);

MessageMeta.displayName = 'Message.Meta';
