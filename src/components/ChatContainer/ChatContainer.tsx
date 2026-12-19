import * as React from 'react';
import { ChatAppearance } from './appearance.js';
import { chatContainer } from './chat-container/chat-container.js';
import type { ChatContainerProps } from './types/common.js';

export const ChatContainer = React.forwardRef<HTMLElement, ChatContainerProps>(
  ({ theme, accent, className, ...rest }, ref) => {
    const preset = React.useContext(ChatAppearance);
    return (
      <section
        {...rest}
        aria-label={
          rest['aria-label'] ?? (rest['aria-labelledby'] ? undefined : 'Chat')
        }
        ref={ref}
        data-rg-theme={theme ?? preset.theme}
        data-rg-accent={accent ?? preset.accent}
        className={chatContainer(null, className)}
      />
    );
  },
);

ChatContainer.displayName = 'ChatContainer';
