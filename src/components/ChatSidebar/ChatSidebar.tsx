import * as React from 'react';
import { InboxSearch, useFieldState } from '../../shared/focus/index.js';
import { navigateInbox } from '../../shared/navigation/inbox.js';
import { chatSidebar } from './chat-sidebar/chat-sidebar.js';
import type { ChatSidebarProps } from './types/common.js';

export const ChatSidebar = React.forwardRef<HTMLElement, ChatSidebarProps>(
  ({ className, onKeyDown, ...rest }, ref) => {
    const search = useFieldState<HTMLInputElement>();

    React.useEffect(() => {
      const field = search.node;
      const sidebar = field?.closest('nav');

      if (!field || !sidebar) return;

      const header = Array.from(sidebar.children).find((child) =>
        child.contains(field),
      );

      if (!header) return;

      const update = () =>
        sidebar.style.setProperty(
          '--rg-inbox-header',
          header.getBoundingClientRect().height + 'px',
        );

      update();
      const observer =
        typeof ResizeObserver !== 'undefined' && new ResizeObserver(update);

      if (observer) observer.observe(header);

      return () => {
        if (observer) observer.disconnect();

        sidebar.style.removeProperty('--rg-inbox-header');
      };
    }, [search.node]);

    return (
      <InboxSearch.Provider value={search}>
        <nav
          data-rg-sidebar=""
          {...rest}
          data-rg-searchable={search.node ? '' : undefined}
          onKeyDown={(event) => {
            onKeyDown?.(event);

            if (!event.defaultPrevented && search.node)
              navigateInbox(event, search.node);
          }}
          aria-label={
            rest['aria-label'] ??
            (rest['aria-labelledby'] ? undefined : 'Inbox')
          }
          ref={ref}
          className={chatSidebar(null, className)}
        />
      </InboxSearch.Provider>
    );
  },
);

ChatSidebar.displayName = 'ChatSidebar';
