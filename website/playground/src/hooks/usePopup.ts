import { useState, type MouseEvent } from 'react';

export function usePopup(focusOptions?: FocusOptions) {
  const [anchor, setAnchor] = useState<HTMLButtonElement>();

  function toggle(event: MouseEvent<HTMLButtonElement>) {
    setAnchor(anchor ? undefined : event.currentTarget);
  }

  function dismiss() {
    setAnchor(undefined);
  }

  function close() {
    dismiss();
    anchor?.focus(focusOptions);
  }

  return { anchor, toggle, dismiss, close };
}
