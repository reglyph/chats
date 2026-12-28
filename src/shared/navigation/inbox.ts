import type { KeyboardEvent } from 'react';

export function dialogActions(root: HTMLElement) {
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      '[data-dialog-id] :is(button:enabled, a[href])',
    ),
  ).filter(
    (action) => !action.closest('[hidden], [inert], [aria-disabled="true"]'),
  );
}

export function navigateInbox(
  event: KeyboardEvent<HTMLElement>,
  search: HTMLInputElement,
) {
  const { key, target, currentTarget, nativeEvent } = event;

  if (
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    nativeEvent.isComposing ||
    nativeEvent.keyCode === 229
  )
    return;

  if (target === search) {
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(key)) return;

    const actions = dialogActions(currentTarget);
    const action = actions[key === 'ArrowUp' ? actions.length - 1 : 0];

    if (!action) return;

    event.preventDefault();

    if (key === 'Enter') {
      if (!event.repeat) action.click();
    } else action.focus();
  } else if (
    key === 'Escape' &&
    dialogActions(currentTarget).includes(target as HTMLElement)
  ) {
    event.preventDefault();
    search.focus();
  }
}
