import * as React from 'react';
import type { ChatInputProps } from '../types/common.js';

export function useComposerKeyboard(
  onKeyDown: ChatInputProps['onKeyDown'],
  send: () => void,
  composing: React.RefObject<boolean>,
) {
  return function handleKeyDown(
    event: React.KeyboardEvent<HTMLTextAreaElement>,
  ) {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.key !== 'Enter' || event.shiftKey) {
      return;
    }

    // Some IMEs finish composition before dispatching the confirming Enter.
    if (
      composing.current ||
      event.nativeEvent.isComposing ||
      event.nativeEvent.keyCode === 229
    ) {
      return;
    }

    event.preventDefault();
    if (!event.repeat) send();
  };
}
