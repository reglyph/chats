import * as React from 'react';
import { useLayout } from '../../../shared/hooks/useLayout.js';
import type { ChatInputProps, SendPayload } from '../types/common.js';

export function useSubmission(onSend: ChatInputProps['onSend']) {
  const [submission, setSubmission] = React.useState<
    'idle' | 'pending' | 'failed'
  >('idle');
  const busy = React.useRef<'pending' | 'accepted' | null>(null);

  function unlockAccepted() {
    if (busy.current === 'accepted') busy.current = null;
  }

  useLayout(unlockAccepted);
  const pending = submission === 'pending';

  function submit(payload: SendPayload, onAccepted: () => void) {
    // React can batch two key events before the pending render commits.
    if (busy.current) return;

    busy.current = 'pending';
    let accepted: ReturnType<typeof onSend>;

    try {
      accepted = onSend(payload);
    } catch {
      busy.current = null;
      setSubmission('failed');

      return;
    }

    if (
      accepted &&
      typeof accepted === 'object' &&
      typeof accepted.then === 'function'
    ) {
      setSubmission('pending');
      void accepted.then(
        (result) => {
          busy.current = null;

          // fetch resolves on HTTP errors. Only interpret actual Response objects,
          // since an application receipt can use arbitrary fields.
          if (
            typeof Response !== 'undefined' &&
            result instanceof Response &&
            !result.ok
          ) {
            setSubmission('failed');

            return;
          }
          if (result !== false) onAccepted();

          setSubmission('idle');
        },
        () => {
          busy.current = null;
          setSubmission('failed');
        },
      );
    } else {
      if (accepted === false) busy.current = null;
      else {
        // A controlled host can accept without rerendering. Guard only this
        // batch, so the next intentional send may contain the same text.
        busy.current = 'accepted';
        queueMicrotask(unlockAccepted);
        onAccepted();
      }

      setSubmission('idle');
    }
  }

  return {
    pending,
    submission,
    submit,
    clearFailure() {
      if (submission === 'failed') setSubmission('idle');
    },
  };
}
