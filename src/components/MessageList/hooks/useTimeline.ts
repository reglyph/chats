import * as React from 'react';
import { timeline } from '../lib/timeline.js';
import type { MessageListProps } from '../types/common.js';

export function useTimeline(
  props: MessageListProps,
  dayKey: (iso: string) => string,
) {
  const {
    messages,
    virtualize = false,
    trustedAttachmentOrigins,
    loadingOlder,
    loading,
  } = props;
  const [history, setHistory] = React.useState(() => timeline(props, dayKey));

  // React retries this render before the child components call host renderers.
  if (
    history.messages !== messages ||
    !!history.pages !== virtualize ||
    history.dayKey !== dayKey ||
    history.trustedAttachmentOrigins !== trustedAttachmentOrigins ||
    history.loadingOlder !== loadingOlder ||
    history.loading !== loading
  ) {
    setHistory(timeline(props, dayKey, history));
  }

  return history;
}
