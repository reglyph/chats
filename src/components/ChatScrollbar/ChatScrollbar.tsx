import * as React from 'react';
import { ScrollOverlay } from './ScrollOverlay.js';
import { chatScrollbar } from './chat-scrollbar/chat-scrollbar.js';
import type { ChatScrollbarProps } from './types/common.js';

export const ChatScrollbar = React.forwardRef<
  HTMLDivElement,
  ChatScrollbarProps
>(
  (
    { className, withScrollbar, children, dangerouslySetInnerHTML, ...rest },
    ref,
  ) => (
    <div
      role="region"
      tabIndex={0}
      {...rest}
      aria-label={
        rest['aria-label'] ?? (rest['aria-labelledby'] ? undefined : 'Messages')
      }
      ref={ref}
      className={chatScrollbar(null, className)}
    >
      <ScrollOverlay enabled={withScrollbar} />
      {dangerouslySetInnerHTML ? (
        <div dangerouslySetInnerHTML={dangerouslySetInnerHTML} />
      ) : (
        children
      )}
    </div>
  ),
);

ChatScrollbar.displayName = 'ChatScrollbar';
