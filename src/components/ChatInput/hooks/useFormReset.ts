import * as React from 'react';
import { useCallbackRef } from './useCallbackRef.js';

export function useFormReset(
  field: React.RefObject<HTMLTextAreaElement | null>,
  capture: () => (() => void) | undefined,
) {
  const reset = useCallbackRef((event: Event) => {
    const node = field.current;
    const form = node?.form;

    if (!node || !form || form !== event.target) return;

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

  // A sibling form can be replaced without ever rendering the composer.
  React.useEffect(() => {
    const root = field.current?.getRootNode();

    root?.addEventListener('reset', reset, true);

    return () => root?.removeEventListener('reset', reset, true);
  }, [field, reset]);
}
