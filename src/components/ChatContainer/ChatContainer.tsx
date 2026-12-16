import * as React from 'react';
import { chatContainer } from './chat-container/chat-container.js';
import type { ChatContainerProps } from './types/common.js';

export const ChatContainer = React.forwardRef<HTMLElement, ChatContainerProps>(
  ({ theme = 'light', accent, className, ...rest }, ref) => (
    <section
      {...rest}
      aria-label={
        rest['aria-label'] ?? (rest['aria-labelledby'] ? undefined : 'Chat')
      }
      ref={ref}
      data-rg-theme={theme}
      data-rg-accent={accent}
      className={chatContainer(null, className)}
    />
  ),
);

ChatContainer.displayName = 'ChatContainer';
