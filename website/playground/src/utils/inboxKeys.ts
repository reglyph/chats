import type { KeyboardEvent } from 'react';

// After clicking the empty composer, start keyboard navigation in search.
// The next pass through the composer uses native Tab so the page stays reachable.
export function tabToSearch(event: KeyboardEvent<HTMLElement>) {
  const { target, currentTarget, nativeEvent } = event;
  if (
    event.key !== 'Tab' ||
    event.defaultPrevented ||
    event.altKey ||
    event.shiftKey ||
    event.ctrlKey ||
    event.metaKey ||
    nativeEvent.isComposing ||
    nativeEvent.keyCode === 229 ||
    !(target instanceof HTMLTextAreaElement) ||
    target.value ||
    !target.hasAttribute('data-rg-pointer')
  )
    return;

  const search = currentTarget.querySelector<HTMLInputElement>(
    'nav input[type=search]:enabled',
  );
  if (search && search.tabIndex >= 0 && search.getClientRects().length) {
    search.focus();
    event.preventDefault();
  }
}
