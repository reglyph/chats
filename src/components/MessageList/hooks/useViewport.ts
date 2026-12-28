import * as React from 'react';
import { useLayout } from '../../../shared/hooks/useLayout.js';
import { rowIndex, offset } from '../utils/rowIndex.js';
import type { MessageListProps } from '../types/common.js';

export function useViewport(
  {
    messages,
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
  showReplies: boolean,
) {
  const viewport = React.useRef<HTMLDivElement>(null);
  const content = React.useRef<HTMLDivElement>(null);
  const index = React.useRef<ReturnType<typeof rowIndex> | undefined>(
    undefined,
  );
  const firstId = messages[0]?.id;
  const manual = React.useRef<string | undefined>(undefined);
  const showingStart = React.useRef(false);
  const anchor = React.useRef(initialAnchor);
  const [pinnedId, setPinnedId] = React.useState(initialAnchor?.id);
  const last = React.useRef(changes);
  const follow = React.useRef(!initialAnchor);
  const collapsed = React.useRef(false);
  const atEnd = React.useRef<boolean | undefined>(undefined);
  const position = React.useRef({ top: 0, range: 0 });
  // A virtual page may still be a spacer when a new message arrives. Keep
  // the shortcut until we can attach it to the first visible row.
  const shortcut = React.useRef(!!initialAnchor?.hasNewMessages);
  const [unread, setUnread] = React.useState(!!initialAnchor?.hasNewMessages);
  const markUnread = React.useCallback((next: boolean) => {
    if (shortcut.current === next) return;

    shortcut.current = next;
    setUnread(next);
  }, []);
  const [scrollable, setScrollable] = React.useState(false);
  const handlers = React.useRef({ onAtEndChange, onAnchorChange });

  useLayout(() => {
    handlers.current = { onAtEndChange, onAnchorChange };
  }, [onAtEndChange, onAnchorChange]);

  const remember = React.useCallback(
    (node: HTMLElement, incoming = false) => {
      const range = node.scrollHeight - node.clientHeight;
      // Scroll and resize events often report the same control state.
      const wasScrollable = position.current.range > 1;
      const isScrollable = range > 1;

      if (isScrollable !== wasScrollable) setScrollable(isScrollable);

      position.current = { top: node.scrollTop, range };
      const distance = range - node.scrollTop;

      follow.current = distance <= 48;
      const visible = distance <= 1;
      const previous = anchor.current;

      if (visible || incoming) markUnread(!visible);

      const next =
        follow.current && !shortcut.current
          ? undefined
          : (index.current ??= rowIndex(node)).firstVisible(virtualize);

      if (next && shortcut.current) next.hasNewMessages = true;

      anchor.current = next;

      if (
        previous?.id !== next?.id ||
        previous?.offset !== next?.offset ||
        previous?.hasNewMessages !== next?.hasNewMessages
      )
        handlers.current.onAnchorChange?.(next);
      if (visible !== atEnd.current) {
        atEnd.current = visible;
        handlers.current.onAtEndChange?.(visible);
      }
    },
    [virtualize, markUnread],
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
    const incoming = changes !== last.current && changes.incoming.length > 0;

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

      last.current = changes;
    }
    // A keyboard request starts at the newly loaded page. A background
    // prepend, a user scroll or moving focus elsewhere keeps the anchor.
    if (manual.current !== undefined && !loadingOlder) {
      const previous = manual.current;
      const node = viewport.current;

      if (firstId !== previous || !hasOlder || olderError || changes.sent)
        manual.current = undefined;
      if (
        firstId !== previous &&
        changes.ids.has(previous) &&
        !changes.sent &&
        node?.matches(':focus') &&
        node.clientHeight
      ) {
        showingStart.current = true;
        // A live append can arrive in the same update as the requested page.
        node.scrollTop = 0;
        remember(node, incoming);

        return;
      }
    }
    if (incoming && !follow.current) {
      markUnread(true);
      const saved = anchor.current;

      if (saved && !saved.hasNewMessages) {
        anchor.current = { ...saved, hasNewMessages: true };
        handlers.current.onAnchorChange?.(anchor.current);
      }
    }
    // Images and newly registered reply buttons can change the height of
    // earlier rows. Restore the anchor before the next scroll event.
    if (
      changes.sent ||
      changes.incoming.length ||
      !follow.current ||
      atEnd.current
    )
      restore(changes.sent);
  }, [
    changes,
    markUnread,
    restore,
    remember,
    showReplies,
    firstId,
    loadingOlder,
    hasOlder,
    olderError,
  ]);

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
    if (pendingScroll(node)) manual.current = undefined;
    if (node.scrollTop > 0) showingStart.current = false;

    remember(node);

    if (
      node.scrollTop <= 0 &&
      !showingStart.current &&
      hasOlder &&
      !loadingOlder &&
      !olderError
    )
      onLoadOlder?.();
  }

  function loadOlder() {
    // Transfer focus before the button is replaced, never after the request.
    viewport.current?.focus({ preventScroll: true });
    manual.current = firstId;
    onLoadOlder?.();
  }

  function jumpToStart() {
    const node = viewport.current;

    if (!node) return;

    node.scrollTop = 0;
    node.focus({ preventScroll: true });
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
    loadOlder,
    jump,
    jumpToStart,
    scrollable,
    unread,
    pinnedId,
    pageChanged: restore,
  };
}
