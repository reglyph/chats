import * as React from 'react';
import { useChatSettings } from '../ChatProvider/index.js';
import type { MessageTimeProps } from './types/common.js';
import { message } from '../../shared/bem/blocks/message.js';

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
