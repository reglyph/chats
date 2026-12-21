import type { KeyboardEvent } from 'react';

const replies = '[data-rg-reply]:enabled:not([hidden])';

export function navigateHistory(
  event: KeyboardEvent<HTMLElement>,
  composer: HTMLTextAreaElement,
) {
  const { key, nativeEvent, currentTarget, altKey } = event;
  if (
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    nativeEvent.isComposing ||
    nativeEvent.keyCode === 229
  )
    return;

  const target = event.target as HTMLElement;
  if (target === composer && altKey && key === 'ArrowUp') {
    const log = currentTarget.querySelector<HTMLElement>(
      '[data-rg-history]:not([hidden])',
    );
    if (!log) return;
    event.preventDefault();
    const buttons = log.querySelectorAll<HTMLElement>(replies);
    (buttons[buttons.length - 1] ?? log).focus();
    return;
  }

  if (altKey || !['Escape', 'ArrowUp', 'ArrowDown'].includes(key)) return;
  const log = target.closest<HTMLElement>('[data-rg-history]');
  if (!log || (target !== log && !target.matches(replies))) return;
  if (key === 'Escape') {
    event.preventDefault();
    composer.focus();
  } else if (target !== log) {
    const buttons = Array.from(log.querySelectorAll<HTMLElement>(replies));
    const index = buttons.indexOf(target);
    event.preventDefault();
    if (key === 'ArrowDown') (buttons[index + 1] ?? composer).focus();
    else buttons[index - 1]?.focus();
  }
}
