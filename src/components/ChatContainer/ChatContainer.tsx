import * as React from 'react';
import { Replies, useReplyScope } from '../../shared/quotes/replies.js';
import { navigateHistory } from './utils/historyKeys.js';
import {
  ChatAppearance,
  ScrollbarEnabled,
} from '../../shared/appearance/index.js';
import { ChatProvider } from '../ChatProvider/index.js';
import { chatContainer } from './chat-container/chat-container.js';
import type { ChatContainerProps } from './types/common.js';

const Panel = React.forwardRef<HTMLElement, ChatContainerProps>(
  (
    {
      theme,
      accent,
      withScrollbar,
      locale,
      timeZone,
      dateSeparators,
      messageAnimation,
      height,
      style,
      className,
      onKeyDown,
      ...rest
    },
    ref,
  ) => {
    const preset = React.useContext(ChatAppearance);
    const inherited = React.useContext(ScrollbarEnabled);
    const replies = useReplyScope();
    const composer = replies.target?.keyboard;

    return (
      <ChatProvider
        locale={locale}
        timeZone={timeZone}
        dateSeparators={dateSeparators}
        messageAnimation={messageAnimation}
      >
        <ScrollbarEnabled.Provider value={withScrollbar ?? inherited}>
          <Replies.Provider value={replies}>
            <section
              data-rg-chat=""
              {...rest}
              style={height === undefined ? style : { ...style, height }}
              onKeyDown={(event) => {
                onKeyDown?.(event);

                if (!event.defaultPrevented && composer)
                  navigateHistory(event, composer);
              }}
              aria-label={
                rest['aria-label'] ??
                (rest['aria-labelledby'] ? undefined : 'Chat')
              }
              ref={ref}
              data-rg-theme={theme ?? preset.theme}
              data-rg-accent={accent ?? preset.accent}
              className={chatContainer(null, className)}
            />
          </Replies.Provider>
        </ScrollbarEnabled.Provider>
      </ChatProvider>
    );
  },
);

Panel.displayName = 'Panel';

// Scope the entire subtree, including history anchors and pending submissions.
export const ChatContainer = React.forwardRef<HTMLElement, ChatContainerProps>(
  ({ conversationId, ...props }, ref) => (
    <Panel
      key={
        conversationId === undefined
          ? undefined
          : typeof conversationId + ':' + conversationId
      }
      {...props}
      ref={ref}
    />
  ),
);

ChatContainer.displayName = 'ChatContainer';
