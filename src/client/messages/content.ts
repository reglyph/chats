import type { Quote, RemoteMessage } from '../../types/index.js';
import { excerpt } from '../../shared/quotes/excerpt.js';

export { filesOf } from '../../shared/quotes/excerpt.js';

export function quoteOf(record: RemoteMessage, previous?: Quote): Quote {
  const { id, senderId, body } = record;

  if (record.unavailable || !senderId) return { id, state: 'unavailable' };

  const text = excerpt(body, record);

  if (
    previous?.state === 'available' &&
    previous.id === id &&
    previous.author === senderId &&
    previous.excerpt === text
  )
    return previous;

  return { id, state: 'available', author: senderId, excerpt: text };
}
