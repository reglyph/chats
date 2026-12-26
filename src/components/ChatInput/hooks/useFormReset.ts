import * as React from 'react';
import { useCallbackRef } from './useCallbackRef.js';

export function useFormReset(
  field: React.RefObject<HTMLTextAreaElement | null>,
  capture: () => (() => void) | undefined,
) {
  const owner = React.useRef<HTMLFormElement | null>(null);
  const reset = useCallbackRef((event: Event) => {
    const node = field.current;
    const form = node?.form;
    if (!node || form !== event.currentTarget) return;
    const apply = capture();
    if (!apply) return;
    // React delegates onReset to the root. Wait until the host can cancel it.
    setTimeout(() => {
      if (
        field.current === node &&
        node.form === form &&
        !event.defaultPrevented
      )
        apply();
    });
  });

  // An external <form> can be replaced without changing its id or the field.
  React.useEffect(() => {
    const form = field.current?.form ?? null;
    if (form === owner.current) return;
    owner.current?.removeEventListener('reset', reset);
    owner.current = form;
    form?.addEventListener('reset', reset);
  });
  React.useEffect(
    () => () => {
      owner.current?.removeEventListener('reset', reset);
      owner.current = null;
    },
    [reset],
  );
}
