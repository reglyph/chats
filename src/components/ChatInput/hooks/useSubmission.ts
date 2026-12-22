import * as React from 'react';
import type { ChatInputProps, SendPayload } from '../types/common.js';

export function useSubmission(onSend: ChatInputProps['onSend']) {
  const [submission, setSubmission] = React.useState<
    'idle' | 'pending' | 'failed'
  >('idle');
  const pending = submission === 'pending';
  function submit(payload: SendPayload, onAccepted: () => void) {
    const accepted = onSend(payload);
    if (
      accepted &&
      typeof accepted === 'object' &&
      typeof accepted.then === 'function'
    ) {
      setSubmission('pending');
      void accepted.then(
        (result) => {
          if (result !== false) onAccepted();
          setSubmission('idle');
        },
        () => setSubmission('failed'),
      );
    } else {
      if (accepted !== false) onAccepted();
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
