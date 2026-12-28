import type { MessageAnchor } from '../types/common.js';
import { messageList } from '../message-list/message-list.js';

export function offset(viewport: HTMLElement, row: HTMLElement) {
  return row.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
}

// A live collection tracks prepends, page swaps and deletions. The normal
// scroll path measures one row, a large jump uses chronological order.
export function rowIndex(viewport: HTMLElement) {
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
