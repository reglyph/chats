import * as React from 'react';
import { Composer, useFieldState } from '../utils/fieldFocus.js';
import { navigateHistory } from './historyKeys.js';
import { ChatAppearance, ScrollbarEnabled } from './appearance.js';
import { ChatProvider } from './ChatProvider.js';
import { chatContainer } from './chat-container/chat-container.js';
import type { ChatContainerProps } from './types/common.js';

export const ChatContainer = React.forwardRef<HTMLElement, ChatContainerProps>(
  (
    {
      theme,
      accent,
      withScrollbar,
      locale,
      timeZone,
      dateSeparators,
      messageAnimation,
      className,
      onKeyDown,
      ...rest
    },
    ref,
  ) => {
    const preset = React.useContext(ChatAppearance);
    const inherited = React.useContext(ScrollbarEnabled);
    const composer = useFieldState<HTMLTextAreaElement>();
    return (
      <ChatProvider
        locale={locale}
        timeZone={timeZone}
        dateSeparators={dateSeparators}
        messageAnimation={messageAnimation}
      >
        <ScrollbarEnabled.Provider value={withScrollbar ?? inherited}>
          <Composer.Provider value={composer}>
            <section
              {...rest}
              onKeyDown={(event) => {
                onKeyDown?.(event);
                if (!event.defaultPrevented && composer.node)
                  navigateHistory(event, composer.node);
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
          </Composer.Provider>
        </ScrollbarEnabled.Provider>
      </ChatProvider>
    );
  },
);

ChatContainer.displayName = 'ChatContainer';
