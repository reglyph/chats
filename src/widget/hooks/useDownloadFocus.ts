import { useCallback, useLayoutEffect, useRef } from 'react';
import type { Conversation } from '../../client/index.js';
import { filesOf } from '../../client/messages/content.js';

function focused(node: HTMLElement) {
  return (node.getRootNode() as ShadowRoot | Document).activeElement === node;
}

export function useDownloadFocus(rows: Conversation['rows']) {
  const pending = useRef<{ row: HTMLElement; id: string } | null>(null);

  useLayoutEffect(() => {
    if (!pending.current) return;

    const { row, id } = pending.current;
    const current = rows.find(
      ({ message }) => message.id === row.dataset.messageId,
    );

    if (focused(row) && current) {
      if (current.downloads?.get(id) === 'loading') return;

      const url = filesOf(current.message).find((file) => file.id === id)?.url;
      const action = url
        ? Array.from(
            row.querySelectorAll<HTMLAnchorElement>('a[href]:not([download])'),
          ).find((link) => link.getAttribute('href') === url)
        : Array.from(row.querySelectorAll('button')).find(
            (button) => button.dataset.rgDownload === id,
          );

      action?.focus({ preventScroll: true });
    }

    pending.current = null;
  }, [rows]);

  return useCallback((button: HTMLButtonElement, id: string) => {
    // The row survives both the loading indicator and a switch to an image tile.
    const row = button.closest<HTMLElement>('[data-message-id]');

    if (!row || !focused(button)) return;

    row.focus({ preventScroll: true });
    pending.current = { row, id };
  }, []);
}
