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

  function nextReply(logs: HTMLElement[], step: 1 | -1) {
    const buttons: HTMLElement[] = [];

    for (const log of logs)
      for (const button of log.querySelectorAll<HTMLElement>(replies))
        buttons.push(button);

    // Check layout only for candidates along the requested direction.
    const start =
      target === composer ? buttons.length : buttons.indexOf(target);

    for (let i = start + step; i >= 0 && i < buttons.length; i += step) {
      const button = buttons[i];

      if (inChat(button) && visible(button)) return button;
    }

    return undefined;
  }

  if (target === composer && altKey && key === 'ArrowUp') {
    const logs = histories();

    if (!logs.length) return;

    event.preventDefault();
    (nextReply(logs, -1) ?? logs[logs.length - 1]).focus();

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
    event.preventDefault();

    if (key === 'ArrowDown') (nextReply(histories(), 1) ?? composer).focus();
    else nextReply(histories(), -1)?.focus();
  }
}
