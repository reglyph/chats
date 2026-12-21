import * as React from 'react';
import { messageList } from './message-list/message-list.js';
import type { MessageAnchor, MessageListProps } from './types/common.js';

const useLayout =
  typeof document === 'undefined' ? React.useEffect : React.useLayoutEffect;

function offset(viewport: HTMLElement, row: HTMLElement) {
  return row.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
}

// A live collection tracks prepends, page swaps and deletions. The normal
// scroll path measures one row, a large jump uses chronological order.
function rowIndex(viewport: HTMLElement) {
  const rows = viewport.getElementsByClassName(
    messageList('row'),
  ) as HTMLCollectionOf<HTMLElement>;
  let last = 0;
  let saved: HTMLElement | undefined;
  function find(id: string) {
    if (saved?.dataset.messageId === id && viewport.contains(saved))
      return saved;
    // Initial restoration or a replaced subtree. Never interpolate a host id
    // into a selector.
    const count = rows.length;
    for (let i = 0; i < count; i++) {
      if (rows[i].dataset.messageId === id) {
        last = i;
        saved = rows[i];
        return saved;
      }
    }
    return undefined;
  }
  function firstVisible(virtual: boolean): MessageAnchor | undefined {
    const { top, bottom } = viewport.getBoundingClientRect();
    saved = rows[last];
    const current = saved?.getBoundingClientRect();
    if (current && current.top <= top && current.bottom > top) {
      return { id: saved.dataset.messageId!, offset: current.top - top };
    }
    let low = 0;
    let high = rows.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (rows[middle].getBoundingClientRect().bottom > top) high = middle;
      else low = middle + 1;
    }
    if (!rows[low]) return;
    last = low;
    saved = rows[low];
    const rect = saved.getBoundingClientRect();
    // A scrollbar jump may land in a page whose observer has not fired yet.
    if (virtual && rect.top >= bottom) return;
    return { id: saved.dataset.messageId!, offset: rect.top - top };
  }
  return { find, firstVisible };
}

export function useViewport(
  {
    onScroll,
    virtualize = false,
    onAtEndChange,
    initialAnchor,
    onAnchorChange,
    loading,
    hasOlder,
    onLoadOlder,
    loadingOlder,
    olderError,
  }: MessageListProps,
  changes: {
    incoming: readonly unknown[];
    sent: boolean;
    ids: ReadonlySet<string>;
  },
) {
  const viewport = React.useRef<HTMLDivElement>(null);
  const content = React.useRef<HTMLDivElement>(null);
  const index = React.useRef<ReturnType<typeof rowIndex> | undefined>(
    undefined,
  );
  const anchor = React.useRef(initialAnchor);
  const [pinnedId, setPinnedId] = React.useState(initialAnchor?.id);
  const last = React.useRef(changes);
  const follow = React.useRef(!initialAnchor);
  const collapsed = React.useRef(false);
  const atEnd = React.useRef<boolean | undefined>(undefined);
  const position = React.useRef({ top: 0, range: 0 });
  const [unread, setUnread] = React.useState(!!initialAnchor?.hasNewMessages);
  const [scrollable, setScrollable] = React.useState(false);
  const handlers = React.useRef({ onAtEndChange, onAnchorChange });
  useLayout(() => {
    handlers.current = { onAtEndChange, onAnchorChange };
  }, [onAtEndChange, onAnchorChange]);

  const remember = React.useCallback(
    (node: HTMLElement) => {
      const range = node.scrollHeight - node.clientHeight;
      setScrollable(range > 1);
      position.current = { top: node.scrollTop, range };
      const distance = range - node.scrollTop;
      follow.current = distance <= 48;
      const visible = distance <= 1;
      const previous = anchor.current;
      const keepShortcut = previous?.hasNewMessages && !visible;
      const next =
        follow.current && !keepShortcut
          ? undefined
          : (index.current ??= rowIndex(node)).firstVisible(virtualize);
      if (next && keepShortcut) next.hasNewMessages = true;
      anchor.current = next;
      if (previous?.id !== next?.id || previous?.offset !== next?.offset)
        handlers.current.onAnchorChange?.(next);
      if (visible !== atEnd.current) {
        atEnd.current = visible;
        handlers.current.onAtEndChange?.(visible);
      }
      if (visible) setUnread(false);
    },
    [virtualize],
  );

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
        const row = (index.current ??= rowIndex(node)).find(id);
        if (row) {
          const delta = offset(node, row) - previous;
          if (Math.abs(delta) >= 0.5) node.scrollTop += delta;
        } else if (virtualize && pinnedId !== id && last.current.ids.has(id)) {
          // Changing page boundaries can replace the active row with a spacer.
          // Mount its new page before measuring, without publishing a false end.
          setPinnedId(id);
          return;
        } else node.scrollTop = node.scrollHeight;
      }
      remember(node);
    },
    [remember, loading, virtualize, pinnedId],
  );

  useLayout(() => {
    if (changes !== last.current) {
      const node = viewport.current;
      // An append can change the range before the browser delivers a user's
      // upward scroll. Distinguish it from clamping during a media resize.
      if (
        changes.incoming.length &&
        node?.clientHeight &&
        !collapsed.current &&
        follow.current &&
        node.scrollTop < position.current.top &&
        position.current.range - node.scrollTop > 48
      )
        remember(node);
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
  }, [changes, restore, remember]);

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
  return {
    viewport,
    content,
    handleScroll,
    jump,
    scrollable,
    unread,
    pinnedId,
    pageChanged: restore,
  };
}
