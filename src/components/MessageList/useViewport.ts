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
  const position = React.useRef({ top: 0, range: 0 });
  const [unread, setUnread] = React.useState(!!initialAnchor?.hasNewMessages);
  const handlers = React.useRef({ onAtEndChange, onAnchorChange });
  useLayout(() => {
    handlers.current = { onAtEndChange, onAnchorChange };
  }, [onAtEndChange, onAnchorChange]);

  const remember = React.useCallback((node: HTMLElement) => {
    const range = node.scrollHeight - node.clientHeight;
    position.current = { top: node.scrollTop, range };
    const distance = range - node.scrollTop;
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

  // WebKit can clamp scrollTop while a placeholder is replaced by a photo.
  // A move within the same range, or all the way to the top, is a scroll.
  function pendingScroll(node: HTMLElement) {
    return (
      node.scrollTop !== position.current.top &&
      (node.scrollTop <= 0 ||
        node.scrollHeight - node.clientHeight === position.current.range)
    );
  }

  const restore = React.useCallback(
    (forceEnd = false) => {
      const node = viewport.current;
      if (!node) return;
      const reopening = collapsed.current;
      collapsed.current = !node.clientHeight;
      if (collapsed.current || (loading && anchor.current)) return;
      // A render or resize can run before the browser delivers the scroll.
      if (!forceEnd && !reopening && pendingScroll(node)) return;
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
    },
    [remember, loading],
  );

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
    // Downloaded images can replace several short placeholders in the same
    // message. Restore on those commits too, before the next scroll event.
    if (
      changes.sent ||
      changes.incoming.length ||
      !follow.current ||
      atEnd.current
    )
      restore(changes.sent);
  }, [changes, restore]);

  useLayout(() => {
    if (typeof ResizeObserver === 'undefined') return;
    restore();
    const observer = new ResizeObserver(() => restore());
    observer.observe(viewport.current!);
    observer.observe(content.current!);
    return () => observer.disconnect();
  }, [restore]);

  function handleScroll(event: React.UIEvent<HTMLDivElement>) {
    onScroll?.(event);
    if (event.defaultPrevented || !event.currentTarget.clientHeight) return;
    // Firefox can restore the old scroll offset before the first resize
    // notification after reopening. Keep the saved anchor or end position.
    const node = event.currentTarget;
    // A queued scroll can arrive after an album grows but before ResizeObserver.
    if (
      collapsed.current ||
      (atEnd.current &&
        !pendingScroll(node) &&
        node.scrollHeight - node.clientHeight - node.scrollTop > 1)
    ) {
      restore();
      return;
    }
    remember(node);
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
    restore(true);
    viewport.current?.focus({ preventScroll: true });
  }
  return { viewport, content, handleScroll, jump, unread };
}
