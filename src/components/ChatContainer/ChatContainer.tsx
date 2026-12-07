import * as React from 'react';
import { chatContainer } from './chat-container/chat-container.js';
import type { ChatContainerProps } from './types/common.js';

export const ChatContainer = React.forwardRef<HTMLElement, ChatContainerProps>(
  ({ theme = 'light', className, ...rest }, ref) => (
    <section
      {...rest}
      ref={ref}
      data-rg-theme={theme}
      className={chatContainer(null, className)}
    />
  ),
);

ChatContainer.displayName = 'ChatContainer';
