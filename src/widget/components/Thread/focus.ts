import type { RefObject } from 'react';
import type { ChatClient } from '../../../client/index.js';

// Unlike the thread, the panel survives a session change.
export function focusPanel(node: HTMLElement | null) {
  node?.closest<HTMLElement>('[part="panel"]')?.focus({ preventScroll: true });
}

export async function focusQuote(
  client: ChatClient,
  list: RefObject<HTMLDivElement>,
  id: string,
) {
  const node = list.current;

  if (!node) return;

  const tree = node.getRootNode() as ShadowRoot;
  const origin = tree.activeElement;
  const key = await client.findOriginal(id);

  if (!key || !node.isConnected) return;

  requestAnimationFrame(() => {
    if (node !== list.current || tree.activeElement !== origin) return;

    const row = node.querySelector<HTMLElement>(
      '[data-message-id="' + CSS.escape(key) + '"]',
    );

    row?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'center' });
  });
}
