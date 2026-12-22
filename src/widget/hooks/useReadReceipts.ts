import { useEffect, type RefObject } from 'react';
import type { ChatClient, Conversation } from '../../client/index.js';
import { visible } from './usePolling.js';

export function useReadReceipts(
  client: ChatClient,
  state: Conversation,
  list: RefObject<HTMLDivElement>,
  atEnd: boolean,
  connected: boolean,
) {
  const { readError, rows } = state;
  useEffect(() => {
    if (!connected || !atEnd || readError || !state.unreadCount || !rows.length)
      return;
    const latest = list.current?.querySelector(
      '[data-message-id="' +
        CSS.escape(rows[rows.length - 1].message.id) +
        '"]',
    );
    if (!latest) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && visible() && list.current?.contains(latest))
        void client.markRead();
    });
    observer.observe(latest);
    return () => observer.disconnect();
  }, [client, list, rows, atEnd, connected, readError, state.unreadCount]);
}
