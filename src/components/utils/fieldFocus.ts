import * as React from 'react';

type Field = HTMLInputElement | HTMLTextAreaElement;
type FieldState<T> = { node: T | null; register: (node: T | null) => void };

export const InboxSearch =
  React.createContext<FieldState<HTMLInputElement> | null>(null);
export const Composer =
  React.createContext<FieldState<HTMLTextAreaElement> | null>(null);

export function useFieldState<T extends Field>(): FieldState<T> {
  const [node, register] = React.useState<T | null>(null);
  return React.useMemo(() => ({ node, register }), [node]);
}

// Only skip list tab stops when there is a keyboard entry point in this scope.
export function useFieldEntry<T extends Field>(
  scope: FieldState<T> | null,
  field: React.RefObject<T | null>,
  enabled: boolean,
) {
  React.useImperativeHandle(
    enabled ? scope?.register : undefined,
    () => field.current!,
    [field],
  );
}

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
      onBlur?.(event);
    },
  };
}
