import type { KeyboardEvent } from 'react';

const replies = '[data-rg-reply]:enabled';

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
  const inChat = (node: HTMLElement) =>
    node.closest('[data-rg-chat]') === currentTarget &&
    !node.closest('[hidden], [inert]');
  const replyButtons = (log: HTMLElement) =>
    Array.from(log.querySelectorAll<HTMLElement>(replies)).filter(inChat);

  if (target === composer && altKey && key === 'ArrowUp') {
    const log = Array.from(
      currentTarget.querySelectorAll<HTMLElement>('[data-rg-history]'),
    ).find(inChat);
    if (!log) return;
    event.preventDefault();
    const buttons = replyButtons(log);
    (buttons[buttons.length - 1] ?? log).focus();
    return;
  }

  if (altKey || !['Escape', 'ArrowUp', 'ArrowDown'].includes(key)) return;
  const log = target.closest<HTMLElement>('[data-rg-history]');
  if (!log || !inChat(target) || (target !== log && !target.matches(replies)))
    return;
  if (key === 'Escape') {
    event.preventDefault();
    composer.focus();
  } else if (target !== log) {
    const buttons = replyButtons(log);
    const index = buttons.indexOf(target);
    event.preventDefault();
    if (key === 'ArrowDown') (buttons[index + 1] ?? composer).focus();
    else buttons[index - 1]?.focus();
  }
}
