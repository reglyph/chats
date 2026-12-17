import * as React from 'react';
import { chatSidebar } from './chat-sidebar/chat-sidebar.js';
import type { ChatSidebarProps } from './types/common.js';

export const ChatSidebar = React.forwardRef<HTMLElement, ChatSidebarProps>(
  ({ className, ...rest }, ref) => (
    <aside
      {...rest}
      aria-label={
        rest['aria-label'] ?? (rest['aria-labelledby'] ? undefined : 'Inbox')
      }
      ref={ref}
      className={chatSidebar(null, className)}
    />
  ),
);

ChatSidebar.displayName = 'ChatSidebar';
