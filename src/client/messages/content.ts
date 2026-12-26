import type { Quote, RemoteMessage } from '../../types/index.js';
import { excerpt } from '../../shared/quotes/excerpt.js';

export { filesOf } from '../../shared/quotes/excerpt.js';

export function quoteOf(record: RemoteMessage): Quote {
  const { id, senderId, body } = record;
  if (record.unavailable || !senderId) return { id, state: 'unavailable' };
  return {
    id,
    state: 'available',
    author: senderId,
    excerpt: excerpt(body, record),
  };
}
