import type { KeyboardEvent } from 'react';
import { visible } from '../../../shared/focus/utils/visible.js';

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
  const histories = () =>
    Array.from(
      currentTarget.querySelectorAll<HTMLElement>('[data-rg-history]'),
    ).filter((log) => inChat(log) && visible(log));
  function replyButtons(logs: HTMLElement[]) {
    const buttons: HTMLElement[] = [];
    for (const log of logs)
      for (const button of log.querySelectorAll<HTMLElement>(replies))
        if (inChat(button)) buttons.push(button);
    return buttons;
  }

  if (target === composer && altKey && key === 'ArrowUp') {
    const logs = histories();
    if (!logs.length) return;
    event.preventDefault();
    const buttons = replyButtons(logs);
    (buttons[buttons.length - 1] ?? logs[logs.length - 1]).focus();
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
    const buttons = replyButtons(histories());
    const index = buttons.indexOf(target);
    event.preventDefault();
    if (key === 'ArrowDown') (buttons[index + 1] ?? composer).focus();
    else buttons[index - 1]?.focus();
  }
}
