import { useMemo } from 'react';
import type { ChatMessage, Quote } from '../../../index.js';
import type { Conversation } from '../../../client/index.js';
import type { WidgetLabels } from '../../types/common.js';

type Row = Conversation['rows'][number];
export type ThreadMessage = ChatMessage &
  Pick<Row, 'downloads' | 'rejectedPart'>;

export function displayQuote(
  quote: Quote | undefined,
  viewer: string,
  labels: WidgetLabels,
) {
  if (quote?.state !== 'available') return quote;

  return {
    ...quote,
    author: quote.author === viewer ? labels.you : labels.heading,
  };
}

// Rows are immutable snapshots. Keep the localized message stable across
// polls until that row, the viewer or the translations change.
function createProjector(viewer: string, labels: WidgetLabels) {
  const cache = new WeakMap<Row, ThreadMessage>();

  return (row: Row) => {
    const previous = cache.get(row);

    if (previous) return previous;

    const { message, downloads, rejectedPart } = row;
    const result: ThreadMessage = {
      ...message,
      replyTo: displayQuote(message.replyTo, viewer, labels),
      author: message.author && { ...message.author, name: labels.heading },
      downloads,
      rejectedPart,
    };

    cache.set(row, result);

    return result;
  };
}

export function useThreadMessages(
  rows: Conversation['rows'],
  viewer: string,
  labels: WidgetLabels,
) {
  const project = useMemo(
    () => createProjector(viewer, labels),
    [viewer, labels],
  );

  return useMemo(() => rows.map(project), [rows, project]);
}
