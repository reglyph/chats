import * as React from 'react';
import { chatHeader } from './chat-header/chat-header.js';
import type { ChatHeaderProps } from './types/common.js';

export const ChatHeader = React.forwardRef<HTMLElement, ChatHeaderProps>(
  ({ heading, avatar, subtitle, actions, className, ...rest }, ref) => (
    <header {...rest} className={chatHeader(null, className)} ref={ref}>
      {avatar}
      <div className={chatHeader('identity')}>
        <div className={chatHeader('heading')}>{heading}</div>
        {subtitle != null && (
          <div className={chatHeader('subtitle')}>{subtitle}</div>
        )}
      </div>
      {actions}
    </header>
  ),
);

ChatHeader.displayName = 'ChatHeader';
