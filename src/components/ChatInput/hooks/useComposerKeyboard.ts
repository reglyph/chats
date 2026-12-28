import * as React from 'react';
import { useCallbackRef } from './useCallbackRef.js';
import type { ChatInputProps } from '../types/common.js';

export function useComposerKeyboard(
  {
    onKeyDown,
    onCompositionStart,
    onCompositionEnd,
  }: Pick<
    ChatInputProps,
    'onKeyDown' | 'onCompositionStart' | 'onCompositionEnd'
  >,
  onSend: () => void,
) {
  const composing = React.useRef(false);
  const send = useCallbackRef(() => {
    if (!composing.current) onSend();
  });

  return {
    send,
    onCompositionStart(event: React.CompositionEvent<HTMLTextAreaElement>) {
      onCompositionStart?.(event);
      composing.current = true;
    },
    onCompositionEnd(event: React.CompositionEvent<HTMLTextAreaElement>) {
      onCompositionEnd?.(event);
      composing.current = false;
    },
    onKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
      onKeyDown?.(event);

      if (event.defaultPrevented || event.key !== 'Enter' || event.shiftKey)
        return;

      // Some IMEs finish composition before dispatching the confirming Enter.
      if (
        composing.current ||
        event.nativeEvent.isComposing ||
        event.nativeEvent.keyCode === 229
      )
        return;

      event.preventDefault();

      if (!event.repeat) send();
    },
  };
}
