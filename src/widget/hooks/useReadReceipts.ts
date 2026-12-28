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

    let active = true;
    const observer = new IntersectionObserver((entries) => {
      // A queued notification can outlive the observed end of the thread.
      if (
        active &&
        entries[entries.length - 1]?.isIntersecting &&
        visible() &&
        client.getSnapshot().rows === rows &&
        list.current?.contains(latest)
      )
        void client.markRead();
    });

    observer.observe(latest);

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [client, list, rows, atEnd, connected, readError, state.unreadCount]);
}
