import type * as React from 'react';
import type { Field } from '../types/field.js';

// Browsers also match :focus-visible on text fields focused by pointer.
// Keep the origin until blur, including while typing or moving the caret.
export function fieldFocus<T extends Field>({
  onPointerDown,
  onBlur,
}: React.HTMLAttributes<T>): Pick<
  React.HTMLAttributes<T>,
  'onPointerDown' | 'onBlur'
> {
  return {
    onPointerDown(event) {
      onPointerDown?.(event);

      if (!event.defaultPrevented && event.button === 0)
        event.currentTarget.dataset.rgPointer = '';
    },
    onBlur(event) {
      delete event.currentTarget.dataset.rgPointer;
      delete event.currentTarget.dataset.rgAutofocus;
      onBlur?.(event);
    },
  };
}
