import * as React from 'react';
import { useLayout } from '../../../shared/hooks/useLayout.js';

export function useFieldRef(
  ref: React.ForwardedRef<HTMLTextAreaElement>,
  autoFocus = false,
) {
  const field = React.useRef<HTMLTextAreaElement>(null);

  React.useImperativeHandle(ref, () => field.current!, []);

  // A conversation can reopen with its draft and textarea still mounted.
  useLayout(() => {
    const node = field.current;

    if (
      !autoFocus ||
      !node ||
      node.disabled ||
      node.readOnly ||
      node.closest('[hidden], [inert]') ||
      node.matches(':focus')
    )
      return;

    node.dataset.rgAutofocus = '';
    node.focus({ preventScroll: true });

    if (!node.matches(':focus')) delete node.dataset.rgAutofocus;
  }, [autoFocus, field]);

  return field;
}
