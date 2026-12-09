import * as React from 'react';
import { messageGroup } from './message-group/message-group.js';
import type { MessageGroupProps } from './types/common.js';

export const MessageGroup = React.forwardRef<HTMLDivElement, MessageGroupProps>(
  ({ type = 'incoming', avatar, children, className, ...rest }, ref) => (
    <div
      role="group"
      {...rest}
      ref={ref}
      className={messageGroup({ type }, className)}
    >
      {avatar != null && avatar !== false && (
        <div className={messageGroup('avatar')}>{avatar}</div>
      )}
      <div className={messageGroup('messages')}>{children}</div>
    </div>
  ),
);

MessageGroup.displayName = 'MessageGroup';
