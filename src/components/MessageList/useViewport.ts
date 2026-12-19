import * as React from 'react';
import type { MessageAnchor, MessageListProps } from './types/common.js';

const useLayout =
  typeof document === 'undefined' ? React.useEffect : React.useLayoutEffect;

function offset(viewport: HTMLElement, row: HTMLElement) {
  return row.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
}

function firstVisible(viewport: HTMLElement): MessageAnchor | undefined {
  const top = viewport.getBoundingClientRect().top;
  const rows = viewport.querySelectorAll<HTMLElement>('[data-message-id]');
  for (const row of rows) {
    const rect = row.getBoundingClientRect();
    if (rect.bottom > top)
      return { id: row.dataset.messageId!, offset: rect.top - top };
  }
  return undefined;
}

export function useViewport(
  {
    onScroll,
    onAtEndChange,
    initialAnchor,
    onAnchorChange,
    loading,
    hasOlder,
    onLoadOlder,
    loadingOlder,
    olderError,
  }: MessageListProps,
  changes: { incoming: readonly unknown[]; sent: boolean },
) {
  const viewport = React.useRef<HTMLDivElement>(null);
  const content = React.useRef<HTMLDivElement>(null);
  const anchor = React.useRef(initialAnchor);
  const last = React.useRef(changes);
  const follow = React.useRef(!initialAnchor);
  const collapsed = React.useRef(false);
  const atEnd = React.useRef<boolean | undefined>(undefined);
  const [unread, setUnread] = React.useState(!!initialAnchor?.hasNewMessages);
  const handlers = React.useRef({ onAtEndChange, onAnchorChange });
  useLayout(() => {
    handlers.current = { onAtEndChange, onAnchorChange };
  }, [onAtEndChange, onAnchorChange]);

  const remember = React.useCallback((node: HTMLElement) => {
    const distance = node.scrollHeight - node.clientHeight - node.scrollTop;
    follow.current = distance <= 48;
    const visible = distance <= 1;
    const previous = anchor.current;
    const keepShortcut = previous?.hasNewMessages && !visible;
    const next =
      follow.current && !keepShortcut ? undefined : firstVisible(node);
    if (next && keepShortcut) next.hasNewMessages = true;
    anchor.current = next;
    if (previous?.id !== next?.id || previous?.offset !== next?.offset)
      handlers.current.onAnchorChange?.(next);
    if (visible !== atEnd.current) {
      atEnd.current = visible;
      handlers.current.onAtEndChange?.(visible);
    }
    if (visible) setUnread(false);
  }, []);

  const restore = React.useCallback(() => {
    const node = viewport.current;
    if (!node) return;
    collapsed.current = !node.clientHeight;
    if (collapsed.current || (loading && anchor.current)) return;
    if (follow.current) node.scrollTop = node.scrollHeight;
    else if (anchor.current) {
      const { id, offset: previous } = anchor.current;
      const row = Array.from(
        node.querySelectorAll<HTMLElement>('[data-message-id]'),
      ).find((item) => item.dataset.messageId === id);
      if (row) {
        const delta = offset(node, row) - previous;
        if (Math.abs(delta) >= 0.5) node.scrollTop += delta;
      } else node.scrollTop = node.scrollHeight;
    }
    remember(node);
  }, [remember, loading]);

  useLayout(() => {
    if (changes !== last.current) {
      if (changes.sent) follow.current = true;
      else if (changes.incoming.length && !follow.current) {
        setUnread(true);
        const saved = anchor.current;
        if (saved && !saved.hasNewMessages) {
          anchor.current = { ...saved, hasNewMessages: true };
          handlers.current.onAnchorChange?.(anchor.current);
        }
      }
      last.current = changes;
    }
    if (changes.sent || changes.incoming.length || !follow.current) restore();
  }, [changes, restore]);

  useLayout(() => {
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(restore);
    observer.observe(viewport.current!);
    observer.observe(content.current!);
    return () => observer.disconnect();
  }, [restore]);

  function handleScroll(event: React.UIEvent<HTMLDivElement>) {
    onScroll?.(event);
    if (event.defaultPrevented || !event.currentTarget.clientHeight) return;
    // Firefox can restore the old scroll offset before the first resize
    // notification after reopening. Keep the saved anchor or end position.
    if (collapsed.current) {
      restore();
      return;
    }
    remember(event.currentTarget);
    if (
      event.currentTarget.scrollTop <= 0 &&
      hasOlder &&
      !loadingOlder &&
      !olderError
    )
      onLoadOlder?.();
  }

  function jump() {
    follow.current = true;
    restore();
    viewport.current?.focus({ preventScroll: true });
  }
  return { viewport, content, handleScroll, jump, unread };
}
