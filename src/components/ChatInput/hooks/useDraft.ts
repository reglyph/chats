import * as React from 'react';
import { useLayout } from '../../../shared/hooks/useLayout.js';
import type { ChatInputProps } from '../types/common.js';

export function useDraft({
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  readOnly,
  disabled,
  onChange,
}: Pick<
  ChatInputProps,
  | 'value'
  | 'defaultValue'
  | 'onValueChange'
  | 'readOnly'
  | 'disabled'
  | 'onChange'
>) {
  const controlled = controlledValue !== undefined;
  const missingWriter =
    controlled && !readOnly && !disabled && !onValueChange && !onChange;

  React.useEffect(() => {
    if (missingWriter)
      console.warn(
        'ChatInput received value without onValueChange or onChange. Use defaultValue for an editable draft or readOnly for a static field.',
      );
  }, [missingWriter]);

  const [draft, setDraft] = React.useState(controlled ? '' : defaultValue);

  if (controlled && draft) setDraft('');

  const value = controlledValue ?? draft;
  const revision = React.useRef(0);
  const mode = React.useRef(controlled);

  useLayout(() => {
    // Revealing a Suspense boundary also replays layout effects.
    if (mode.current === controlled) return;

    mode.current = controlled;
    revision.current++;
  }, [controlled]);

  function change(next: string) {
    if (!controlled) {
      revision.current++;
      setDraft(next);
    }

    onValueChange?.(next);
  }

  // Capture the draft at send/reset time. Later edits belong to the next message.
  function captureReset(next = defaultValue) {
    const initial = revision.current;

    return () => {
      if (controlled || revision.current !== initial) return;

      setDraft(next);

      if (value !== next) onValueChange?.(next);
    };
  }

  return { value, readOnly: readOnly || missingWriter, change, captureReset };
}
